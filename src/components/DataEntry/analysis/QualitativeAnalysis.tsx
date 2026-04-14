import React, { useMemo, useState } from 'react';
import {
  calculateContingencyTable,
  calculateDiagnosticMetrics,
  calculateKappa,
  calculateMcNemar,
  type McNemarMethod,
  type ProportionCIMethod
} from '../../../utils/qualitativeAnalysis';

interface QualitativeAnalysisProps {
  records: Array<{
    data: {
      考核试剂结果: string;
      对比试剂结果: string;
    };
  }>;
}

export function QualitativeAnalysis({ records }: QualitativeAnalysisProps) {
  const [ciMethod, setCiMethod] = useState<ProportionCIMethod>('binomial');
  const [mcNemarMethod, setMcNemarMethod] = useState<McNemarMethod>('auto');

  const evalResults = useMemo(() => records.map(r => r.data.考核试剂结果), [records]);
  const compResults = useMemo(() => records.map(r => r.data.对比试剂结果), [records]);

  const contingencyTable = calculateContingencyTable(evalResults, compResults);
  const metrics = calculateDiagnosticMetrics(contingencyTable, ciMethod);
  const mcNemar = calculateMcNemar(contingencyTable, mcNemarMethod);
  const kappaResult = calculateKappa(contingencyTable);

  const ciLabel = (m: ProportionCIMethod) => {
    if (m === 'binomial') return '二项分布法(推荐)';
    if (m === 'wilson') return 'Score(Wilson)';
    if (m === 'modifiedWald') return 'Modified Wald';
    return 'Wald';
  };

  const mcNemarLabel = (m: McNemarMethod) => {
    if (m === 'auto') return '自动选择';
    if (m === 'exact') return '精确概率法';
    if (m === 'chiSquareCC') return '校正卡方';
    return '普通卡方';
  };

  return (
    <div className="space-y-8">
      {/* 四格表 */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">四格表分析</h3>
        <div className="grid grid-cols-2 gap-6">
          <div className="border rounded-lg p-4">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="border p-2" colSpan={2} rowSpan={2}></th>
                  <th className="border p-2" colSpan={2}>对照试剂</th>
                  <th className="border p-2" rowSpan={2}>合计</th>
                </tr>
                <tr>
                  <th className="border p-2">阳性(+)</th>
                  <th className="border p-2">阴性(-)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th className="border p-2" rowSpan={2}>考核试剂</th>
                  <th className="border p-2">阳性(+)</th>
                  <td className="border p-2 text-center">A {contingencyTable.truePositive}</td>
                  <td className="border p-2 text-center">B {contingencyTable.falsePositive}</td>
                  <td className="border p-2 text-center">A+B {contingencyTable.truePositive + contingencyTable.falsePositive}</td>
                </tr>
                <tr>
                  <th className="border p-2">阴性(-)</th>
                  <td className="border p-2 text-center">C {contingencyTable.falseNegative}</td>
                  <td className="border p-2 text-center">D {contingencyTable.trueNegative}</td>
                  <td className="border p-2 text-center">C+D {contingencyTable.falseNegative + contingencyTable.trueNegative}</td>
                </tr>
                <tr>
                  <th className="border p-2" colSpan={2}>合计</th>
                  <td className="border p-2 text-center">A+C {contingencyTable.truePositive + contingencyTable.falseNegative}</td>
                  <td className="border p-2 text-center">B+D {contingencyTable.falsePositive + contingencyTable.trueNegative}</td>
                  <td className="border p-2 text-center">ABCD {Object.values(contingencyTable).reduce((a, b) => a + b, 0)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* 基础数据统计 */}
          <div className="border rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-md font-semibold">基础数据统计</h4>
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
            <table className="w-full">
              <thead>
                <tr>
                  <th className="text-left p-2">编号</th>
                  <th className="text-left p-2">数值比</th>
                  <th className="text-left p-2">百分率 (95%可信区间)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-2">阳性符合率</td>
                  <td className="p-2">{`${metrics.sensitivity.numerator}/${metrics.sensitivity.denominator}`}</td>
                  <td className="p-2">{metrics.sensitivity.percent.toFixed(2)}% ({(metrics.sensitivity.ciLower * 100).toFixed(2)}%~{(metrics.sensitivity.ciUpper * 100).toFixed(2)}%)</td>
                </tr>
                <tr>
                  <td className="p-2">阴性符合率</td>
                  <td className="p-2">{`${metrics.specificity.numerator}/${metrics.specificity.denominator}`}</td>
                  <td className="p-2">{metrics.specificity.percent.toFixed(2)}% ({(metrics.specificity.ciLower * 100).toFixed(2)}%~{(metrics.specificity.ciUpper * 100).toFixed(2)}%)</td>
                </tr>
                <tr>
                  <td className="p-2">阳性预期值</td>
                  <td className="p-2">{`${metrics.ppv.numerator}/${metrics.ppv.denominator}`}</td>
                  <td className="p-2">{metrics.ppv.percent.toFixed(2)}% ({(metrics.ppv.ciLower * 100).toFixed(2)}%~{(metrics.ppv.ciUpper * 100).toFixed(2)}%)</td>
                </tr>
                <tr>
                  <td className="p-2">阴性预期值</td>
                  <td className="p-2">{`${metrics.npv.numerator}/${metrics.npv.denominator}`}</td>
                  <td className="p-2">{metrics.npv.percent.toFixed(2)}% ({(metrics.npv.ciLower * 100).toFixed(2)}%~{(metrics.npv.ciUpper * 100).toFixed(2)}%)</td>
                </tr>
                <tr>
                  <td className="p-2">总符合率</td>
                  <td className="p-2">{`${metrics.accuracy.numerator}/${metrics.accuracy.denominator}`}</td>
                  <td className="p-2">{metrics.accuracy.percent.toFixed(2)}% ({(metrics.accuracy.ciLower * 100).toFixed(2)}%~{(metrics.accuracy.ciUpper * 100).toFixed(2)}%)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* McNemar检验 */}
      <div className="bg-white p-6 rounded-lg shadow">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">配对卡方检验 (McNemar)</h3>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span>检验方法</span>
            <select
              className="border rounded px-2 py-1"
              value={mcNemarMethod}
              onChange={(e) => setMcNemarMethod(e.target.value as McNemarMethod)}
            >
              <option value="auto">{mcNemarLabel('auto')}</option>
              <option value="exact">{mcNemarLabel('exact')}</option>
              <option value="chiSquareCC">{mcNemarLabel('chiSquareCC')}</option>
              <option value="chiSquare">{mcNemarLabel('chiSquare')}</option>
            </select>
          </div>
        </div>
        <table className="w-full">
          <tbody>
            <tr>
              <td className="p-2 font-medium">检验方法</td>
              <td className="p-2">{mcNemarLabel(mcNemar.method)}</td>
            </tr>
            <tr>
              <td className="p-2 font-medium">卡方值</td>
              <td className="p-2">{mcNemar.chiSquare === undefined ? '无' : mcNemar.chiSquare.toFixed(4)}</td>
            </tr>
            <tr>
              <td className="p-2 font-medium">概率P</td>
              <td className="p-2">{mcNemar.pValue.toFixed(4)}</td>
            </tr>
            <tr>
              <td className="p-2 font-medium">检验结果</td>
              <td className="p-2">
                {mcNemar.pValue < 0.05 ? 
                  '两种方法检测结果存在显著差异 (p < 0.05)' : 
                  '两种方法检测结果无显著差异 (p ≥ 0.05)'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Kappa一致性检验 */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Kappa一致性检验</h3>
        <table className="w-full">
          <tbody>
            <tr>
              <td className="p-2 font-medium">Kappa值</td>
              <td className="p-2">{kappaResult.kappa.toFixed(4)}</td>
            </tr>
            <tr>
              <td className="p-2 font-medium">标准误Se(K)</td>
              <td className="p-2">{kappaResult.seK.toFixed(4)}</td>
            </tr>
            <tr>
              <td className="p-2 font-medium">95%可信区间</td>
              <td className="p-2">
                {kappaResult.ciLower.toFixed(4)} ~ {kappaResult.ciUpper.toFixed(4)}
              </td>
            </tr>
            <tr>
              <td className="p-2 font-medium">标准误Se0(K)</td>
              <td className="p-2">{kappaResult.se0K.toFixed(4)}</td>
            </tr>
            <tr>
              <td className="p-2 font-medium">检验值Z</td>
              <td className="p-2">{kappaResult.z.toFixed(4)}，概率P={kappaResult.pValue.toFixed(4)}</td>
            </tr>
            <tr>
              <td className="p-2 font-medium">检验结果</td>
              <td className="p-2">
                {kappaResult.pValue < 0.05 ? 'P<0.05，拒绝H0，Kappa值来自非0的总体。' : 'P≥0.05，接受H0，Kappa值可能来自为0的总体。'} 一致性{kappaResult.interpretation}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
