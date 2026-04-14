import { describe, expect, it } from 'vitest';
import { sampleSizePairedMeanComparison, sampleSizeQualitativeMethod1, sampleSizeQualitativeMethod2 } from './sampleSize';

describe('sampleSize', () => {
  it('matches screenshot examples', () => {
    expect(sampleSizeQualitativeMethod1(0.05, 0.95, 0.05)).toBe(73);
    expect(sampleSizeQualitativeMethod2(0.05, 0.2, 0.95, 0.05)).toBe(150);
    expect(sampleSizePairedMeanComparison(0.05, 0.2, 2.5, 1)).toBe(51);
  });
});

