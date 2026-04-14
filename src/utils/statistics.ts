export function calculateDescriptiveStats(data: number[]) {
  if (!data || data.length === 0) return null;

  const n = data.length;
  const sum = data.reduce((a, b) => a + b, 0);
  const mean = sum / n;

  const sorted = [...data].sort((a, b) => a - b);
  const median = n % 2 === 0
    ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2
    : sorted[Math.floor(n / 2)];

  const max = sorted[sorted.length - 1];
  const min = sorted[0];

  const m2 = data.reduce((acc, x) => acc + (x - mean) * (x - mean), 0) / n;
  const m3 = data.reduce((acc, x) => acc + Math.pow(x - mean, 3), 0) / n;
  const m4 = data.reduce((acc, x) => acc + Math.pow(x - mean, 4), 0) / n;

  const variance = n > 1 ? (data.reduce((acc, x) => acc + (x - mean) * (x - mean), 0) / (n - 1)) : 0;
  const stdDev = Math.sqrt(variance);

  const skewness = calculateSkewnessExcel(data, mean, stdDev);
  const kurtosis = calculateKurtosisExcel(data, mean, stdDev);

  return {
    n,
    mean,
    median,
    stdDev,
    min,
    max,
    variance,
    skewness,
    kurtosis,
    m2,
    m3,
    m4
  };
}

function calculateSkewnessExcel(data: number[], mean: number, sampleStdDev: number): number {
  const n = data.length;
  if (n < 3) return NaN;
  if (sampleStdDev === 0) return 0;
  const sum3 = data.reduce((acc, x) => acc + Math.pow((x - mean) / sampleStdDev, 3), 0);
  return (n / ((n - 1) * (n - 2))) * sum3;
}

function calculateKurtosisExcel(data: number[], mean: number, sampleStdDev: number): number {
  const n = data.length;
  if (n < 4) return NaN;
  if (sampleStdDev === 0) return 0;
  const sum4 = data.reduce((acc, x) => acc + Math.pow((x - mean) / sampleStdDev, 4), 0);
  const term1 = (n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3)) * sum4;
  const term2 = (3 * (n - 1) * (n - 1)) / ((n - 2) * (n - 3));
  return term1 - term2;
}

export function shapiroWilkTest(data: number[]) {
  if (!data || data.length < 3 || data.length > 5000) return null;

  const n = data.length;
  const x = [...data].sort((a, b) => a - b);
  const mean = data.reduce((a, b) => a + b, 0) / n;
  const ss = data.reduce((acc, v) => acc + (v - mean) * (v - mean), 0);
  if (ss === 0) {
    return { statistic: 1, pValue: 1 };
  }

  const m = new Array(n);
  for (let i = 0; i < n; i++) {
    const p = (i + 1 - 3 / 8) / (n + 0.25);
    m[i] = normalQuantile(p);
  }
  const m2 = m.reduce((acc, v) => acc + v * v, 0);
  const c = m.map(v => v / Math.sqrt(m2));

  const u = 1 / Math.sqrt(n);
  const p1 = [-2.706056, 4.434685, -2.071190, -0.147981, 0.221157];
  const p2 = [-3.582633, 5.682633, -1.752461, -0.293762, 0.042981];

  const a = new Array(n).fill(0);
  a[n - 1] = polyval(p1, u) + c[n - 1];
  a[0] = -a[n - 1];

  let start = 1;
  if (n >= 6) {
    a[n - 2] = polyval(p2, u) + c[n - 2];
    a[1] = -a[n - 2];
    start = 2;
  }

  let phiDen = 1 - 2 * a[n - 1] * a[n - 1];
  let phiNum = m2 - 2 * m[n - 1] * m[n - 1];
  if (n >= 6) {
    phiDen -= 2 * a[n - 2] * a[n - 2];
    phiNum -= 2 * m[n - 2] * m[n - 2];
  }
  const phi = phiNum / phiDen;

  for (let i = start; i < n - start; i++) {
    a[i] = m[i] / Math.sqrt(phi);
  }

  let wNum = 0;
  for (let i = 0; i < n; i++) {
    wNum += a[i] * x[i];
  }
  const W = (wNum * wNum) / ss;

  const pValue = shapiroWilkPValue(W, n);
  return {
    statistic: Math.max(0, Math.min(1, W)),
    pValue: Math.max(0, Math.min(1, pValue))
  };
}

