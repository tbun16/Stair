import type { Condition, FactValue, Facts, Range } from './types.js';

/** Tri-state result: a condition can be undecidable when a fact is not entered yet. */
export interface ConditionResult {
  value: boolean | 'unknown';
  missing: string[];
}

function isRange(v: FactValue): v is Range {
  return typeof v === 'object' && v !== null && 'min' in v && 'max' in v;
}

/**
 * Compare one fact. Range facts (values varying over flights) are compared
 * conservatively: gt/gte look at the largest value, lt/lte at the smallest,
 * eq/ne require all values to match.
 */
function compare(fact: FactValue, op: string, value: unknown): boolean {
  if (isRange(fact)) {
    switch (op) {
      case 'gt': return fact.max > (value as number);
      case 'gte': return fact.max >= (value as number);
      case 'lt': return fact.min < (value as number);
      case 'lte': return fact.min <= (value as number);
      case 'eq': return fact.min === value && fact.max === value;
      case 'ne': return !(fact.min === value && fact.max === value);
      case 'in': return Array.isArray(value) && value.includes(fact.min) && value.includes(fact.max);
      default: throw new Error(`Unknown operator ${op}`);
    }
  }
  switch (op) {
    case 'eq': return fact === value;
    case 'ne': return fact !== value;
    case 'gt': return (fact as number) > (value as number);
    case 'gte': return (fact as number) >= (value as number);
    case 'lt': return (fact as number) < (value as number);
    case 'lte': return (fact as number) <= (value as number);
    case 'in': return Array.isArray(value) && (value as unknown[]).includes(fact);
    default: throw new Error(`Unknown operator ${op}`);
  }
}

export function evalCondition(cond: Condition | undefined, facts: Facts): ConditionResult {
  if (cond === undefined) return { value: true, missing: [] };

  if ('all' in cond) {
    const parts = cond.all.map((c) => evalCondition(c, facts));
    if (parts.some((p) => p.value === false)) return { value: false, missing: [] };
    const missing = parts.flatMap((p) => p.missing);
    return parts.some((p) => p.value === 'unknown') ? { value: 'unknown', missing } : { value: true, missing: [] };
  }
  if ('any' in cond) {
    const parts = cond.any.map((c) => evalCondition(c, facts));
    if (parts.some((p) => p.value === true)) return { value: true, missing: [] };
    const missing = parts.flatMap((p) => p.missing);
    return parts.some((p) => p.value === 'unknown') ? { value: 'unknown', missing } : { value: false, missing: [] };
  }
  if ('not' in cond) {
    const inner = evalCondition(cond.not, facts);
    return inner.value === 'unknown' ? inner : { value: !inner.value, missing: [] };
  }

  const fact = facts[cond.fact];
  if (fact === undefined) return { value: 'unknown', missing: [cond.fact] };
  return { value: compare(fact, cond.op, cond.value), missing: [] };
}
