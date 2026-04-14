import { betaInv, normalCDF } from './statistics';

export type ProportionCIMethod = 'binomial' | 'wilson' | 'wald' | 'modifiedWald';
export type SemiQuantRankMethod = 'paired' | 'unpaired';
export type SemiQuantKappaWeight = 'linear' | 'simple' | 'quadratic';

export interface SemiQuantContingency {
  k: number;
  matrix: number[][];
  rowTotals: number[];
  colTotals: number[];
  total: number;
  diagonal: number[];
  diagonalSum: number;
}

export interface ProportionResult {
  numerator: number;
  denominator: number;
  proportion: number;
  percent: number;
  ciLower: number;
  ciUpper: number;
}

export interface SemiQuantIntervalStatsRow {
  index: number;
  agreement: ProportionResult;
  expected: ProportionResult;
}

export interface SemiQuantBasicStats {
  rows: SemiQuantIntervalStatsRow[];
  overall: ProportionResult;
  ciMethod: ProportionCIMethod;
}

export interface SignedRankGroupRow {
  diffAbs: number;
  negativeCount: number;
  positiveCount: number;
  totalCount: number;
  averageRank: number;
  negativeRankSum: number;
  positiveRankSum: number;
}

export interface PairedSignedRankResult {
  method: 'paired';
  n: number;
  negativeRanks: number;
  positiveRanks: number;
  ties: number;
  negativeRankSum: number;
  positiveRankSum: number;
  groups: SignedRankGroupRow[];
  z: number;
  pValue: number;
}

export interface UnpairedRankSumResult {
  method: 'unpaired';
  n1: number;
  n2: number;
  rankSum1: number;
  rankSum2: number;
  u: number;
  z: number;
  pValue: number;
}

export type SemiQuantRankTestResult = PairedSignedRankResult | UnpairedRankSumResult;

export interface WeightedKappaResult {
  weight: SemiQuantKappaWeight;
  kappa: number;
  seK: number;
  ciLower: number;
  ciUpper: number;
  se0K: number;
  z: number;
  pValue: number;
  interpretation: string;
}

export function buildSemiQuantContingency(evalIntervals: number[], compIntervals: number[], k: number): SemiQuantContingency {
  const matrix: number[][] = Array.from({ length: k }, () => Array.from({ length: k }, () => 0));
  const rowTotals = Array.from({ length: k }, () => 0);
  const colTotals = Array.from({ length: k }, () => 0);
  const diagonal = Array.from({ length: k }, () => 0);

  const n = Math.min(evalIntervals.length, compIntervals.length);
  for (let i = 0; i < n; i++) {
    const r0 = evalIntervals[i] - 1;
    const c0 = compIntervals[i] - 1;
    if (!Number.isInteger(r0) || !Number.isInteger(c0)) continue;
    const r = r0;
    const c = c0;
    if (r < 0 || r >= k || c < 0 || c >= k) continue;
    matrix[r][c] += 1;
    rowTotals[r] += 1;
    colTotals[c] += 1;
    if (r === c) diagonal[r] += 1;
  }

  const total = rowTotals.reduce((a, b) => a + b, 0);
  const diagonalSum = diagonal.reduce((a, b) => a + b, 0);

  return { k, matrix, rowTotals, colTotals, total, diagonal, diagonalSum };
}

export function calculateSemiQuantBasicStats(cont: SemiQuantContingency, ciMethod: ProportionCIMethod = 'binomial'): SemiQuantBasicStats {
  const rows: SemiQuantIntervalStatsRow[] = [];
  for (let idx = 0; idx < cont.k; idx++) {
    rows.push({
      index: idx + 1,
      agreement: buildProportion(cont.diagonal[idx], cont.colTotals[idx], ciMethod),
      expected: buildProportion(cont.diagonal[idx], cont.rowTotals[idx], ciMethod),
    });
  }
  const overall = buildProportion(cont.diagonalSum, cont.total, ciMethod);
  return { rows, overall, ciMethod };
}

