import { describe, expect, it } from 'vitest';
import { computeMetrics } from '../src/geometry.js';
import { goodStair } from './fixtures.js';

describe('computeMetrics', () => {
  it('derives stepping values', () => {
    const m = computeMetrics(goodStair());
    expect(m.riserHeight).toEqual({ min: 180, max: 180 });
    expect(m.stepLength).toEqual({ min: 640, max: 640 });
    expect(m.totalRisers).toBe(20);
    expect(m.totalRiseDeviation).toBe(0);
    expect(m.pitch.min).toBeCloseTo(32.735, 2);
    // 2 flights x 9 treads x 280 + landing 1300
    expect(m.runLength).toBe(2 * 9 * 280 + 1300);
    expect(m.landingLength).toEqual({ min: 1300, max: 1300 });
  });

  it('checks door landings only for doors opening toward the stair', () => {
    const d = goodStair();
    d.doorBottom = { opensTowardStair: true, leafWidth: 1000, landingDepth: 900 };
    expect(computeMetrics(d).doorLandingOk).toBe(false);
    d.doorBottom = { opensTowardStair: false, leafWidth: 1000, landingDepth: 900 };
    expect(computeMetrics(d).doorLandingOk).toBe(true);
    d.doorBottom = undefined;
    d.doorTop = undefined;
    expect(computeMetrics(d).doorLandingOk).toBeUndefined();
  });

  it('rejects inconsistent landing counts', () => {
    const d = goodStair();
    d.landings = [];
    expect(() => computeMetrics(d)).toThrow(/landings/);
  });
});
