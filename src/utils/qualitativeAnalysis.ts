import { betaInv, chi2CDF, normalCDF } from './statistics';

export interface ContingencyTable {
  truePositive: number;
  falsePositive: number;
  falseNegative: number;
  trueNegative: number;
}

export type ProportionCIMethod = 'binomial' | 'wilson' | 'wald' | 'modifiedWald';
export type McNemarMethod = 'auto' | 'exact' | 'chiSquareCC' | 'chiSquare';

export interface ProportionResult {
  numerator: number;
  denominator: number;
  proportion: number;
  percent: number;
  ciLower: number;
  ciUpper: number;
}

export interface DiagnosticMetrics {
  sensitivity: ProportionResult;
  specificity: ProportionResult;
  ppv: ProportionResult;
  npv: ProportionResult;
  accuracy: ProportionResult;
  ciMethod: ProportionCIMethod;
}

export interface McNemarResult {
  method: Exclude<McNemarMethod, 'auto'>;
  b: number;
  c: number;
  chiSquare?: number;
  pValue: number;
}

export interface KappaResult {
  kappa: number;
  interpretation: string;
  po: number;
  pe: number;
  seK: number;
  ciLower: number;
  ciUpper: number;
  se0K: number;
  z: number;
  pValue: number;
}

export function calculateContingencyTable(evalResults: string[], compResults: string[]): ContingencyTable {
  let tp = 0;
  let tn = 0;
  let fp = 0;
  let fn = 0;

  const n = Math.min(evalResults.length, compResults.length);
  for (let i = 0; i < n; i++) {
    const e = evalResults[i];
    const c = compResults[i];
    if (e === '+' && c === '+') tp++;
    else if (e === '+' && c === '-') fp++;
    else if (e === '-' && c === '+') fn++;
    else if (e === '-' && c === '-') tn++;
  }

  return { truePositive: tp, falsePositive: fp, falseNegative: fn, trueNegative: tn };
}

export function calculateDiagnosticMetrics(table: ContingencyTable, ciMethod: ProportionCIMethod = 'binomial'): DiagnosticMetrics {
  const sensitivity = buildProportion(table.truePositive, table.truePositive + table.falseNegative, ciMethod);
  const specificity = buildProportion(table.trueNegative, table.trueNegative + table.falsePositive, ciMethod);
  const ppv = buildProportion(table.truePositive, table.truePositive + table.falsePositive, ciMethod);
  const npv = buildProportion(table.trueNegative, table.trueNegative + table.falseNegative, ciMethod);
  const accuracy = buildProportion(table.truePositive + table.trueNegative, table.truePositive + table.trueNegative + table.falsePositive + table.falseNegative, ciMethod);

  return { sensitivity, specificity, ppv, npv, accuracy, ciMethod };
}