function buildProportion(numerator: number, denominator: number, method: ProportionCIMethod): ProportionResult {
  const p = denominator > 0 ? numerator / denominator : NaN;
  const ci = proportionCI(numerator, denominator, method);
  return { numerator, denominator, proportion: p, percent: p * 100, ciLower: ci.lower, ciUpper: ci.upper };
}

function proportionCI(numerator: number, denominator: number, method: ProportionCIMethod, alpha = 0.05): { lower: number; upper: number } {
  if (denominator <= 0) return { lower: NaN, upper: NaN };
  const z = 1.959963984540054;
  const p = numerator / denominator;

  if (method === 'wald') {
    const se = Math.sqrt((p * (1 - p)) / denominator);
    return { lower: clamp01(p - z * se), upper: clamp01(p + z * se) };
  }

  if (method === 'modifiedWald') {
    const nAdj = denominator + z * z;
    const pAdj = (numerator + (z * z) / 2) / nAdj;
    const se = Math.sqrt((pAdj * (1 - pAdj)) / nAdj);
    return { lower: clamp01(pAdj - z * se), upper: clamp01(pAdj + z * se) };
  }

  if (method === 'wilson') {
    const denom = 1 + (z * z) / denominator;
    const center = (p + (z * z) / (2 * denominator)) / denom;
    const half = (z * Math.sqrt((p * (1 - p)) / denominator + (z * z) / (4 * denominator * denominator))) / denom;
    return { lower: clamp01(center - half), upper: clamp01(center + half) };
  }

  const a = numerator;
  const n = denominator;
  const lower = a === 0 ? 0 : betaInv(alpha / 2, a, n - a + 1);
  const upper = a === n ? 1 : betaInv(1 - alpha / 2, a + 1, n - a);
  return { lower, upper };
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function pairedOrdinalSignedRank(evalIntervals: number[], compIntervals: number[]): PairedSignedRankResult | null {
  const diffs: number[] = [];
  for (let i = 0; i < Math.min(evalIntervals.length, compIntervals.length); i++) {
    const d = evalIntervals[i] - compIntervals[i];
    if (!Number.isFinite(d) || d === 0) continue;
    diffs.push(d);
  }
  if (diffs.length === 0) return null;

  const abs = diffs.map(v => Math.abs(v));
  const ranks = rankAverage(abs);

  const grouped: Record<number, { negativeCount: number; positiveCount: number; totalCount: number; averageRank: number; negativeRankSum: number; positiveRankSum: number; }> = {};

  let wPlus = 0;
  let wMinus = 0;
  for (let i = 0; i < diffs.length; i++) {
    const a = abs[i];
    const r = ranks[i];
    if (!grouped[a]) {
      grouped[a] = { negativeCount: 0, positiveCount: 0, totalCount: 0, averageRank: r, negativeRankSum: 0, positiveRankSum: 0 };
    }
    grouped[a].totalCount += 1;
    grouped[a].averageRank = r;
    if (diffs[i] > 0) {
      grouped[a].positiveCount += 1;
      grouped[a].positiveRankSum += r;
      wPlus += r;
    } else {
      grouped[a].negativeCount += 1;
      grouped[a].negativeRankSum += r;
      wMinus += r;
    }
  }

  const groups = Object.keys(grouped)
    .map(k => Number(k))
    .sort((a, b) => a - b)
    .map((k) => ({
      diffAbs: k,
      negativeCount: grouped[k].negativeCount,
      positiveCount: grouped[k].positiveCount,
      totalCount: grouped[k].totalCount,
      averageRank: grouped[k].averageRank,
      negativeRankSum: grouped[k].negativeRankSum,
      positiveRankSum: grouped[k].positiveRankSum,
    }));

  const n = diffs.length;

  const sortedAbs = abs.slice().sort((a, b) => a - b);
  let tieAdj = 0;
  let i = 0;
  while (i < sortedAbs.length) {
    let j = i;
    while (j + 1 < sortedAbs.length && sortedAbs[j + 1] === sortedAbs[i]) j++;
    const t = j - i + 1;
    if (t > 1) tieAdj += (t * t * t - t);
    i = j + 1;
  }

  const meanW = (n * (n + 1)) / 4;
  let varW = (n * (n + 1) * (2 * n + 1)) / 24;
  if (tieAdj > 0) varW -= tieAdj / 48;

  const cc = 0.5 * Math.sign(wPlus - meanW);
  const z = (wPlus - meanW - cc) / Math.sqrt(varW);
  const pValue = 2 * (1 - normalCDF(Math.abs(z)));

  const positiveRanks = groups.reduce((acc, g) => acc + g.positiveCount, 0);
  const negativeRanks = groups.reduce((acc, g) => acc + g.negativeCount, 0);
  const ties = Math.min(evalIntervals.length, compIntervals.length) - positiveRanks - negativeRanks;

  return {
    method: 'paired',
    n,
    negativeRanks,
    positiveRanks,
    ties,
    negativeRankSum: wMinus,
    positiveRankSum: wPlus,
    groups,
    z,
    pValue: Math.max(0, Math.min(1, pValue))
  };
}

export function unpairedOrdinalRankSum(evalIntervals: number[], compIntervals: number[]): UnpairedRankSumResult | null {
  const x = evalIntervals.filter(v => Number.isFinite(v));
  const y = compIntervals.filter(v => Number.isFinite(v));
  if (x.length === 0 || y.length === 0) return null;

  const combined = x.map(v => ({ value: v, group: 1 })).concat(y.map(v => ({ value: v, group: 2 })));
  combined.sort((a, b) => a.value - b.value);

  const ranks = new Array(combined.length);
  let i = 0;
  while (i < combined.length) {
    let j = i;
    while (j + 1 < combined.length && combined[j + 1].value === combined[i].value) j++;
    const avgRank = (i + 1 + (j + 1)) / 2;
    for (let k = i; k <= j; k++) ranks[k] = avgRank;
    i = j + 1;
  }

  let rankSum1 = 0;
  let rankSum2 = 0;
  for (let idx = 0; idx < combined.length; idx++) {
    if (combined[idx].group === 1) rankSum1 += ranks[idx];
    else rankSum2 += ranks[idx];
  }

  const n1 = x.length;
  const n2 = y.length;
  const u1 = rankSum1 - (n1 * (n1 + 1)) / 2;
  const u2 = rankSum2 - (n2 * (n2 + 1)) / 2;
  const u = Math.min(u1, u2);

  const n = n1 + n2;

  const values = combined.map(v => v.value);
  let tieAdj = 0;
  i = 0;
  while (i < values.length) {
    let j = i;
    while (j + 1 < values.length && values[j + 1] === values[i]) j++;
    const t = j - i + 1;
    if (t > 1) tieAdj += t * (t * t - 1);
    i = j + 1;
  }

  const meanU = (n1 * n2) / 2;
  let varU = (n1 * n2 * (n + 1)) / 12;
  if (tieAdj > 0) varU -= (n1 * n2 * tieAdj) / (12 * n * (n - 1));

  const cc = 0.5 * Math.sign(u1 - meanU);
  const z = (u1 - meanU - cc) / Math.sqrt(varU);
  const pValue = 2 * (1 - normalCDF(Math.abs(z)));

  return { method: 'unpaired', n1, n2, rankSum1, rankSum2, u, z, pValue: Math.max(0, Math.min(1, pValue)) };
}

function rankAverage(arr: number[]): number[] {
  const pairs = arr.map((v, i) => ({ value: v, index: i })).sort((a, b) => a.value - b.value);
  const ranks = new Array(arr.length);
  let i = 0;
  while (i < pairs.length) {
    let j = i;
    while (j + 1 < pairs.length && pairs[j + 1].value === pairs[i].value) j++;
    const avgRank = (i + 1 + (j + 1)) / 2;
    for (let k = i; k <= j; k++) ranks[pairs[k].index] = avgRank;
    i = j + 1;
  }
  return ranks;
}

export function calculateWeightedKappaFromContingency(cont: SemiQuantContingency, weight: SemiQuantKappaWeight): WeightedKappaResult {
  const k = cont.k;
  const table = cont.matrix;
  const nobs = cont.total;
  const freqs = table.map(row => row.map(v => v / nobs));

  const freqRow = cont.rowTotals.map(v => v / nobs);
  const freqCol = cont.colTotals.map(v => v / nobs);
  const probExp = freqRow.map((r, i) => freqCol.map((c) => r * c));

  const dist = buildDistanceWeights(k, weight);
  const denom = sum2d(mul2d(dist, probExp));
  const kappa = denom === 0 ? NaN : 1 - (sum2d(mul2d(dist, table)) / nobs) / denom;

  const w = dist.map(row => row.map(v => 1 - v));
  const wRow = Array.from({ length: k }, (_, i) => freqCol.reduce((acc, fc, j) => acc + fc * w[i][j], 0));
  const wCol = Array.from({ length: k }, (_, j) => freqRow.reduce((acc, fr, i) => acc + fr * w[i][j], 0));
  const agreeWexp = freqRow.reduce((acc, fr, i) => acc + freqCol.reduce((acc2, fc, j) => acc2 + fr * fc * w[i][j], 0), 0);

  const fac = 1 / ((1 - agreeWexp) * (1 - agreeWexp) * nobs);

  let termA = 0;
  for (let i = 0; i < k; i++) {
    for (let j = 0; j < k; j++) {
      const t = w[i][j] - (wCol[j] + wRow[i]) * (1 - kappa);
      termA += freqs[i][j] * t * t;
    }
  }
  const termC = (kappa - agreeWexp * (1 - kappa)) ** 2;
  const varK = (termA - termC) * fac;

  let term0 = 0;
  for (let i = 0; i < k; i++) {
    for (let j = 0; j < k; j++) {
      const t = w[i][j] - (wCol[j] + wRow[i]);
      term0 += probExp[i][j] * t * t;
    }
  }
  const varK0 = (term0 - agreeWexp * agreeWexp) * fac;

  const seK = Math.sqrt(Math.max(0, varK));
  const ciLower = kappa - 1.96 * seK;
  const ciUpper = kappa + 1.96 * seK;
  const se0K = Math.sqrt(Math.max(0, varK0));
  const z = kappa / se0K;
  const pValue = 2 * (1 - normalCDF(Math.abs(z)));

  return {
    weight,
    kappa,
    seK,
    ciLower,
    ciUpper,
    se0K,
    z,
    pValue: Math.max(0, Math.min(1, pValue)),
    interpretation: interpretKappa(kappa)
  };
}

function buildDistanceWeights(k: number, weight: SemiQuantKappaWeight): number[][] {
  const denom = k <= 1 ? 1 : (k - 1);
  return Array.from({ length: k }, (_, i) =>
    Array.from({ length: k }, (_, j) => {
      if (weight === 'simple') return i === j ? 0 : 1;
      const d = Math.abs(i - j) / denom;
      return weight === 'quadratic' ? d * d : d;
    })
  );
}

function sum2d(a: number[][]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) for (let j = 0; j < a[i].length; j++) s += a[i][j];
  return s;
}

function mul2d(a: number[][], b: number[][]): number[][] {
  return a.map((row, i) => row.map((v, j) => v * b[i][j]));
}

function interpretKappa(kappa: number): string {
  if (!Number.isFinite(kappa)) return '无法计算';
  if (kappa <= 0.2) return '较差';
  if (kappa <= 0.4) return '一般';
  if (kappa <= 0.6) return '中等';
  if (kappa <= 0.8) return '有一定的一致性';
  return '一致性较好';
}