function shapiroWilkPValue(W: number, n: number): number {
  const w = Math.max(0, Math.min(1, W));
  if (w >= 1) return 1;
  if (w <= 0) return 0;

  if (n >= 12) {
    const x = Math.log(n);
    const mu = 0.0038915 * x * x * x - 0.083751 * x * x - 0.31082 * x - 1.5861;
    const sigma = Math.exp(0.0030302 * x * x - 0.082676 * x - 0.4803);
    const y = Math.log(1 - w);
    const z = (y - mu) / sigma;
    return 1 - normalCDF(z);
  }

  const gamma = 0.459 * n - 2.273;
  const y = -Math.log(gamma - Math.log(1 - w));
  const mu = 0.5440 - 0.39978 * n + 0.025054 * n * n - 0.0006714 * n * n * n;
  const sigma = Math.exp(1.3822 - 0.77857 * n + 0.062767 * n * n - 0.0020322 * n * n * n);
  const z = (y - mu) / sigma;
  return 1 - normalCDF(z);
}

export function dAgostinoTest(data: number[]) {
  if (!data || data.length < 8) return null;

  const n = data.length;
  const mean = data.reduce((a, b) => a + b, 0) / n;
  const m2 = data.reduce((acc, x) => acc + (x - mean) * (x - mean), 0) / n;
  const m3 = data.reduce((acc, x) => acc + Math.pow(x - mean, 3), 0) / n;
  const m4 = data.reduce((acc, x) => acc + Math.pow(x - mean, 4), 0) / n;

  if (m2 === 0) {
    return {
      statistic: 0,
      pValue: 1,
      zSkewness: 0,
      pSkewness: 1,
      zKurtosis: 0,
      pKurtosis: 1,
      skewness: 0,
      kurtosis: 0
    };
  }

  const g1 = m3 / Math.pow(m2, 1.5);
  const g2 = m4 / (m2 * m2) - 3;

  const skew = skewTestZ(g1, n);
  const kurt = kurtosisTestZ(g2, n);

  const K2 = skew.z * skew.z + kurt.z * kurt.z;
  const pK2 = 1 - chi2CDF(K2, 2);

  return {
    statistic: K2,
    pValue: Math.max(0, Math.min(1, pK2)),
    zSkewness: skew.z,
    pSkewness: skew.pValue,
    zKurtosis: kurt.z,
    pKurtosis: kurt.pValue,
    skewness: g1,
    kurtosis: g2
  };
}

function skewTestZ(g1: number, n: number): { z: number; pValue: number } {
  const y = g1 * Math.sqrt(((n + 1) * (n + 3)) / (6 * (n - 2)));
  const beta2 = (3 * (n * n + 27 * n - 70) * (n + 1) * (n + 3)) / ((n - 2) * (n + 5) * (n + 7) * (n + 9));
  const w2 = -1 + Math.sqrt(2 * (beta2 - 1));
  const delta = 1 / Math.sqrt(0.5 * Math.log(w2));
  const alpha = Math.sqrt(2 / (w2 - 1));
  const z = delta * asinh(y / alpha);
  const pValue = 2 * (1 - normalCDF(Math.abs(z)));
  return { z, pValue: Math.max(0, Math.min(1, pValue)) };
}

function kurtosisTestZ(excessKurtosis: number, n: number): { z: number; pValue: number } {
  const b2 = excessKurtosis + 3;
  const expected = (3 * (n - 1)) / (n + 1);
  const variance = (24 * n * (n - 2) * (n - 3)) / ((n + 1) * (n + 1) * (n + 3) * (n + 5));
  const x = (b2 - expected) / Math.sqrt(variance);

  const sqrtbeta1 = (6 * (n * n - 5 * n + 2)) / ((n + 7) * (n + 9)) *
    Math.sqrt((6 * (n + 3) * (n + 5)) / (n * (n - 2) * (n - 3)));

  const a = 6 + (8 / sqrtbeta1) * (2 / sqrtbeta1 + Math.sqrt(1 + 4 / (sqrtbeta1 * sqrtbeta1)));
  const term1 = 1 - 2 / (9 * a);
  const term2 = 1 - 2 / a;
  const denom = 1 + x * Math.sqrt(2 / (a - 4));
  const z = (term1 - Math.pow(term2 / denom, 1 / 3)) / Math.sqrt(2 / (9 * a));
  const pValue = 2 * (1 - normalCDF(Math.abs(z)));
  return { z, pValue: Math.max(0, Math.min(1, pValue)) };
}

