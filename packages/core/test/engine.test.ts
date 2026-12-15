import { describe, expect, it } from 'vitest';
import { computeEnvelope, deriveContext, evaluate } from '../src/index.js';
import { DEFAULT_CATALOG_PATH, loadCatalog } from '../src/node.js';
import { goodStair, officeCtx, officeInput } from './fixtures.js';

const catalog = loadCatalog(DEFAULT_CATALOG_PATH);
const result = (ev: ReturnType<typeof evaluate>, id: string) => ev.results.find((r) => r.ruleId === id);

describe('evaluate', () => {
  it('a fully specified good office stair is compliant and complete', () => {
    const ev = evaluate(catalog, officeCtx(), goodStair());
    const fails = ev.results.filter((r) => r.status === 'fail' && r.severity === 'error');
    expect(fails).toEqual([]);
    expect(ev.compliant).toBe(true);
    expect(ev.complete).toBe(true);
    expect(ev.hasUnverifiedRules).toBe(true); // nothing approved yet
  });

  it('ASR going limit (32 cm) is stricter than DIN 18065 (37 cm)', () => {
    const d = goodStair();
    for (const f of d.flights) { f.going = 340; f.riserHeight = 150; f.risers = 12; }
    d.floorToFloor = 3600;
    const ev = evaluate(catalog, officeCtx(), d);
    expect(result(ev, 'din18065.going.required')?.status).toBe('pass');
    expect(result(ev, 'asr.a18.going')?.status).toBe('fail');
    expect(ev.compliant).toBe(false);
  });

  it('missing input is reported, not passed', () => {
    const d = goodStair();
    delete d.headroomMin;
    const ev = evaluate(catalog, officeCtx(), d);
    expect(result(ev, 'din18065.headroom')?.status).toBe('missing-input');
    expect(ev.complete).toBe(false);
  });

  it('GK 3 fire rule: timber stair must be fire-retardant', () => {
    const ctx = deriveContext({ ...officeInput, heightM: 6.5 });
    expect(ctx.buildingClass).toBe(3);
    const d = goodStair();
    d.loadBearing = { nonCombustible: false, fireRetardant: false };
    expect(result(evaluate(catalog, ctx, d), 'lbo.28.3.fire.gk3')?.status).toBe('fail');
    d.loadBearing = { nonCombustible: true, fireRetardant: false };
    const ev = evaluate(catalog, ctx, d);
    expect(result(ev, 'lbo.28.3.fire.gk3')).toBeUndefined();
    expect(ev.notApplicable).toContain('lbo.28.3.fire.gk3');
  });

  it('door opening toward the stair needs a landing as deep as the door is wide', () => {
    const d = goodStair();
    d.doorBottom = { opensTowardStair: true, leafWidth: 1010, landingDepth: 1000 };
    expect(result(evaluate(catalog, officeCtx(), d), 'lbo.28.6.door-landing')?.status).toBe('fail');
  });

  it('occupancy drives the ASR A2.3 width band', () => {
    const d = goodStair();
    d.occupantsServed = 250; // needs 1.80 m
    const ev = evaluate(catalog, officeCtx(), d);
    expect(result(ev, 'asr.a23.width.upto300')?.status).toBe('fail');
    expect(ev.notApplicable).toContain('asr.a23.width.upto200');
  });

  it('escape-route widths (ASR A2.3) apply only to the required stair', () => {
    const d = goodStair();
    d.role = 'additional';
    d.occupantsServed = 250;
    const ev = evaluate(catalog, officeCtx(), d);
    expect(ev.notApplicable).toContain('asr.a23.width.upto300');
  });

  it('rules not yet valid at the reference date are excluded and listed', () => {
    const ctx = deriveContext({ ...officeInput, referenceDate: '2025-01-01' });
    const ev = evaluate(catalog, ctx, goodStair());
    expect(ev.notValidAtDate).toContain('lbo.28.4.width');
  });
});

describe('computeEnvelope', () => {
  it('names the governing rule per bound', () => {
    const env = computeEnvelope(catalog, officeCtx(), 'required');
    // tie DIN 18065 / ASR A1.8 at 190 mm: ASR governs because its limit includes tolerances
    expect(env.riserHeight?.max).toEqual({ value: 190, ruleId: 'asr.a18.riser' });
    expect(env.going?.max).toEqual({ value: 320, ruleId: 'asr.a18.going' });
    expect(env.going?.min?.value).toBe(260);
    expect(env.clearWidth?.min).toEqual({ value: 1000, ruleId: 'lbo.28.4.width' });
  });

  it('known stair facts (occupancy) tighten the width envelope', () => {
    const env = computeEnvelope(catalog, officeCtx(), 'required', { occupantsServed: 200 });
    expect(env.clearWidth?.min).toEqual({ value: 1200, ruleId: 'asr.a23.width.upto200' });
  });

  it('non-workplace context falls back to DIN 18065 going limit', () => {
    const ctx = deriveContext({ ...officeInput, isWorkplace: false });
    const env = computeEnvelope(catalog, ctx, 'required');
    expect(env.going?.max).toEqual({ value: 370, ruleId: 'din18065.going.required' });
  });
});

describe('precast concrete checklist', () => {
  it('adds LPH 5 checklist items only for precast stairs', () => {
    const d = { ...goodStair(), construction: 'precast-concrete' as const };
    const ev = evaluate(catalog, officeCtx(), d);
    expect(result(ev, 'lph5.precast.finish-heights')?.status).toBe('manual');
    expect(result(ev, 'lph5.precast.impact-sound')?.status).toBe('manual');
    const steel = evaluate(catalog, officeCtx(), { ...goodStair(), construction: 'steel' as const });
    expect(steel.notApplicable).toContain('lph5.precast.finish-heights');
  });
});
