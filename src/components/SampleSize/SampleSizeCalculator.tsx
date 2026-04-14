import React, { useMemo, useState } from 'react';
import { sampleSizeQualitativeMethod1, sampleSizeQualitativeMethod2, sampleSizePairedMeanComparison } from '../../utils/sampleSize';

export function SampleSizeCalculator() {
  const [alpha1, setAlpha1] = useState(0.05);
  const [p1, setP1] = useState(0.95);
  const [delta1, setDelta1] = useState(0.05);

  const [alpha2, setAlpha2] = useState(0.05);
  const [beta2, setBeta2] = useState(0.2);
  const [p2, setP2] = useState(0.95);
  const [delta2, setDelta2] = useState(0.05);

  const [alpha3, setAlpha3] = useState(0.05);
  const [beta3, setBeta3] = useState(0.2);
  const [sigma3, setSigma3] = useState(2.5);
  const [delta3, setDelta3] = useState(1);

  const n1 = useMemo(() => sampleSizeQualitativeMethod1(alpha1, p1, delta1), [alpha1, p1, delta1]);
  const n2 = useMemo(() => sampleSizeQualitativeMethod2(alpha2, beta2, p2, delta2), [alpha2, beta2, p2, delta2]);
  const n3 = useMemo(() => sampleSizePairedMeanComparison(alpha3, beta3, sigma3, delta3), [alpha3, beta3, sigma3, delta3]);

  const exportWord = async () => {
    const { generateSampleSizeWordReport } = await import('../../utils/wordExport');
    await generateSampleSizeWordReport({
      blocks: [
        {
          title: '定性设计方法1（n=Uα²×P(1-P)/δ²）',
          params: [
            { label: 'α（显著水平）', value: alpha1 },
            { label: 'P（符合率）', value: p1 },
            { label: 'δ（允许误差）', value: delta1 },
          ],
          result: `${n1} 例`
        },
        {
          title: '定性设计方法2（n=(Uα+Uβ)²×P(1-P)/δ²）',
          params: [
            { label: 'α（显著水平，双侧）', value: alpha2 },
            { label: 'β（1-β，检验效能）', value: beta2 },
            { label: 'P（符合率）', value: p2 },
            { label: 'δ（允许误差）', value: delta2 },
          ],
          result: `${n2} 例`
        },
        {
          title: '配对设计均数比较（定量）',
          params: [
            { label: 'α（显著水平，双侧）', value: alpha3 },
            { label: 'β（1-β，检验效能）', value: beta3 },
            { label: 'σ（总体标准差）', value: sigma3 },
            { label: 'δ（允许误差）', value: delta3 },
          ],
          result: `${n3} 例`
        }
      ]
    });
  };

  const field = (value: number, setValue: (v: number) => void) => (
    <input
      type="number"
      value={value}
      step="any"
      onChange={(e) => setValue(Number(e.target.value))}
      className="w-28 px-3 py-2 border border-gray-300 rounded-md"
    />
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="text-lg font-semibold">样本量计算</div>
        <button
          onClick={exportWord}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          导出到Word
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow space-y-4">
          <div className="text-md font-semibold">定性设计方法1</div>
          <div className="text-sm text-gray-700">n=Uα²×P(1-P)/δ²</div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">α（显著水平）</div>
              {field(alpha1, setAlpha1)}
            </div>
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">P（符合率）</div>
              {field(p1, setP1)}
            </div>
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">δ（允许误差）</div>
              {field(delta1, setDelta1)}
            </div>
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium text-gray-900">计算结果</div>
              <div className="text-sm text-gray-900">{n1} 例</div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow space-y-4">
          <div className="text-md font-semibold">配对设计均数比较（定量）</div>
          <div className="text-sm text-gray-700">n=((Uα+Uβ)×σ/δ)²+Uα²/2</div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">α（显著水平，双侧）</div>
              {field(alpha3, setAlpha3)}
            </div>
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">β（1-β，检验效能）</div>
              {field(beta3, setBeta3)}
            </div>
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">σ（总体标准差）</div>
              {field(sigma3, setSigma3)}
            </div>
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">δ（允许误差）</div>
              {field(delta3, setDelta3)}
            </div>
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium text-gray-900">计算结果</div>
              <div className="text-sm text-gray-900">{n3} 例</div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow space-y-4">
        <div className="text-md font-semibold">定性设计方法2</div>
        <div className="text-sm text-gray-700">n=(Uα+Uβ)²×P(1-P)/δ²</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-700">α（显著水平，双侧）</div>
            {field(alpha2, setAlpha2)}
          </div>
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-700">β（1-β，检验效能）</div>
            {field(beta2, setBeta2)}
          </div>
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-700">P（符合率）</div>
            {field(p2, setP2)}
          </div>
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-700">δ（允许误差）</div>
            {field(delta2, setDelta2)}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="text-sm font-medium text-gray-900">计算结果</div>
          <div className="text-sm text-gray-900">{n2} 例</div>
        </div>
      </div>
    </div>
  );
}