export function calculateCorrelations(x: number[], y: number[]) {
  if (!x || !y || x.length !== y.length || x.length < 3) return null;

  const n = x.length;
  const meanX = x.reduce((a, b) => a + b, 0) / n;
  const meanY = y.reduce((a, b) => a + b, 0) / n;

  // Pearson相关系数
  const numerator = x.reduce((acc, xi, i) => acc + (xi - meanX) * (y[i] - meanY), 0);
  const denomX = Math.sqrt(x.reduce((acc, xi) => acc + Math.pow(xi - meanX, 2), 0));
  const denomY = Math.sqrt(y.reduce((acc, yi) => acc + Math.pow(yi - meanY, 2), 0));
  const pearson = numerator / (denomX * denomY);

  const xRanks = rankAverage(x);
  const yRanks = rankAverage(y);
  const spearman = pearsonCorrelation(xRanks, yRanks);

  const tStatPearson = pearson * Math.sqrt((n - 2) / (1 - pearson * pearson));
  const tStatSpearman = spearman * Math.sqrt((n - 2) / (1 - spearman * spearman));

  const pearsonP = 2 * (1 - tCDF(Math.abs(tStatPearson), n - 2));
  const spearmanP = 2 * (1 - tCDF(Math.abs(tStatSpearman), n - 2));

  return {
    pearson,
    spearman,
    pearsonP,
    spearmanP,
    n
  };
}

function pearsonCorrelation(x: number[], y: number[]): number {
  const n = x.length;
  const mx = x.reduce((a, b) => a + b, 0) / n;
  const my = y.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const vx = x[i] - mx;
    const vy = y[i] - my;
    num += vx * vy;
    dx += vx * vx;
    dy += vy * vy;
  }
  return num / Math.sqrt(dx * dy);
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

export function linearRegression(x: number[], y: number[]) {
  if (!x || !y || x.length !== y.length || x.length < 3) return null;

  const n = x.length;
  const meanX = x.reduce((a, b) => a + b, 0) / n;
  const meanY = y.reduce((a, b) => a + b, 0) / n;

  // 计算斜率和截距
  const numerator = x.reduce((acc, xi, i) => acc + (xi - meanX) * (y[i] - meanY), 0);
  const denominator = x.reduce((acc, xi) => acc + Math.pow(xi - meanX, 2), 0);
  
  const slope = numerator / denominator;
  const intercept = meanY - slope * meanX;

  // 计算R²
  const yPred = x.map(xi => slope * xi + intercept);
  const ssRes = y.reduce((acc, yi, i) => acc + Math.pow(yi - yPred[i], 2), 0);
  const ssTot = y.reduce((acc, yi) => acc + Math.pow(yi - meanY, 2), 0);
  const rSquared = 1 - ssRes / ssTot;

  // 计算标准误差
  const standardError = Math.sqrt(ssRes / (n - 2));

  const df = n - 2;
  const sxx = denominator;
  const seSlope = standardError / Math.sqrt(sxx);
  const seIntercept = standardError * Math.sqrt(1 / n + (meanX * meanX) / sxx);

  const tSlope = slope / seSlope;
  const tIntercept = intercept / seIntercept;
  const pSlope = 2 * (1 - tCDF(Math.abs(tSlope), df));
  const pIntercept = 2 * (1 - tCDF(Math.abs(tIntercept), df));

  const tCrit = tQuantile(0.975, df);
  const slopeCI = { lower: slope - tCrit * seSlope, upper: slope + tCrit * seSlope };
  const interceptCI = { lower: intercept - tCrit * seIntercept, upper: intercept + tCrit * seIntercept };

  return {
    slope,
    intercept,
    rSquared,
    standardError,
    df,
    seSlope,
    seIntercept,
    tSlope,
    tIntercept,
    pSlope: Math.max(0, Math.min(1, pSlope)),
    pIntercept: Math.max(0, Math.min(1, pIntercept)),
    slopeCI,
    interceptCI
  };
}

