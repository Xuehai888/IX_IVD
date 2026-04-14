import React, { useMemo, useState } from 'react';
import { pairedTTest, wilcoxonSignedRankTest } from '../../../utils/statistics';
type Method = 'auto' | 't' | 'wilcoxon';

interface Props {
  differences: number[];
  shapiroWilk: { statistic: number; pValue: number } | null;
  dAgostino: { statistic: number; pValue: number } | null;
}

export function PairedTests({ differences, shapiroWilk, dAgostino }: Props) {
  const [method, setMethod] = useState<Method>('auto');

  const isDiffNormal = useMemo(() => {
    if (!shapiroWilk || !dAgostino) return false;
    return shapiroWilk.pValue >= 0.05 && dAgostino.pValue >= 0.05;
  }, [shapiroWilk, dAgostino]);

  const resolvedMethod: Method = method === 'auto' ? (isDiffNormal ? 't' : 'wilcoxon') : method;

  const tRes = useMemo(() => pairedTTest(differences), [differences]);
  const wRes = useMemo(() => wilcoxonSignedRankTest(differences), [differences]);

  const result = resolvedMethod === 't' ? tRes : wRes;
  if (!result) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-6 text-sm text-gray-700">
        <div className="flex items-center gap-2">
          <span className="font-medium">检验方法</span>
          <label className="flex items-center gap-1">
            <input type="radio" name="paired_method" value="auto" checked={method === 'auto'} onChange={() => setMethod('auto')} />
            自动选择
          </label>
          <label className="flex items-center gap-1">
            <input type="radio" name="paired_method" value="t" checked={method === 't'} onChange={() => setMethod('t')} />
            配对t检验
          </label>
          <label className="flex items-center gap-1">
            <input type="radio" name="paired_method" value="wilcoxon" checked={method === 'wilcoxon'} onChange={() => setMethod('wilcoxon')} />
            配对秩和检验
          </label>
        </div>
        <div className="text-gray-500">
          自动选择：差值同时通过Shapiro-Wilk与D'Agostino检验时使用配对t检验，否则使用配对秩和检验
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <tbody className="bg-white divide-y divide-gray-200">
            {resolvedMethod === 't' && tRes && (
              <>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">配对t检验</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">t={tRes.t.toFixed(4)}，v={tRes.df}</td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">概率值P</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{tRes.pValue.toFixed(4)}</td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">结果</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {tRes.pValue < 0.05 ? 'p<0.05，拒绝H0，两种试剂检测结果存在差异' : 'p≥0.05，接受H0，两种试剂检测结果相同'}
                  </td>
                </tr>
              </>
            )}

            {resolvedMethod === 'wilcoxon' && wRes && (
              <>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">配对秩和检验</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">T={wRes.T.toFixed(4)}，Z={wRes.z.toFixed(4)}</td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">概率值P</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{wRes.pValue.toFixed(4)}</td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">结果</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {wRes.pValue < 0.05 ? 'p<0.05，拒绝H0，两种试剂检测结果存在差异' : 'p≥0.05，接受H0，两种试剂检测结果相同'}
                  </td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
