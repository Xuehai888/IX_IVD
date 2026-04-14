import React, { useMemo, useRef, useState } from 'react';
import Plot from 'react-plotly.js';
import { calculateRoc } from '../../../utils/rocAnalysis';

interface Props {
  records: Array<{ data: { 样本属性: any; 检测值: any } }>;
}

export function RocAnalysis({ records }: Props) {
  const plotRef = useRef<any>(null);
  const [direction, setDirection] = useState<'<=' | '>='>('<=');

  const formatNum = (value: any, digits = 4) => {
    const v = Number(value);
    return Number.isFinite(v) ? v.toFixed(digits) : '--';
  };

  const samples = useMemo(() => {
    return records
      .map(r => ({ label: Number(r.data.样本属性), value: Number(r.data.检测值) }))
      .filter(s => Number.isFinite(s.label) && Number.isFinite(s.value));
  }, [records]);

  const roc = useMemo(() => calculateRoc(samples, direction), [samples, direction]);

  if (!roc) {
    return (
      <div className="text-center text-gray-500 py-8">
        数据不足（需同时包含阳性(1)与阴性(0)样本）
      </div>
    );
  }

  const { summary, points, rocCurve } = roc;

  const exportWord = async () => {
    const { generateRocWordReport } = await import('../../../utils/wordExport');
    await generateRocWordReport({
      direction,
      summary,
      points,
      rawRecords: records.map((r, index) => ({
        序号: r.data.序号 ?? index + 1,
        样本属性: String(r.data.样本属性),
        检测值: Number(r.data.检测值),
      }))
    }, plotRef.current?.el);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 text-sm text-gray-700">
          <div className="font-medium">判定方向</div>
          <label className="flex items-center gap-1">
            <input type="radio" name="roc_dir" checked={direction === '<='} onChange={() => setDirection('<=')} />
            检测值≤cutoff 判阳性
          </label>
          <label className="flex items-center gap-1">
            <input type="radio" name="roc_dir" checked={direction === '>='} onChange={() => setDirection('>=')} />
            检测值≥cutoff 判阳性
          </label>
        </div>
        <button
          onClick={exportWord}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          导出到Word
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 border rounded-lg p-4 bg-white">
          <div className="text-md font-semibold mb-3">统计值</div>
          <table className="w-full">
            <tbody className="divide-y divide-gray-200">
              <tr>
                <td className="p-2 font-medium">样本量</td>
                <td className="p-2">阳性样本={summary.positiveCount}，阴性样本={summary.negativeCount}</td>
              </tr>
              <tr>
                <td className="p-2 font-medium">最优cutoff</td>
                <td className="p-2">
                  {summary.bestCutoff
                    ? `${summary.bestCutoff.cutoffLabel}（敏感度=${(summary.bestCutoff.sensitivity * 100).toFixed(2)}%；特异性=${(summary.bestCutoff.specificity * 100).toFixed(2)}%）`
                    : '—'}
                </td>
              </tr>
              <tr>
                <td className="p-2 font-medium">AUC面积</td>
                <td className="p-2">{formatNum(summary.auc, 4)}</td>
              </tr>
              <tr>
                <td className="p-2 font-medium">标准误SE</td>
                <td className="p-2">{formatNum(summary.aucSE, 4)}</td>
              </tr>
              <tr>
                <td className="p-2 font-medium">95%CI</td>
                <td className="p-2">{formatNum(summary.aucCILower, 4)}~{formatNum(summary.aucCIUpper, 4)}</td>
              </tr>
              <tr>
                <td className="p-2 font-medium">Z值</td>
                <td className="p-2">Z={formatNum(summary.z, 4)}，P={formatNum(summary.pValue, 4)}</td>
              </tr>
              <tr>
                <td className="p-2 font-medium">检验结果</td>
                <td className="p-2">{Number(summary.pValue) < 0.05 ? 'P<0.05，拒绝H0，试剂有诊断意义' : 'P≥0.05，接受H0，试剂无诊断意义'}</td>
              </tr>
            </tbody>
          </table>

          <div className="mt-6">
            <Plot
              ref={plotRef}
              data={[
                {
                  x: rocCurve.fpr,
                  y: rocCurve.tpr,
                  type: 'scatter',
                  mode: 'lines',
                  name: 'ROC曲线',
                  line: { color: 'blue' }
                },
                {
                  x: [0, 1],
                  y: [0, 1],
                  type: 'scatter',
                  mode: 'lines',
                  name: '参考线',
                  line: { color: 'gray' }
                }
              ]}
              layout={{
                title: 'ROC曲线',
                xaxis: { title: '1 - 特异性' },
                yaxis: { title: '灵敏度' },
                width: 700,
                height: 520,
                showlegend: false,
                font: { family: 'Arial', size: 14 }
              }}
              config={{
                responsive: true,
                displayModeBar: true,
                toImageButtonOptions: {
                  format: 'png',
                  filename: 'roc_plot',
                  height: 800,
                  width: 1200,
                  scale: 2
                }
              }}
            />
          </div>
        </div>

        <div className="border rounded-lg p-4 bg-white">
          <div className="text-md font-semibold mb-3">阈值表</div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">临界值</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">灵敏度</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">特异性</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">约登指数</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {points.map((p) => (
                  <tr key={p.cutoffLabel}>
                    <td className="px-4 py-2 text-sm text-gray-900">{p.cutoffLabel}</td>
                    <td className="px-4 py-2 text-sm text-gray-900">{(p.sensitivity * 100).toFixed(2)}%</td>
                    <td className="px-4 py-2 text-sm text-gray-900">{(p.specificity * 100).toFixed(2)}%</td>
                    <td className="px-4 py-2 text-sm text-gray-900">{formatNum(p.youden, 4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
