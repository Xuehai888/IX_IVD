import React from 'react';

interface Props {
  evalNormality: {
    shapiroWilk: { statistic: number; pValue: number } | null;
    dAgostino: { statistic: number; pValue: number; zSkewness: number; pSkewness: number; zKurtosis: number; pKurtosis: number } | null;
  };
  compNormality: {
    shapiroWilk: { statistic: number; pValue: number } | null;
    dAgostino: { statistic: number; pValue: number; zSkewness: number; pSkewness: number; zKurtosis: number; pKurtosis: number } | null;
  };
  diffNormality: {
    shapiroWilk: { statistic: number; pValue: number } | null;
    dAgostino: { statistic: number; pValue: number; zSkewness: number; pSkewness: number; zKurtosis: number; pKurtosis: number } | null;
  };
}

export function NormalityTests({ evalNormality, compNormality, diffNormality }: Props) {
  const isNormal = (pValue: number) => pValue >= 0.05;

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              检验方法
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              配对差值组
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              对照组
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              考核组
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          <tr>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
              偏度G1检验
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {diffNormality.dAgostino ? `Z=${diffNormality.dAgostino.zSkewness.toFixed(4)}，P=${diffNormality.dAgostino.pSkewness.toFixed(4)}` : '—'}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {compNormality.dAgostino ? `Z=${compNormality.dAgostino.zSkewness.toFixed(4)}，P=${compNormality.dAgostino.pSkewness.toFixed(4)}` : '—'}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {evalNormality.dAgostino ? `Z=${evalNormality.dAgostino.zSkewness.toFixed(4)}，P=${evalNormality.dAgostino.pSkewness.toFixed(4)}` : '—'}
            </td>
          </tr>
          <tr>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
              峰度G2检验
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {diffNormality.dAgostino ? `Z=${diffNormality.dAgostino.zKurtosis.toFixed(4)}，P=${diffNormality.dAgostino.pKurtosis.toFixed(4)}` : '—'}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {compNormality.dAgostino ? `Z=${compNormality.dAgostino.zKurtosis.toFixed(4)}，P=${compNormality.dAgostino.pKurtosis.toFixed(4)}` : '—'}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {evalNormality.dAgostino ? `Z=${evalNormality.dAgostino.zKurtosis.toFixed(4)}，P=${evalNormality.dAgostino.pKurtosis.toFixed(4)}` : '—'}
            </td>
          </tr>
          <tr>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
              D'Agostino检验
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {diffNormality.dAgostino ? (
                <>
                  X2={diffNormality.dAgostino.statistic.toFixed(4)}<br />
                  P={diffNormality.dAgostino.pValue.toFixed(4)}<br />
                  {isNormal(diffNormality.dAgostino.pValue) ? 'P≥0.05，接受H0' : 'P<0.05，拒绝H0'}
                </>
              ) : '—'}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {compNormality.dAgostino ? (
                <>
                  X2={compNormality.dAgostino.statistic.toFixed(4)}<br />
                  P={compNormality.dAgostino.pValue.toFixed(4)}<br />
                  {isNormal(compNormality.dAgostino.pValue) ? 'P≥0.05，接受H0' : 'P<0.05，拒绝H0'}
                </>
              ) : '—'}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {evalNormality.dAgostino ? (
                <>
                  X2={evalNormality.dAgostino.statistic.toFixed(4)}<br />
                  P={evalNormality.dAgostino.pValue.toFixed(4)}<br />
                  {isNormal(evalNormality.dAgostino.pValue) ? 'P≥0.05，接受H0' : 'P<0.05，拒绝H0'}
                </>
              ) : '—'}
            </td>
          </tr>
          <tr>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
              Shapiro-Wilk检验
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {diffNormality.shapiroWilk ? (
                <>
                  W={diffNormality.shapiroWilk.statistic.toFixed(4)}<br />
                  P={diffNormality.shapiroWilk.pValue.toFixed(4)}<br />
                  {isNormal(diffNormality.shapiroWilk.pValue) ? 'P≥0.05，接受H0' : 'P<0.05，拒绝H0'}
                </>
              ) : '—'}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {compNormality.shapiroWilk ? (
                <>
                  W={compNormality.shapiroWilk.statistic.toFixed(4)}<br />
                  P={compNormality.shapiroWilk.pValue.toFixed(4)}<br />
                  {isNormal(compNormality.shapiroWilk.pValue) ? 'P≥0.05，接受H0' : 'P<0.05，拒绝H0'}
                </>
              ) : '—'}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {evalNormality.shapiroWilk ? (
                <>
                  W={evalNormality.shapiroWilk.statistic.toFixed(4)}<br />
                  P={evalNormality.shapiroWilk.pValue.toFixed(4)}<br />
                  {isNormal(evalNormality.shapiroWilk.pValue) ? 'P≥0.05，接受H0' : 'P<0.05，拒绝H0'}
                </>
              ) : '—'}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
