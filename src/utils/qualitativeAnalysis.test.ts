import { describe, expect, it } from 'vitest';
import { calculateContingencyTable, calculateDiagnosticMetrics, calculateKappa, calculateMcNemar } from './qualitativeAnalysis';

describe('qualitativeAnalysis', () => {
  it('matches screenshot example (A=180,B=5,C=8,D=200)', () => {
    const evalResults: string[] = [];
    const compResults: string[] = [];

    const push = (e: string, c: string, n: number) => {
      for (let i = 0; i < n; i++) {
        evalResults.push(e);
        compResults.push(c);
      }
    };

    push('+', '+', 180);
    push('+', '-', 5);
    push('-', '+', 8);
    push('-', '-', 200);

    const table = calculateContingencyTable(evalResults, compResults);
    expect(table.truePositive).toBe(180);
    expect(table.falsePositive).toBe(5);
    expect(table.falseNegative).toBe(8);
    expect(table.trueNegative).toBe(200);

    const metrics = calculateDiagnosticMetrics(table, 'binomial');
    expect(metrics.sensitivity.percent).toBeCloseTo(95.74, 2);
    expect(metrics.sensitivity.ciLower * 100).toBeCloseTo(91.79, 1);
    expect(metrics.sensitivity.ciUpper * 100).toBeCloseTo(98.15, 1);

    expect(metrics.specificity.percent).toBeCloseTo(97.56, 2);
    expect(metrics.specificity.ciLower * 100).toBeCloseTo(94.40, 1);
    expect(metrics.specificity.ciUpper * 100).toBeCloseTo(99.20, 1);

    expect(metrics.ppv.percent).toBeCloseTo(97.30, 2);
    expect(metrics.ppv.ciLower * 100).toBeCloseTo(93.81, 1);
    expect(metrics.ppv.ciUpper * 100).toBeCloseTo(99.12, 1);

    expect(metrics.npv.percent).toBeCloseTo(96.15, 2);
    expect(metrics.npv.ciLower * 100).toBeCloseTo(92.56, 1);
    expect(metrics.npv.ciUpper * 100).toBeCloseTo(98.33, 1);

    expect(metrics.accuracy.percent).toBeCloseTo(96.69, 2);
    expect(metrics.accuracy.ciLower * 100).toBeCloseTo(94.41, 1);
    expect(metrics.accuracy.ciUpper * 100).toBeCloseTo(98.23, 1);

    const mcNemar = calculateMcNemar(table, 'auto');
    expect(mcNemar.method).toBe('exact');
    expect(mcNemar.pValue).toBeCloseTo(0.5811, 3);

    const kappa = calculateKappa(table);
    expect(kappa.kappa).toBeCloseTo(0.9337, 4);
    expect(kappa.seK).toBeCloseTo(0.0181, 3);
    expect(kappa.ciLower).toBeCloseTo(0.8982, 3);
    expect(kappa.ciUpper).toBeCloseTo(0.9691, 3);
    expect(kappa.z).toBeCloseTo(18.5115, 2);
    expect(kappa.pValue).toBeLessThan(1e-6);
  });
});

