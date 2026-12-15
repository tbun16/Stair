import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { solve } from '../src/index.js';
import { DEFAULT_CATALOG_PATH, loadCatalog } from '../src/node.js';
import { officeCtx } from './fixtures.js';

const catalog = loadCatalog(DEFAULT_CATALOG_PATH);

describe('solve', () => {
  it('finds options for a typical 3.60 m office storey and ranks a comfortable one first', () => {
    const res = solve(catalog, officeCtx(), { floorToFloor: 3600, flights: 2, clearWidth: 1200, role: 'required' });
    expect(res.options.length).toBeGreaterThan(0);
    const best = res.options[0]!;
    expect(best.metrics.stepLength.max).toBeGreaterThanOrEqual(620);
    expect(best.metrics.stepLength.max).toBeLessThanOrEqual(640);
    // ASR limits include tolerances -> 5 mm design margin
    expect(res.margin).toEqual({ riserHeight: 5, going: 5 });
    for (const o of res.options) {
      expect(o.metrics.riserHeight.max).toBeLessThanOrEqual(185 + 1e-9);
      expect(o.metrics.going.max).toBeLessThanOrEqual(315);
    }
  });

  it('respects the available run length', () => {
    const res = solve(catalog, officeCtx(), { floorToFloor: 3600, flights: 2, clearWidth: 1200, role: 'required', availableRunLength: 6200 });
    for (const o of res.options) expect(o.metrics.runLength).toBeLessThanOrEqual(6200);
  });

  it('property: every option sums to the storey height and passes all stepping rules', () => {
    fc.assert(
      fc.property(fc.integer({ min: 2600, max: 5200 }), fc.integer({ min: 1, max: 3 }), (h, flights) => {
        const res = solve(catalog, officeCtx(), { floorToFloor: h, flights, clearWidth: 1200, role: 'required' });
        for (const o of res.options) {
          expect(o.metrics.totalRiseDeviation).toBeLessThan(1e-6);
          const stepping = ['din18065.riser.required', 'din18065.going.required', 'din18065.step-length', 'asr.a18.riser', 'asr.a18.going', 'asr.a18.pitch'];
          for (const id of stepping) {
            const r = o.evaluation.results.find((x) => x.ruleId === id);
            expect(r?.status, `${id} for h=${h}`).toBe('pass');
          }
        }
      }),
      { numRuns: 60 },
    );
  });
});
