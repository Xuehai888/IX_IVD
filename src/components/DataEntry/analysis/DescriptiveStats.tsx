import React from 'react';

interface DescriptiveStatsProps {
  evalStats: {
    n: number;
    mean: number;
    median: number;
    stdDev: number;
    min: number;
    max: number;
    variance: number;
    skewness: number;
    kurtosis: number;
  } | null;
  compStats: {
    n: number;
    mean: number;
    median: number;
    stdDev: number;
    min: number;
    max: number;
    variance: number;
    skewness: number;
    kurtosis: number;
  } | null;
  diffStats: {
    n: number;
    mean: number;
    median: number;
    stdDev: number;
    min: number;
    max: number;
    variance: number;
    skewness: number;
    kurtosis: number;
  } | null;
}

export function DescriptiveStats({ evalStats, compStats, diffStats }: DescriptiveStatsProps) {
  if (!evalStats || !compStats || !diffStats) return null;

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              统计指标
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
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">样本量</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{diffStats.n}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{compStats.n}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{evalStats.n}</td>
          </tr>
          <tr>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">均值</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{diffStats.mean?.toFixed(3)}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{compStats.mean?.toFixed(3)}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{evalStats.mean?.toFixed(3)}</td>
          </tr>
          <tr>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">标准差</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{diffStats.stdDev?.toFixed(3)}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{compStats.stdDev?.toFixed(3)}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{evalStats.stdDev?.toFixed(3)}</td>
          </tr>
          <tr>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">中位数</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{diffStats.median?.toFixed(3)}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{compStats.median?.toFixed(3)}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{evalStats.median?.toFixed(3)}</td>
          </tr>
          <tr>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">最大值</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{diffStats.max?.toFixed(3)}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{compStats.max?.toFixed(3)}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{evalStats.max?.toFixed(3)}</td>
          </tr>
          <tr>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">最小值</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{diffStats.min?.toFixed(3)}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{compStats.min?.toFixed(3)}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{evalStats.min?.toFixed(3)}</td>
          </tr>
          <tr>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">偏度</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{diffStats.skewness?.toFixed(4)}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{compStats.skewness?.toFixed(4)}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{evalStats.skewness?.toFixed(4)}</td>
          </tr>
          <tr>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">峰度</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{diffStats.kurtosis?.toFixed(4)}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{compStats.kurtosis?.toFixed(4)}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{evalStats.kurtosis?.toFixed(4)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
