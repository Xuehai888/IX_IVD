import React, { useRef } from 'react';
import { useProjectStore } from '../../store/projectStore';
import { DescriptiveStats } from './analysis/DescriptiveStats';
import { NormalityTests } from './analysis/NormalityTests';
import { CorrelationAnalysis } from './analysis/CorrelationAnalysis';
import { RegressionAnalysis } from './analysis/RegressionAnalysis';
import { BlandAltmanAnalysis } from './analysis/BlandAltmanAnalysis';
import { QualitativeAnalysis } from './analysis/QualitativeAnalysis';
import { PairedTests } from './analysis/PairedTests';
import { SemiQuantitativeAnalysis } from './analysis/SemiQuantitativeAnalysis';
import { RocAnalysis } from './analysis/RocAnalysis';
import * as stats from '../../utils/statistics';
import {
  calculateContingencyTable,
  calculateDiagnosticMetrics,
  calculateKappa,
  calculateMcNemar
} from '../../utils/qualitativeAnalysis';

interface DataAnalysisProps {
  records: Array<{
    data: Record<string, any>;
  }>;
}

export function DataAnalysis({ records }: DataAnalysisProps) {
  const plotRef = useRef(null);
  const { currentProject } = useProjectStore();

  const handleExportWord = async () => {
    if (currentProject?.type === 'qualitative') {
      const { generateQualitativeWordReport } = await import('../../utils/wordExport');
      const evalResults = records.map(r => r.data.考核试剂结果);
      const compResults = records.map(r => r.data.对比试剂结果);

      const contingencyTable = calculateContingencyTable(evalResults, compResults);
      const metrics = calculateDiagnosticMetrics(contingencyTable, 'binomial');
      const mcNemar = calculateMcNemar(contingencyTable, 'auto');
      const kappaResult = calculateKappa(contingencyTable);

      const data = {
        contingencyTable,
        metrics,
        mcNemar,
        kappaResult,
        n: records.length,
        rawRecords: records.map((r, index) => ({
          序号: r.data.序号 ?? index + 1,
          考核盲号: r.data.考核盲号 ?? '',
          对比盲号: r.data.对比盲号 ?? '',
          考核试剂结果: r.data.考核试剂结果 ?? '',
          对比试剂结果: r.data.对比试剂结果 ?? '',
        }))
      };

      await generateQualitativeWordReport(data);
    } else if (currentProject?.type === 'quantitative') {
      const { generateWordReport } = await import('../../utils/wordExport');
      const evalResults = records.map(r => Number(r.data.考核试剂结果));
      const compResults = records.map(r => Number(r.data.对比试剂结果));
      const differences = compResults.map((v, i) => v - evalResults[i]);

      const evalStats = stats.calculateDescriptiveStats(evalResults);
      const compStats = stats.calculateDescriptiveStats(compResults);
      const diffStats = stats.calculateDescriptiveStats(differences);

      const evalNormality = {
        shapiroWilk: stats.shapiroWilkTest(evalResults),
        dAgostino: stats.dAgostinoTest(evalResults)
      };
      const compNormality = {
        shapiroWilk: stats.shapiroWilkTest(compResults),
        dAgostino: stats.dAgostinoTest(compResults)
      };
      const diffNormality = {
        shapiroWilk: stats.shapiroWilkTest(differences),
        dAgostino: stats.dAgostinoTest(differences)
      };
      
      const correlations = stats.calculateCorrelations(compResults, evalResults);
      const regression = stats.linearRegression(compResults, evalResults);
      const blandAltman = stats.calculateBlandAltman(compResults, evalResults);
      const paired = {
        tTest: stats.pairedTTest(differences),
        wilcoxon: stats.wilcoxonSignedRankTest(differences)
      };

      const data = {
        descriptiveStats: {
          eval: evalStats,
          comp: compStats,
          diff: diffStats
        },
        normalityTests: {
          eval: evalNormality,
          comp: compNormality,
          diff: diffNormality
        },
        paired,
        correlations,
        regression,
        blandAltman,
        rawRecords: records.map((r, index) => ({
          序号: r.data.序号 ?? index + 1,
          考核盲号: r.data.考核盲号 ?? '',
          对比盲号: r.data.对比盲号 ?? '',
          考核试剂结果: Number(r.data.考核试剂结果),
          对比试剂结果: Number(r.data.对比试剂结果),
          差值: Number(r.data.对比试剂结果) - Number(r.data.考核试剂结果),
          备注: r.data.差值备注 ?? ''
        })),
        pairedDecision: diffNormality.shapiroWilk && diffNormality.dAgostino
          ? (diffNormality.shapiroWilk.pValue >= 0.05 && diffNormality.dAgostino.pValue >= 0.05 ? '配对t检验' : '配对秩和检验')
          : '配对秩和检验'
      };

      await generateWordReport(data, plotRef.current?.el);
    }
  };

  if (!records || records.length === 0) {
    return (
      <div className="text-center text-gray-500 py-8">
        暂无数据可供分析
      </div>
    );
  }

  if (currentProject?.type === 'qualitative') {
    return (
      <div className="space-y-8">
        <QualitativeAnalysis records={records} />
        <div className="flex justify-end">
          <button
            onClick={handleExportWord}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            导出到Word
          </button>
        </div>
      </div>
    );
  }

  if (currentProject?.type === 'semiQuantitative') {
    return (
      <div className="space-y-8">
        <SemiQuantitativeAnalysis records={records as any} />
      </div>
    );
  }

  if (currentProject?.type === 'roc') {
    return (
      <div className="space-y-8">
        <RocAnalysis records={records as any} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">描述性统计分析</h3>
        <DescriptiveStats 
          evalStats={stats.calculateDescriptiveStats(records.map(r => Number(r.data.考核试剂结果)))}
          compStats={stats.calculateDescriptiveStats(records.map(r => Number(r.data.对比试剂结果)))}
          diffStats={stats.calculateDescriptiveStats(records.map(r => Number(r.data.对比试剂结果) - Number(r.data.考核试剂结果)))}
        />
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">正态性检验</h3>
        <NormalityTests 
          evalNormality={{
            shapiroWilk: stats.shapiroWilkTest(records.map(r => Number(r.data.考核试剂结果))),
            dAgostino: stats.dAgostinoTest(records.map(r => Number(r.data.考核试剂结果)))
          }}
          compNormality={{
            shapiroWilk: stats.shapiroWilkTest(records.map(r => Number(r.data.对比试剂结果))),
            dAgostino: stats.dAgostinoTest(records.map(r => Number(r.data.对比试剂结果)))
          }}
          diffNormality={{
            shapiroWilk: stats.shapiroWilkTest(records.map(r => Number(r.data.对比试剂结果) - Number(r.data.考核试剂结果))),
            dAgostino: stats.dAgostinoTest(records.map(r => Number(r.data.对比试剂结果) - Number(r.data.考核试剂结果)))
          }}
        />
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">配对检验</h3>
        <PairedTests
          differences={records.map(r => Number(r.data.对比试剂结果) - Number(r.data.考核试剂结果))}
          shapiroWilk={stats.shapiroWilkTest(records.map(r => Number(r.data.对比试剂结果) - Number(r.data.考核试剂结果)))}
          dAgostino={stats.dAgostinoTest(records.map(r => Number(r.data.对比试剂结果) - Number(r.data.考核试剂结果)))}
        />
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">相关性分析</h3>
        <CorrelationAnalysis 
          correlations={stats.calculateCorrelations(
            records.map(r => Number(r.data.对比试剂结果)),
            records.map(r => Number(r.data.考核试剂结果))
          )}
        />
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">回归分析</h3>
        <RegressionAnalysis 
          regression={stats.linearRegression(
            records.map(r => Number(r.data.对比试剂结果)),
            records.map(r => Number(r.data.考核试剂结果))
          )}
        />
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Bland-Altman分析</h3>
        <BlandAltmanAnalysis 
          controlResults={records.map(r => Number(r.data.对比试剂结果))}
          evaluationResults={records.map(r => Number(r.data.考核试剂结果))}
          plotRef={plotRef}
        />
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleExportWord}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          导出到Word
        </button>
      </div>
    </div>
  );
}