export function normalCDF(z: number): number {
  // 标准正态分布的累积分布函数
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const x = z / Math.SQRT2;
  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x);

  const t = 1.0 / (1.0 + p * absX);
  const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-absX * absX);

  return 0.5 * (1.0 + sign * y);
}

export function chi2CDF(x: number, k: number): number {
  // 卡方分布的累积分布函数
  if (x < 0) return 0;
  if (x === 0) return 0;

  // 使用伽玛函数的近似
  const gamma = (x / 2 - 1) * Math.log(x / 2) - x / 2 - 0.5 * Math.log(2 * Math.PI);
  const lnGamma = logGamma(k / 2);
  const logP = Math.log(x / 2) * (k / 2 - 1) - x / 2 - logGamma(k / 2);

  // 使用正则化不完全伽玛函数
  return incompleteGamma(k / 2, x / 2);
}

function logGamma(z: number): number {
  // Stirling近似的对数伽玛函数
  const g = 7;
  const c = [
    0.99999999999980993,
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7
  ];

  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }

  z -= 1;
  let x = c[0];
  for (let i = 1; i < g + 2; i++) {
    x += c[i] / (z + i);
  }

  const t = z + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

function incompleteGamma(a: number, x: number): number {
  // 正则化不完全伽玛函数
  if (x < 0 || a <= 0) return 0;
  if (x < a + 1) {
    // 使用级数展开
    let ap = a;
    let delta = 1 / a;
    let sum = delta;
    for (let i = 0; i < 100; i++) {
      ap += 1;
      delta *= x / ap;
      sum += delta;
      if (Math.abs(delta) < Math.abs(sum) * 3e-7) break;
    }
    return (sum * Math.exp(-x + a * Math.log(x) - logGamma(a)));
  } else {
    // 使用连分式展开
    let am = 1;
    let bm = 1;
    let az = 1;
    let qab = a + 1;
    let qap = a + 2;
    let qam = a - 1;
    let bz = (a * x + am + 1) / qap;
    let aold = 0;

    for (let i = 0; i < 100; i++) {
      am += 1;
      qam += 1;
      qab += 1;
      qap += 2;

      const del = am * bz / qap;
      az *= del;
      bz = 1 + qam * bz / qap;

      const aNew = az * bm / bz;
      if (Math.abs(aNew - aold) < Math.abs(aNew) * 3e-7) {
        return 1 - (aNew * Math.exp(-x + a * Math.log(x) - logGamma(a)));
      }
      aold = aNew;
    }
    return 1 - (az * bm * Math.exp(-x + a * Math.log(x) - logGamma(a)));
  }
}

export function tCDF(t: number, df: number): number {
  if (df <= 0) return NaN;
  if (t === 0) return 0.5;
  const x = df / (df + t * t);
  const a = df / 2;
  const b = 0.5;
  const ib = regularizedIncompleteBeta(x, a, b);
  if (t > 0) {
    return 1 - 0.5 * ib;
  }
  return 0.5 * ib;
}

function tQuantile(p: number, df: number): number {
  const pp = Math.max(0, Math.min(1, p));
  if (pp === 0) return -Infinity;
  if (pp === 1) return Infinity;
  if (pp === 0.5) return 0;

  const target = pp;
  let lo = -100;
  let hi = 100;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const cdf = tCDF(mid, df);
    if (cdf < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export function regularizedIncompleteBeta(x: number, a: number, b: number): number {
  const xx = Math.max(0, Math.min(1, x));
  if (xx === 0) return 0;
  if (xx === 1) return 1;

  const bt = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(xx) + b * Math.log(1 - xx)
  );

  if (xx < (a + 1) / (a + b + 2)) {
    return (bt * betacf(xx, a, b)) / a;
  }
  return 1 - (bt * betacf(1 - xx, b, a)) / b;
}

function betacf(x: number, a: number, b: number): number {
  const maxIter = 200;
  const eps = 3e-14;
  const fpmin = 1e-30;

  let qab = a + b;
  let qap = a + 1;
  let qam = a - 1;

  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < fpmin) d = fpmin;
  d = 1 / d;
  let h = d;

  for (let m = 1; m <= maxIter; m++) {
    const m2 = 2 * m;

    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpmin) d = fpmin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpmin) c = fpmin;
    d = 1 / d;
    h *= d * c;

    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpmin) d = fpmin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpmin) c = fpmin;
    d = 1 / d;
    const del = d * c;
    h *= del;

    if (Math.abs(del - 1) < eps) break;
  }

  return h;
}

