import { describe, expect, it } from 'vitest';
import { evalCondition } from '../src/conditions.js';

describe('evalCondition', () => {
  const facts = { a: 5, b: true, r: { min: 100, max: 200 }, role: 'required' };

  it('compares scalars', () => {
    expect(evalCondition({ fact: 'a', op: 'gt', value: 4 }, facts).value).toBe(true);
    expect(evalCondition({ fact: 'a', op: 'lte', value: 4 }, facts).value).toBe(false);
    expect(evalCondition({ fact: 'role', op: 'in', value: ['required', 'x'] }, facts).value).toBe(true);
  });

  it('treats ranges conservatively', () => {
    expect(evalCondition({ fact: 'r', op: 'gt', value: 150 }, facts).value).toBe(true); // max 200 > 150
    expect(evalCondition({ fact: 'r', op: 'lt', value: 150 }, facts).value).toBe(true); // min 100 < 150
    expect(evalCondition({ fact: 'r', op: 'eq', value: 100 }, facts).value).toBe(false);
  });

  it('returns unknown with the missing fact name', () => {
    expect(evalCondition({ fact: 'x', op: 'eq', value: 1 }, facts)).toEqual({ value: 'unknown', missing: ['x'] });
  });

  it('all/any short-circuit on decided values even if others are unknown', () => {
    expect(evalCondition({ all: [{ fact: 'a', op: 'eq', value: 0 }, { fact: 'x', op: 'eq', value: 1 }] }, facts).value).toBe(false);
    expect(evalCondition({ any: [{ fact: 'b', op: 'eq', value: true }, { fact: 'x', op: 'eq', value: 1 }] }, facts).value).toBe(true);
    expect(evalCondition({ all: [{ fact: 'b', op: 'eq', value: true }, { fact: 'x', op: 'eq', value: 1 }] }, facts).value).toBe('unknown');
    expect(evalCondition({ not: { fact: 'x', op: 'eq', value: 1 } }, facts).value).toBe('unknown');
  });
});
