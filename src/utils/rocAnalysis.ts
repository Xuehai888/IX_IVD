import { normalCDF } from './statistics';

export interface RocPoint {
  cutoffLabel: string;
  cutoffValue: number;
  sensitivity: number;
  specificity: number;
  youden: number;
  tp: number;
  fp: number;
  tn: number;
  fn: number;
}

export interface RocSummary {
  positiveCount: number;
  negativeCount: number;
  bestCutoff: RocPoint | null;
  auc: number;
  aucSE: number;
  aucCILower: number;
  aucCIUpper: number;
  z: number;
  pValue: number;
}

export interface RocResult {
  points: RocPoint[];
  summary: RocSummary;
  rocCurve: { fpr: number[]; tpr: number[] };
}

export function calculateRoc(samples: Array<{ label: number; value: number }>, direction: '<=' | '>=' = '<='): RocResult | null {
  const rows = samples.filter(s => Number.isFinite(s.label) && Number.isFinite(s.value));
  if (rows.length === 0) return null;

  const positives = rows.filter(r => r.label === 1);
  const negatives = rows.filter(r => r.label === 0);
  const n1 = positives.length;
  const n0 = negatives.length;
  if (n1 === 0 || n0 === 0) return null;

  const values = Array.from(new Set(rows.map(r => r.value))).sort((a, b) => a - b);
  const min = values[0];
  const eps = 1e-9;
  const thresholds = [min - eps, ...values];

  const points: RocPoint[] = thresholds.map((t) => {
    let tp = 0;
    let fp = 0;
    let tn = 0;
    let fn = 0;
    for (const r of rows) {
      const predPos = direction === '<=' ? r.value <= t : r.value >= t;
      if (r.label === 1) {
        if (predPos) tp++;
        else fn++;
      } else {
        if (predPos) fp++;
        else tn++;
      }
    }
    const sensitivity = tp / (tp + fn);
    const specificity = tn / (tn + fp);
    const youden = sensitivity + specificity - 1;
    const cutoffLabel = t < min ? `<${min}` : `<=${t}`;
    return { cutoffLabel, cutoffValue: t, sensitivity, specificity, youden, tp, fp, tn, fn };
  });

  const bestCutoff = points
    .filter(p => p.cutoffValue >= min - eps)
    .reduce<RocPoint | null>((best, p) => {
      if (!best) return p;
      if (p.youden > best.youden + 1e-12) return p;
      if (Math.abs(p.youden - best.youden) <= 1e-12) {
        if (p.sensitivity > best.sensitivity + 1e-12) return p;
        if (Math.abs(p.sensitivity - best.sensitivity) <= 1e-12) {
          if (p.specificity > best.specificity + 1e-12) return p;
          if (Math.abs(p.specificity - best.specificity) <= 1e-12) {
            return p.cutoffValue < best.cutoffValue ? p : best;
          }
        }
      }
      return best;
    }, null);

  const rocCurve = buildRocCurve(points);
  const auc = trapezoidAuc(rocCurve.fpr, rocCurve.tpr);
  const aucSE = hanleyMcNeilSE(auc, n1, n0);
  const aucCILower = clamp01(auc - 1.96 * aucSE);
  const aucCIUpper = clamp01(auc + 1.96 * aucSE);
  const z = (auc - 0.5) / aucSE;
  const pValue = 2 * (1 - normalCDF(Math.abs(z)));

  return {
    points,
    summary: {
      positiveCount: n1,
      negativeCount: n0,
      bestCutoff,
      auc,
      aucSE,
      aucCILower,
      aucCIUpper,
      z,
      pValue: Math.max(0, Math.min(1, pValue))
    },
    rocCurve
  };
}

function buildRocCurve(points: RocPoint[]) {
  const pts = points
    .map(p => ({ fpr: 1 - p.specificity, tpr: p.sensitivity }))
    .sort((a, b) => a.fpr - b.fpr || a.tpr - b.tpr);

  const fpr: number[] = [];
  const tpr: number[] = [];
  for (const p of pts) {
    if (fpr.length === 0 || p.fpr !== fpr[fpr.length - 1] || p.tpr !== tpr[tpr.length - 1]) {
      fpr.push(p.fpr);
      tpr.push(p.tpr);
    }
  }
  if (fpr[0] !== 0 || tpr[0] !== 0) {
    fpr.unshift(0);
    tpr.unshift(0);
  }
  const last = fpr.length - 1;
  if (fpr[last] !== 1 || tpr[last] !== 1) {
    fpr.push(1);
    tpr.push(1);
  }
  return { fpr, tpr };
}

function trapezoidAuc(x: number[], y: number[]): number {
  let area = 0;
  for (let i = 1; i < x.length; i++) {
    area += (x[i] - x[i - 1]) * (y[i] + y[i - 1]) / 2;
  }
  return clamp01(area);
}

function hanleyMcNeilSE(auc: number, n1: number, n0: number): number {
  const q1 = auc / (2 - auc);
  const q2 = (2 * auc * auc) / (1 + auc);
  const num = auc * (1 - auc) + (n1 - 1) * (q1 - auc * auc) + (n0 - 1) * (q2 - auc * auc);
  return Math.sqrt(num / (n1 * n0));
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