function buildProportion(numerator: number, denominator: number, method: ProportionCIMethod): ProportionResult {
  const p = denominator > 0 ? numerator / denominator : NaN;
  const ci = proportionCI(numerator, denominator, method);
  return {
    numerator,
    denominator,
    proportion: p,
    percent: p * 100,
    ciLower: ci.lower,
    ciUpper: ci.upper
  };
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

export function calculateMcNemar(table: ContingencyTable, method: McNemarMethod = 'auto'): McNemarResult {
  const b = table.falsePositive;
  const c = table.falseNegative;
  const n = b + c;

  let resolved: Exclude<McNemarMethod, 'auto'> = 'chiSquareCC';
  if (method === 'auto') {
    if (n <= 25) resolved = 'exact';
    else if (n < 40) resolved = 'chiSquareCC';
    else resolved = 'chiSquare';
  } else {
    resolved = method;
  }

  if (n === 0) {
    return { method: resolved, b, c, chiSquare: 0, pValue: 1 };
  }

  if (resolved === 'exact') {
    const pValue = mcNemarExactPValue(b, c);
    return { method: resolved, b, c, pValue };
  }

  const diff = Math.abs(b - c);
  const chiSquare = resolved === 'chiSquareCC'
    ? Math.pow(Math.max(0, diff - 1), 2) / n
    : (diff * diff) / n;

  const pValue = 1 - chi2CDF(chiSquare, 1);
  return { method: resolved, b, c, chiSquare, pValue: Math.max(0, Math.min(1, pValue)) };
}

function mcNemarExactPValue(b: number, c: number): number {
  const n = b + c;
  if (n === 0) return 1;
  const k = Math.min(b, c);
  const p = 0.5;
  const cdf = binomCdf(k, n, p);
  return Math.min(1, 2 * cdf);
}

function binomCdf(k: number, n: number, p: number): number {
  let sum = 0;
  for (let i = 0; i <= k; i++) {
    sum += binomPmf(i, n, p);
  }
  return Math.max(0, Math.min(1, sum));
}

function binomPmf(k: number, n: number, p: number): number {
  const logCoef = logChoose(n, k);
  return Math.exp(logCoef + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

function logChoose(n: number, k: number): number {
  return logFactorial(n) - logFactorial(k) - logFactorial(n - k);
}

function logFactorial(n: number): number {
  let s = 0;
  for (let i = 2; i <= n; i++) s += Math.log(i);
  return s;
}

export function calculateKappa(table: ContingencyTable): KappaResult {
  const n = table.truePositive + table.falsePositive + table.falseNegative + table.trueNegative;
  if (n === 0) {
    return {
      kappa: NaN,
      interpretation: '无法计算',
      po: NaN,
      pe: NaN,
      seK: NaN,
      ciLower: NaN,
      ciUpper: NaN,
      se0K: NaN,
      z: NaN,
      pValue: NaN
    };
  }

  const table2x2 = [
    [table.truePositive, table.falsePositive],
    [table.falseNegative, table.trueNegative]
  ];

  const probs = table2x2.map(row => row.map(v => v / n));
  const freqRow = [
    (table.truePositive + table.falsePositive) / n,
    (table.falseNegative + table.trueNegative) / n
  ];
  const freqCol = [
    (table.truePositive + table.falseNegative) / n,
    (table.falsePositive + table.trueNegative) / n
  ];
  const probExp = freqRow.map((r) => freqCol.map((c) => r * c));
  const agreeExp = probExp[0][0] + probExp[1][1];
  const agreeObs = (table.truePositive + table.trueNegative) / n;

  const po = agreeObs;
  const pe = agreeExp;
  const kappa = (agreeObs - agreeExp) / (1 - agreeExp);

  const probsDiag = [probs[0][0], probs[1][1]];
  const termA = probsDiag
    .map((pd, i) => pd * Math.pow(1 - (freqRow[i] + freqCol[i]) * (1 - kappa), 2))
    .reduce((a, b) => a + b, 0);

  let termB = 0;
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      if (i === j) continue;
      termB += probs[i][j] * Math.pow(freqCol[i] + freqRow[j], 2);
    }
  }
  termB *= Math.pow(1 - kappa, 2);

  const termC = Math.pow(kappa - agreeExp * (1 - kappa), 2);
  const varKappa = (termA + termB - termC) / Math.pow(1 - agreeExp, 2) / n;

  const termC0 = freqCol[0] * freqRow[0] * (freqCol[0] + freqRow[0]) + freqCol[1] * freqRow[1] * (freqCol[1] + freqRow[1]);
  const varKappa0 = (agreeExp + agreeExp * agreeExp - termC0) / (Math.pow(1 - agreeExp, 2) * n);

  const seK = Math.sqrt(Math.max(0, varKappa));
  const ciLower = kappa - 1.96 * seK;
  const ciUpper = kappa + 1.96 * seK;

  const se0K = Math.sqrt(Math.max(0, varKappa0));
  const z = kappa / se0K;
  const pValue = 2 * (1 - normalCDF(Math.abs(z)));

  return {
    kappa,
    interpretation: interpretKappa(kappa),
    po,
    pe,
    seK,
    ciLower,
    ciUpper,
    se0K,
    z,
    pValue: Math.max(0, Math.min(1, pValue))
  };
}

function interpretKappa(kappa: number): string {
  if (!Number.isFinite(kappa)) return '无法计算';
  if (kappa <= 0.2) return '较差';
  if (kappa <= 0.4) return '一般';
  if (kappa <= 0.6) return '中等';
  if (kappa <= 0.8) return '良好';
  return '较好';
}
