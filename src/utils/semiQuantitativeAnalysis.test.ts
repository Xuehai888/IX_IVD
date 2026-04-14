import { describe, expect, it } from 'vitest';
import { buildSemiQuantContingency, calculateSemiQuantBasicStats, calculateWeightedKappaFromContingency, pairedOrdinalSignedRank } from './semiQuantitativeAnalysis';

describe('semiQuantitativeAnalysis', () => {
  it('matches screenshot example (k=4 contingency, stats, signed-rank, weighted kappa)', () => {
    const matrix = [
      [148, 9, 21, 4],
      [18, 182, 7, 11],
      [11, 13, 143, 21],
      [6, 13, 6, 57],
    ];

    const evalIntervals: number[] = [];
    const compIntervals: number[] = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const n = matrix[r][c];
        for (let i = 0; i < n; i++) {
          evalIntervals.push(r + 1);
          compIntervals.push(c + 1);
        }
      }
    }

    const cont = buildSemiQuantContingency(evalIntervals, compIntervals, 4);
    expect(cont.total).toBe(670);
    expect(cont.colTotals).toEqual([183, 217, 177, 93]);
    expect(cont.rowTotals).toEqual([182, 218, 188, 82]);
    expect(cont.diagonal).toEqual([148, 182, 143, 57]);

    const stats = calculateSemiQuantBasicStats(cont, 'binomial');
    expect(stats.rows[0].agreement.numerator).toBe(148);
    expect(stats.rows[0].agreement.denominator).toBe(183);
    expect(stats.rows[0].agreement.percent).toBeCloseTo(80.87, 2);

    expect(stats.rows[0].expected.numerator).toBe(148);
    expect(stats.rows[0].expected.denominator).toBe(182);
    expect(stats.rows[0].expected.percent).toBeCloseTo(81.32, 2);

    expect(stats.overall.numerator).toBe(530);
    expect(stats.overall.denominator).toBe(670);
    expect(stats.overall.percent).toBeCloseTo(79.10, 2);

    const sr = pairedOrdinalSignedRank(evalIntervals, compIntervals);
    expect(sr).not.toBeNull();
    if (sr) {
      expect(Math.abs(sr.z)).toBeCloseTo(0.5866, 2);
      expect(sr.pValue).toBeCloseTo(0.5575, 2);
    }

    const kappa = calculateWeightedKappaFromContingency(cont, 'linear');
    expect(kappa.kappa).toBeCloseTo(0.7082, 3);
    expect(kappa.seK).toBeCloseTo(0.0237, 3);
    expect(kappa.ciLower).toBeCloseTo(0.6617, 3);
    expect(kappa.ciUpper).toBeCloseTo(0.7547, 3);
    expect(kappa.se0K).toBeCloseTo(0.0270, 3);
    expect(kappa.z).toBeCloseTo(26.256, 2);
    expect(kappa.pValue).toBeLessThan(1e-6);
  });
});
