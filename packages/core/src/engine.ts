import { evalCondition } from './conditions.js';
import { computeMetrics } from './geometry.js';
import type {
  Bound, CheckResult, Envelope, Evaluation, FactValue, Facts, Metrics, ProjectContext, Range, Rule, RuleCatalog,
  StairDesign, StairRole,
} from './types.js';

const COUNT_METRICS = new Set(['risersPerFlight', 'totalRisers', 'handrailSides', 'occupantsServed']);

export function unitOf(metric: string): string {
  if (metric === 'pitch') return '°';
  if (COUNT_METRICS.has(metric)) return '';
  return 'mm';
}

export function formatNumber(n: number): string {
  return n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
}

function formatValue(metric: string, v: FactValue): string {
  const u = unitOf(metric);
  const suffix = u ? ` ${u}` : '';
  if (typeof v === 'boolean') return v ? 'ja' : 'nein';
  if (typeof v === 'number') return `${formatNumber(v)}${suffix}`;
  if (typeof v === 'string') return v;
  return v.min === v.max ? `${formatNumber(v.min)}${suffix}` : `${formatNumber(v.min)}–${formatNumber(v.max)}${suffix}`;
}

function formatLimit(metric: string, min?: number, max?: number): string {
  const u = unitOf(metric);
  const suffix = u ? ` ${u}` : '';
  if (min !== undefined && max !== undefined) return `${formatNumber(min)}–${formatNumber(max)}${suffix}`;
  if (min !== undefined) return `≥ ${formatNumber(min)}${suffix}`;
  if (max !== undefined) return `≤ ${formatNumber(max)}${suffix}`;
  return '';
}

/** Facts visible to rule conditions: derived context, stair role and all metrics. */
export function buildFacts(ctx: ProjectContext, role: StairRole, metrics?: Partial<Metrics>, stairFacts?: Facts): Facts {
  const facts: Facts = {
    use: ctx.input.use,
    buildingClass: ctx.buildingClass,
    heightM: ctx.input.heightM,
    isWorkplace: ctx.input.isWorkplace,
    childrenUnder6Expected: ctx.input.childrenUnder6Expected,
    isSpecialBuilding: ctx.isSpecialBuilding,
    accessibilityRequired: ctx.accessibilityRequired,
    role,
  };
  if (metrics) {
    for (const [k, v] of Object.entries(metrics)) facts[k] = v as FactValue | undefined;
  }
  if (stairFacts) Object.assign(facts, stairFacts);
  return facts;
}

export function isValidAt(rule: Rule, date: string): boolean {
  if (rule.valid.from > date) return false;
  return !(rule.valid.to && rule.valid.to < date);
}

function needsAttention(rule: Rule): boolean {
  if (rule.source.kind === 'internal') return false;
  return rule.verification.sourceLevel !== 'official-text' || rule.verification.approvedBy === null;
}

function checkRule(rule: Rule, facts: Facts): Omit<CheckResult, 'ruleId' | 'title' | 'severity' | 'source' | 'verification'> {
  const c = rule.check;
  if (c.type === 'manual') return { status: 'manual', message: c.instruction };

  const value = facts[c.metric];
  if (value === undefined) return { status: 'missing-input', message: rule.message, missing: [c.metric] };

  if (c.type === 'equals') {
    const ok = value === c.value;
    return {
      status: ok ? 'pass' : 'fail',
      message: rule.message,
      actual: formatValue(c.metric, value),
      limit: formatValue(c.metric, c.value),
    };
  }

  // range
  const r: Range = typeof value === 'number' ? { min: value, max: value } : (value as Range);
  if (typeof r !== 'object' || typeof r.min !== 'number') {
    throw new Error(`Rule ${rule.id}: metric ${c.metric} is not numeric`);
  }
  // 1e-9 guards against floating point noise (e.g. 3600/20 summed back up).
  const ok = (c.min === undefined || r.min >= c.min - 1e-9) && (c.max === undefined || r.max <= c.max + 1e-9);
  return {
    status: ok ? 'pass' : 'fail',
    message: rule.message,
    actual: formatValue(c.metric, value),
    limit: formatLimit(c.metric, c.min, c.max),
  };
}

/** Run every rule of the catalogue against one stair. */
export function evaluate(catalog: RuleCatalog, ctx: ProjectContext, design: StairDesign, metrics = computeMetrics(design)): Evaluation {
  const facts = buildFacts(ctx, design.role, metrics, { construction: design.construction });
  const results: CheckResult[] = [];
  const notApplicable: string[] = [];
  const notValidAtDate: string[] = [];
  let unverified = false;

  for (const rule of catalog.rules) {
    if (!isValidAt(rule, ctx.input.referenceDate)) {
      notValidAtDate.push(rule.id);
      continue;
    }
    const applies = evalCondition(rule.appliesWhen, facts);
    if (applies.value === false) {
      notApplicable.push(rule.id);
      continue;
    }
    const base = { ruleId: rule.id, title: rule.title, severity: rule.severity, source: rule.source, verification: rule.verification };
    if (applies.value === 'unknown') {
      results.push({ ...base, status: 'missing-input', message: rule.message, missing: [...new Set(applies.missing)] });
    } else {
      results.push({ ...base, ...checkRule(rule, facts) });
    }
    if (needsAttention(rule)) unverified = true;
  }

  const errors = results.filter((r) => r.severity === 'error');
  return {
    results,
    notApplicable,
    notValidAtDate,
    compliant: !errors.some((r) => r.status === 'fail'),
    complete: !errors.some((r) => r.status === 'missing-input'),
    hasUnverifiedRules: unverified,
  };
}

/**
 * Effective envelope: tightest min/max per metric over all applicable error-severity
 * range rules. Rules whose applicability cannot be decided from the given facts are skipped.
 * Pass known stair facts (e.g. { occupantsServed }) to include rules that depend on them.
 */
export function computeEnvelope(catalog: RuleCatalog, ctx: ProjectContext, role: StairRole, metrics?: Partial<Metrics>): Envelope {
  const facts = buildFacts(ctx, role, metrics);
  const byId = new Map(catalog.rules.map((r) => [r.id, r]));
  // On equal values, a limit that must hold including tolerances is effectively stricter.
  const wins = (rule: Rule, value: number, current: Bound | undefined, tighter: (a: number, b: number) => boolean) =>
    current === undefined ||
    tighter(value, current.value) ||
    (value === current.value && rule.limitIncludesTolerance === true && byId.get(current.ruleId)?.limitIncludesTolerance !== true);

  const env: Envelope = {};
  for (const rule of catalog.rules) {
    const c = rule.check;
    if (c.type !== 'range' || rule.severity !== 'error') continue;
    if (!isValidAt(rule, ctx.input.referenceDate)) continue;
    if (evalCondition(rule.appliesWhen, facts).value !== true) continue;
    const entry = (env[c.metric] ??= {});
    if (c.min !== undefined && wins(rule, c.min, entry.min, (a, b) => a > b)) entry.min = { value: c.min, ruleId: rule.id };
    if (c.max !== undefined && wins(rule, c.max, entry.max, (a, b) => a < b)) entry.max = { value: c.max, ruleId: rule.id };
  }
  return env;
}

/** Rules (ids) behind the envelope bounds of a metric that must hold including tolerances. */
export function toleranceGoverned(catalog: RuleCatalog, env: Envelope, metric: string): boolean {
  const ids = [env[metric]?.min?.ruleId, env[metric]?.max?.ruleId].filter(Boolean);
  return catalog.rules.some((r) => ids.includes(r.id) && r.limitIncludesTolerance === true);
}
