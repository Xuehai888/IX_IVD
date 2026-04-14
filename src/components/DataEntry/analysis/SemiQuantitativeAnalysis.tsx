import React, { useMemo, useState } from 'react';
import { useProjectStore } from '../../../store/projectStore';
import {
  buildSemiQuantContingency,
  calculateSemiQuantBasicStats,
  calculateWeightedKappaFromContingency,
  pairedOrdinalSignedRank,
  unpairedOrdinalRankSum,
  type ProportionCIMethod,
  type SemiQuantKappaWeight,
  type SemiQuantRankMethod
} from '../../../utils/semiQuantitativeAnalysis';

interface Props {
  records: Array<{ id: string; data: { 序号?: any; 考核试剂结果: any; 对比试剂结果: any } }>;
}

export function SemiQuantitativeAnalysis({ records }: Props) {
  const { updateRecord } = useProjectStore();
  const [k, setK] = useState(4);
  const [activeTab, setActiveTab] = useState<'analysis' | 'transform'>('analysis');
  const [ciMethod, setCiMethod] = useState<ProportionCIMethod>('binomial');
  const [rankMethod, setRankMethod] = useState<SemiQuantRankMethod>('paired');
  const [kappaWeight, setKappaWeight] = useState<SemiQuantKappaWeight>('linear');
  const [error, setError] = useState<string>('');

  const [controlCutoffs, setControlCutoffs] = useState<Array<number | ''>>(() => Array.from({ length: 15 }, () => ''));
  const [evaluationCutoffs, setEvaluationCutoffs] = useState<Array<number | ''>>(() => Array.from({ length: 15 }, () => ''));

  const resolvedK = Math.max(3, Math.min(15, Number.isFinite(k) ? k : 4));

  const pairedValues = useMemo(() => {
    const out: Array<{ eval: number; comp: number }> = [];
    for (const r of records) {
      const evalV = Number(r.data.考核试剂结果);
      const compV = Number(r.data.对比试剂结果);
      if (!Number.isFinite(evalV) || !Number.isFinite(compV)) continue;
      out.push({ eval: evalV, comp: compV });
    }
    return out;
  }, [records]);

  const intervalPairs = useMemo(() => {
    return pairedValues.filter((p) => {
      const okEval = Number.isInteger(p.eval) && p.eval >= 1 && p.eval <= resolvedK;
      const okComp = Number.isInteger(p.comp) && p.comp >= 1 && p.comp <= resolvedK;
      return okEval && okComp;
    });
  }, [pairedValues, resolvedK]);

  const evalIntervals = useMemo(() => intervalPairs.map(p => p.eval), [intervalPairs]);
  const compIntervals = useMemo(() => intervalPairs.map(p => p.comp), [intervalPairs]);

  const cont = useMemo(() => buildSemiQuantContingency(evalIntervals, compIntervals, resolvedK), [evalIntervals, compIntervals, resolvedK]);
  const stats = useMemo(() => calculateSemiQuantBasicStats(cont, ciMethod), [cont, ciMethod]);

  const rankTest = useMemo(() => {
    if (rankMethod === 'paired') return pairedOrdinalSignedRank(evalIntervals, compIntervals);
    return unpairedOrdinalRankSum(evalIntervals, compIntervals);
  }, [evalIntervals, compIntervals, rankMethod]);

  const kappa = useMemo(() => calculateWeightedKappaFromContingency(cont, kappaWeight), [cont, kappaWeight]);

  const ciLabel = (m: ProportionCIMethod) => {
    if (m === 'binomial') return '二项分布法(推荐)';
    if (m === 'wilson') return 'Score(Wilson)';
    if (m === 'modifiedWald') return 'Modified Wald';
    return 'Wald';
  };

  const formatPercent = (value: number | undefined) => {
    const v = Number(value);
    return Number.isFinite(v) ? v.toFixed(2) : '--';
  };

  const formatCi = (lower: number | undefined, upper: number | undefined) => {
    const l = Number(lower);
    const u = Number(upper);
    if (!Number.isFinite(l) || !Number.isFinite(u)) return '--';
    return `${l.toFixed(2)}%~${u.toFixed(2)}%`;
  };

  const formatNum = (value: any, digits = 4) => {
    const v = Number(value);
    return Number.isFinite(v) ? v.toFixed(digits) : '--';
  };

  const exportWord = async () => {
    setError('');
    if (invalidIntervalCount > 0) {
      setError('当前数据包含非区间编号（例如 2.65）。请先进入“原始数据转换”按Cutoff转换为区间编号(1~k)，再进行统计/导出。');
      setActiveTab('transform');
      return;
    }
    try {
      const { generateSemiQuantitativeWordReport } = await import('../../../utils/wordExport');
      await generateSemiQuantitativeWordReport({
        k: cont.k,
        contingency: cont,
        basicStats: stats,
        rankTest,
        kappa,
        ciMethod,
        rankMethod,
        kappaWeight,
        rawRecords: records.map((r, index) => ({
          序号: r.data.序号 ?? index + 1,
          考核试剂结果: Number(r.data.考核试剂结果),
          对比试剂结果: Number(r.data.对比试剂结果),
          等级差: Number(r.data.考核试剂结果) - Number(r.data.对比试剂结果),
        }))
      });
    } catch (e: any) {
      setError(e?.message ? String(e.message) : '导出失败');
    }
  };

  const invalidIntervalCount = useMemo(() => {
    let count = 0;
    for (const r of records) {
      const a = Number(r.data.对比试剂结果);
      const b = Number(r.data.考核试剂结果);
      const okA = Number.isFinite(a) && Number.isInteger(a) && a >= 1 && a <= resolvedK;
      const okB = Number.isFinite(b) && Number.isInteger(b) && b >= 1 && b <= resolvedK;
      if (!okA || !okB) count++;
    }
    return count;
  }, [records, resolvedK]);

  const parseCutoffs = (arr: Array<number | ''>, kk: number): number[] | null => {
    const needed = kk - 1;
    const out: number[] = [];
    for (let i = 0; i < needed; i++) {
      const v = arr[i];
      const n = typeof v === 'number' ? v : Number(v);
      if (!Number.isFinite(n)) return null;
      out.push(n);
    }
    for (let i = 1; i < out.length; i++) {
      if (!(out[i] > out[i - 1])) return null;
    }
    return out;
  };

  const mapToInterval = (value: number, cutoffs: number[], kk: number): number | null => {
    if (!Number.isFinite(value)) return null;
    for (let i = 0; i < cutoffs.length; i++) {
      if (value < cutoffs[i]) return i + 1;
    }
    return kk;
  };

  const convertRawData = async (exportExcel: boolean) => {
    setError('');
    const kk = resolvedK;
    const control = parseCutoffs(controlCutoffs, kk);
    const evalC = parseCutoffs(evaluationCutoffs, kk);
    if (!control || !evalC) {
      setError('Cutoff设置不完整或未按从小到大输入');
      return;
    }

    const converted = records.map((r, index) => {
      const rawControl = Number(r.data.对比试剂结果);
      const rawEval = Number(r.data.考核试剂结果);
      const controlInterval = mapToInterval(rawControl, control, kk);
      const evalInterval = mapToInterval(rawEval, evalC, kk);
      return {
        id: r.id,
        序号: r.data.序号 ?? index + 1,
        对照原始值: rawControl,
        考核原始值: rawEval,
        对照区间: controlInterval,
        考核区间: evalInterval
      };
    });

    const invalid = converted.find(x => x.对照区间 === null || x.考核区间 === null);
    if (invalid) {
      setError('存在无法转换的原始值（非数字），请检查原始数据');
      return;
    }

    for (const row of converted) {
      const record = records.find(r => r.id === row.id);
      if (!record) continue;
      updateRecord(row.id, {
        ...record.data,
        对照原始值: row.对照原始值,
        考核原始值: row.考核原始值,
        对比试剂结果: row.对照区间,
        考核试剂结果: row.考核区间,
      });
    }

    if (exportExcel) {
      try {
        const XLSX = await import('xlsx');
        const { saveAs } = await import('file-saver');
        const aoa = [
          ['序号', '对照原始值', '考核原始值', '对照区间', '考核区间'],
          ...converted.map(r => [r.序号, r.对照原始值, r.考核原始值, r.对照区间, r.考核区间])
        ];
        const ws = XLSX.utils.aoa_to_sheet(aoa);
        ws['!cols'] = [{ wch: 8 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 10 }];
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, '转换结果');
        const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        saveAs(blob, '半定量原始数据转换结果.xlsx');
      } catch (e: any) {
        setError(e?.message ? String(e.message) : '转换导出失败');
      }
    }

    setActiveTab('analysis');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <button
          className={activeTab === 'analysis' ? "px-3 py-2 bg-blue-600 text-white rounded" : "px-3 py-2 bg-gray-100 text-gray-700 rounded"}
          onClick={() => setActiveTab('analysis')}
        >
          半定量试剂统计
        </button>
        <button
          className={activeTab === 'transform' ? "px-3 py-2 bg-blue-600 text-white rounded" : "px-3 py-2 bg-gray-100 text-gray-700 rounded"}
          onClick={() => setActiveTab('transform')}
        >
          原始数据转换
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded text-sm">
          {error}
        </div>
      )}

      {activeTab === 'transform' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="border rounded-lg p-4 bg-white">
            <div className="text-md font-semibold mb-3">定量数据转换成配对半定量数据</div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">编号</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">对照试剂</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">考核试剂</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {records.map((r, i) => (
                    <tr key={r.id}>
                      <td className="px-4 py-2 text-sm text-gray-900">{r.data.序号 ?? i + 1}</td>
                      <td className="px-4 py-2 text-sm text-gray-900">{String(r.data.对比试剂结果 ?? '')}</td>
                      <td className="px-4 py-2 text-sm text-gray-900">{String(r.data.考核试剂结果 ?? '')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="border rounded-lg p-4 bg-white">
            <div className="text-md font-semibold mb-3">区间值（Cutoff）设定</div>
            <div className="flex items-center gap-3 mb-3">
              <div className="text-sm text-gray-700">区间个数(3-15)</div>
              <input
                type="number"
                value={k}
                min={3}
                max={15}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setK(Number.isFinite(n) ? n : k);
                }}
                className="w-24 px-3 py-2 border border-gray-300 rounded-md"
              />
              <button
                onClick={() => setK((v) => Math.max(3, Math.min(15, Number.isFinite(v) ? v : 4)))}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                确定
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">区间</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">对照试剂</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">考核试剂</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {Array.from({ length: resolvedK }, (_, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2 text-sm text-gray-900">{`区间${idx + 1}`}</td>
                      <td className="px-4 py-2 text-sm text-gray-900">
                        {idx === resolvedK - 1 ? '' : (
                          <input
                            className="w-28 px-2 py-1 border border-gray-300 rounded"
                            value={controlCutoffs[idx] === '' ? '' : String(controlCutoffs[idx])}
                            onChange={(e) => {
                              const v = e.target.value;
                              setControlCutoffs((prev) => {
                                const next = [...prev];
                                next[idx] = v === '' ? '' : Number(v);
                                return next;
                              });
                            }}
                          />
                        )}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-900">
                        {idx === resolvedK - 1 ? '' : (
                          <input
                            className="w-28 px-2 py-1 border border-gray-300 rounded"
                            value={evaluationCutoffs[idx] === '' ? '' : String(evaluationCutoffs[idx])}
                            onChange={(e) => {
                              const v = e.target.value;
                              setEvaluationCutoffs((prev) => {
                                const next = [...prev];
                                next[idx] = v === '' ? '' : Number(v);
                                return next;
                              });
                            }}
                          />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3 text-sm text-gray-600 space-y-1">
              <div>注：区间值请从小到大对照输入</div>
              <div>区间[小] &lt;= 测定值 &lt; 区间[大]</div>
            </div>
            <div className="mt-4 flex gap-3">
              <button
                onClick={() => convertRawData(false)}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                转换
              </button>
              <button
                onClick={() => convertRawData(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                转换导出
              </button>
            </div>
          </div>

          <div className="border rounded-lg p-4 bg-white">
            <div className="text-md font-semibold mb-3">说明</div>
            <div className="text-sm text-gray-700 space-y-2">
              <div>转换后将使用区间编号(1~{resolvedK})覆盖“对比试剂结果/考核试剂结果”。</div>
              <div>原始数值会保存为“对照原始值/考核原始值”。</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'analysis' && (
      <>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="text-sm text-gray-700">请输入试剂的区间个数(3-15)</div>
          <input
            type="number"
            value={k}
            min={3}
            max={15}
            onChange={(e) => {
              const n = Number(e.target.value);
              setK(Number.isFinite(n) ? n : k);
            }}
            className="w-24 px-3 py-2 border border-gray-300 rounded-md"
          />
          <button
            onClick={() => setK((v) => Math.max(3, Math.min(15, Number.isFinite(v) ? v : 4)))}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            一键统计
          </button>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('transform')}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
          >
            原始数据转换
          </button>
          <button
            onClick={exportWord}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            word导出
          </button>
        </div>
      </div>

      {invalidIntervalCount > 0 ? (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded text-sm">
          检测到 {invalidIntervalCount} 条记录不是区间编号(1~{resolvedK})（例如 2.65）。请先点“原始数据转换”按Cutoff转换为区间编号，再点击“一键统计”。
        </div>
      ) : (
        <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border rounded-lg p-4 bg-white">
          <div className="text-md font-semibold mb-3">对照试剂</div>
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse">
              <thead>
                <tr>
                  <th className="border p-2" colSpan={2} rowSpan={2}></th>
                  <th className="border p-2" colSpan={cont.k}>对照试剂</th>
                  <th className="border p-2" rowSpan={2}>合计</th>
                </tr>
                <tr>
                  {Array.from({ length: cont.k }, (_, i) => (
                    <th key={i} className="border p-2">{`区间${i + 1}`}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: cont.k }, (_, r) => (
                  <tr key={r}>
                    {r === 0 && (
                      <th className="border p-2" rowSpan={cont.k}>考核试剂</th>
                    )}
                    <th className="border p-2">{`区间${r + 1}`}</th>
                    {Array.from({ length: cont.k }, (_, c) => (
                      <td key={c} className="border p-2 text-center">{cont.matrix[r][c]}</td>
                    ))}
                    <td className="border p-2 text-center">{cont.rowTotals[r]}</td>
                  </tr>
                ))}
                <tr>
                  <th className="border p-2" colSpan={2}>合计</th>
                  {Array.from({ length: cont.k }, (_, c) => (
                    <td key={c} className="border p-2 text-center">{cont.colTotals[c]}</td>
                  ))}
                  <td className="border p-2 text-center">{cont.total}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="border rounded-lg p-4 bg-white">
          <div className="flex items-center justify-between mb-3">
            <div className="text-md font-semibold">基础数据统计</div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <span>95%可信区间算法</span>
              <select
                className="border rounded px-2 py-1"
                value={ciMethod}
                onChange={(e) => setCiMethod(e.target.value as ProportionCIMethod)}
              >
                <option value="binomial">{ciLabel('binomial')}</option>
                <option value="wilson">{ciLabel('wilson')}</option>
                <option value="modifiedWald">{ciLabel('modifiedWald')}</option>
                <option value="wald">{ciLabel('wald')}</option>
              </select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">区间编号</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">区间符合数比</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">区间符合率(95%CI)</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">区间预期数比</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">区间预期率(95%CI)</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {stats.rows.map((row) => (
                  <tr key={row.index}>
                    <td className="px-4 py-2 text-sm text-gray-900">{`区间${row.index}`}</td>
                    <td className="px-4 py-2 text-sm text-gray-900">{`${row.agreement.numerator}/${row.agreement.denominator}`}</td>
                    <td className="px-4 py-2 text-sm text-gray-900">
                      {formatPercent(row.agreement.percent)}% ({formatCi(row.agreement.ciLower * 100, row.agreement.ciUpper * 100)})
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-900">{`${row.expected.numerator}/${row.expected.denominator}`}</td>
                    <td className="px-4 py-2 text-sm text-gray-900">
                      {formatPercent(row.expected.percent)}% ({formatCi(row.expected.ciLower * 100, row.expected.ciUpper * 100)})
                    </td>
                  </tr>
                ))}
                <tr>
                  <td className="px-4 py-2 text-sm font-medium text-gray-900">总符合率</td>
                  <td className="px-4 py-2 text-sm text-gray-900">{`${stats.overall.numerator}/${stats.overall.denominator}`}</td>
                  <td className="px-4 py-2 text-sm text-gray-900">
                    {formatPercent(stats.overall.percent)}% ({formatCi(stats.overall.ciLower * 100, stats.overall.ciUpper * 100)})
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-900"></td>
                  <td className="px-4 py-2 text-sm text-gray-900"></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border rounded-lg p-4 bg-white">
          <div className="flex items-center gap-6 mb-3">
            <div className="text-md font-semibold">秩和检验</div>
            <div className="flex items-center gap-4 text-sm text-gray-700">
              <label className="flex items-center gap-1">
                <input type="radio" name="semi_rank" checked={rankMethod === 'paired'} onChange={() => setRankMethod('paired')} />
                配对等级
              </label>
              <label className="flex items-center gap-1">
                <input type="radio" name="semi_rank" checked={rankMethod === 'unpaired'} onChange={() => setRankMethod('unpaired')} />
                单向有序
              </label>
            </div>
          </div>

          {rankMethod === 'paired' && rankTest?.method === 'paired' && (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">等级差</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">负秩数</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">正秩数</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">合计</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">平均秩次</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">负秩和</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">正秩和</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {rankTest.groups.map((g) => (
                      <tr key={g.diffAbs}>
                        <td className="px-4 py-2 text-sm text-gray-900">{`等级差${g.diffAbs}`}</td>
                        <td className="px-4 py-2 text-sm text-gray-900">{g.negativeCount}</td>
                        <td className="px-4 py-2 text-sm text-gray-900">{g.positiveCount}</td>
                        <td className="px-4 py-2 text-sm text-gray-900">{g.totalCount}</td>
                        <td className="px-4 py-2 text-sm text-gray-900">{g.averageRank.toFixed(1)}</td>
                        <td className="px-4 py-2 text-sm text-gray-900">{g.negativeRankSum.toFixed(1)}</td>
                        <td className="px-4 py-2 text-sm text-gray-900">{g.positiveRankSum.toFixed(1)}</td>
                      </tr>
                    ))}
                    <tr>
                      <td className="px-4 py-2 text-sm font-medium text-gray-900">合计</td>
                      <td className="px-4 py-2 text-sm text-gray-900">{rankTest.negativeRanks}</td>
                      <td className="px-4 py-2 text-sm text-gray-900">{rankTest.positiveRanks}</td>
                      <td className="px-4 py-2 text-sm text-gray-900">{rankTest.n}</td>
                      <td className="px-4 py-2 text-sm text-gray-900"></td>
                      <td className="px-4 py-2 text-sm text-gray-900">{rankTest.negativeRankSum.toFixed(1)}</td>
                      <td className="px-4 py-2 text-sm text-gray-900">{rankTest.positiveRankSum.toFixed(1)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="mt-3 text-sm text-gray-700">
                <div>检验值Z={formatNum(rankTest.z, 4)}</div>
                <div>概率值P={formatNum(rankTest.pValue, 4)}，{Number(rankTest.pValue) < 0.05 ? 'P<0.05，拒绝H0，两种试剂总体检测符合率存在差异' : 'P≥0.05，接受H0，两种试剂总体检测符合率相同'}</div>
              </div>
            </>
          )}

          {rankMethod === 'unpaired' && rankTest?.method === 'unpaired' && (
            <div className="text-sm text-gray-700 space-y-1">
              <div>检验值Z={formatNum(rankTest.z, 4)}</div>
              <div>概率值P={formatNum(rankTest.pValue, 4)}，{Number(rankTest.pValue) < 0.05 ? 'P<0.05，拒绝H0，两组等级分布存在差异' : 'P≥0.05，接受H0，两组等级分布相同'}</div>
            </div>
          )}
        </div>

        <div className="border rounded-lg p-4 bg-white">
          <div className="flex items-center gap-6 mb-3">
            <div className="text-md font-semibold">Kappa一致性检验</div>
            <div className="flex items-center gap-4 text-sm text-gray-700">
              <label className="flex items-center gap-1">
                <input type="radio" name="semi_kappa" checked={kappaWeight === 'linear'} onChange={() => setKappaWeight('linear')} />
                线性加权
              </label>
              <label className="flex items-center gap-1">
                <input type="radio" name="semi_kappa" checked={kappaWeight === 'simple'} onChange={() => setKappaWeight('simple')} />
                简单
              </label>
              <label className="flex items-center gap-1">
                <input type="radio" name="semi_kappa" checked={kappaWeight === 'quadratic'} onChange={() => setKappaWeight('quadratic')} />
                平方加权
              </label>
            </div>
          </div>

          <table className="w-full">
            <tbody>
              <tr>
                <td className="p-2 font-medium">Kappa值</td>
                <td className="p-2">{formatNum(kappa.kappa, 4)}，{kappa.interpretation}</td>
              </tr>
              <tr>
                <td className="p-2 font-medium">标准误Se(K)</td>
                <td className="p-2">{formatNum(kappa.seK, 4)}</td>
              </tr>
              <tr>
                <td className="p-2 font-medium">95%可信区间</td>
                <td className="p-2">{formatNum(kappa.ciLower, 4)}~{formatNum(kappa.ciUpper, 4)}</td>
              </tr>
              <tr>
                <td className="p-2 font-medium">标准误Se0(K)</td>
                <td className="p-2">{formatNum(kappa.se0K, 4)}</td>
              </tr>
              <tr>
                <td className="p-2 font-medium">检验值Z</td>
                <td className="p-2">Z={formatNum(kappa.z, 4)}，概率值P={formatNum(kappa.pValue, 4)}</td>
              </tr>
              <tr>
                <td className="p-2 font-medium">检验结果</td>
                <td className="p-2">{Number(kappa.pValue) < 0.05 ? 'P<0.05，拒绝H0，Kappa值来自非0的总体' : 'P≥0.05，接受H0，Kappa值可能来自为0的总体'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}
      </>
      )}
    </div>
  );
}