export function betaInv(p: number, a: number, b: number): number {
  const pp = Math.max(0, Math.min(1, p));
  if (pp === 0) return 0;
  if (pp === 1) return 1;

  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const v = regularizedIncompleteBeta(mid, a, b);
    if (v < pp) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function polyval(coeffs: number[], x: number): number {
  let y = 0;
  for (let i = 0; i < coeffs.length; i++) {
    y = y * x + coeffs[i];
  }
  return y;
}

function asinh(x: number): number {
  return Math.log(x + Math.sqrt(x * x + 1));
}

function normalQuantile(p: number): number {
  const pp = Math.max(0, Math.min(1, p));
  if (pp === 0) return -Infinity;
  if (pp === 1) return Infinity;
  if (pp < 0.5) {
    const t = Math.sqrt(-2 * Math.log(pp));
    return -t + (2.515517 + 0.802853 * t + 0.010328 * t * t) /
      (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t * t * t);
  }
  return -normalQuantile(1 - pp);
}

export function calculateBlandAltman(x: number[], y: number[]) {
  if (!x || !y || x.length !== y.length || x.length < 3) return null;

  const differences = x.map((xi, i) => xi - y[i]);
  const means = x.map((xi, i) => (xi + y[i]) / 2);
  
  const meanDiff = differences.reduce((a, b) => a + b, 0) / differences.length;
  const sdDiff = Math.sqrt(
    differences.reduce((acc, diff) => acc + Math.pow(diff - meanDiff, 2), 0) / 
    (differences.length - 1)
  );

  const limits = {
    upper: meanDiff + 1.96 * sdDiff,
    lower: meanDiff - 1.96 * sdDiff
  };

  return {
    differences,
    means,
    meanDiff,
    sdDiff,
    limits
  };
}

export function pairedTTest(differences: number[]) {
  const d = differences.filter(v => Number.isFinite(v));
  const n = d.length;
  if (n < 2) return null;
  const mean = d.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(d.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / (n - 1));
  if (sd === 0) {
    return { t: 0, df: n - 1, pValue: 1, mean, sd, n };
  }
  const t = mean / (sd / Math.sqrt(n));
  const df = n - 1;
  const pValue = 2 * (1 - tCDF(Math.abs(t), df));
  return { t, df, pValue: Math.max(0, Math.min(1, pValue)), mean, sd, n };
}

export function wilcoxonSignedRankTest(differences: number[]) {
  const nonZero = differences.filter(v => Number.isFinite(v) && v !== 0);
  const n = nonZero.length;
  if (n < 1) return null;

  const abs = nonZero.map(v => Math.abs(v));
  const ranks = rankAverage(abs);
  let wPlus = 0;
  for (let i = 0; i < n; i++) {
    if (nonZero[i] > 0) wPlus += ranks[i];
  }
  const wMinus = (n * (n + 1)) / 2 - wPlus;
  const T = Math.min(wPlus, wMinus);

  const meanT = (n * (n + 1)) / 4;

  const sortedAbs = abs.slice().sort((a, b) => a - b);
  let tieAdj = 0;
  let i = 0;
  while (i < sortedAbs.length) {
    let j = i;
    while (j + 1 < sortedAbs.length && sortedAbs[j + 1] === sortedAbs[i]) j++;
    const t = j - i + 1;
    if (t > 1) {
      tieAdj += t * (t + 1) * (2 * t + 1);
    }
    i = j + 1;
  }

  let varT = (n * (n + 1) * (2 * n + 1)) / 24;
  if (tieAdj > 0) {
    varT -= tieAdj / 48;
  }

  const z = (wPlus - meanT - 0.5 * Math.sign(wPlus - meanT)) / Math.sqrt(varT);
  const pValue = 2 * (1 - normalCDF(Math.abs(z)));

  return {
    n,
    wPlus,
    wMinus,
    T,
    z,
    pValue: Math.max(0, Math.min(1, pValue))
  };
}
