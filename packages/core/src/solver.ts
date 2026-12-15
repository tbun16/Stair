import { computeEnvelope, evaluate, formatNumber, toleranceGoverned } from './engine.js';
import { computeMetrics } from './geometry.js';
import type { Envelope, Evaluation, Metrics, ProjectContext, RuleCatalog, StairDesign, StairRole } from './types.js';

export interface SolverInput {
  /** Floor-to-floor height in mm. */
  floorToFloor: number;
  /** Number of flights (1 = straight, 2 = L/U with one landing, ...). */
  flights: number;
  /** Usable width of flights and landings in mm. */
  clearWidth: number;
  /** Landing length in walking direction in mm (default: clearWidth). */
  landingLength?: number;
  /** Maximum developed run length (treads + landings) in mm. */
  availableRunLength?: number;
  role: StairRole;
  /** Target step length 2s + a in mm (default 630). */
  targetStepLength?: number;
  /** Preferred riser height in mm (default 170, "17/29" rule of thumb). */
  preferredRiser?: number;
  /** Goings are rounded to this step in mm (default 5). */
  goingRounding?: number;
  /** Minimum risers per flight (solver heuristic, default 3). */
  minRisersPerFlight?: number;
  /** Other design properties (handrails, guard, fire data, ...) copied into every option. */
  base?: Partial<StairDesign>;
}

export interface SolverOption {
  design: StairDesign;
  metrics: Metrics;
  evaluation: Evaluation;
  /** Lower is better: deviation from target step length + half the deviation from the preferred riser. */
  score: number;
}

export interface SolverResult {
  envelope: Envelope;
  /** Design margin applied to riser height / going because limits include tolerances. */
  margin: { riserHeight: number; going: number };
  options: SolverOption[];
  /** Candidates rejected because a stepping rule failed or the run was too long. */
  rejected: number;
}

/** Metrics whose failure disqualifies a candidate (they depend on the solver's choices). */
const STEP_METRICS = new Set(['riserHeight', 'going', 'stepLength', 'pitch', 'risersPerFlight', 'totalRiseDeviation']);

function splitRisers(total: number, flights: number): number[] {
  const base = Math.floor(total / flights);
  const extra = total % flights;
  return Array.from({ length: flights }, (_, i) => base + (i < extra ? 1 : 0));
}

/**
 * Build a stair with n equal risers split evenly over the flights, all with the same going.
 * Used by the solver and for user-entered geometry.
 */
export function buildDesign(input: SolverInput, n: number, going: number): StairDesign {
  if (input.flights < 1 || !Number.isInteger(input.flights)) throw new Error('flights must be a positive integer');
  if (!Number.isInteger(n) || n < input.flights) throw new Error('need at least one riser per flight');
  const riser = input.floorToFloor / n;
  const landingLength = input.landingLength ?? input.clearWidth;
  return {
    nosing: 0,
    openRisers: false,
    ...input.base,
    id: `${input.base?.id ?? 'option'}-${n}x${going}`,
    // German convention: rise/going in cm, e.g. "20 Stg. 18/27"
    name: `${n} Stg. ${formatNumber(riser / 10)}/${formatNumber(going / 10)}`,
    role: input.role,
    floorToFloor: input.floorToFloor,
    flights: splitRisers(n, input.flights).map((risers) => ({ risers, riserHeight: riser, going, clearWidth: input.clearWidth })),
    landings: Array.from({ length: input.flights - 1 }, () => ({ length: landingLength, clearWidth: input.clearWidth })),
  };
}

/**
 * Enumerate stair geometries that satisfy every applicable stepping rule.
 * Bounds that must hold including tolerances (e.g. ASR A1.8) are tightened by the
 * catalogue's construction tolerances so the built stair still complies.
 */
export function solve(catalog: RuleCatalog, ctx: ProjectContext, input: SolverInput): SolverResult {
  const target = input.targetStepLength ?? 630;
  const preferred = input.preferredRiser ?? 170;
  const rounding = input.goingRounding ?? 5;
  const minPerFlight = input.minRisersPerFlight ?? 3;
  if (input.flights < 1 || !Number.isInteger(input.flights)) throw new Error('flights must be a positive integer');

  const envelope = computeEnvelope(catalog, ctx, input.role);
  const s = envelope.riserHeight;
  const a = envelope.going;
  if (!s?.min || !s?.max || !a?.min) throw new Error('Rule catalogue gives no riser/going bounds for this context');

  const margin = {
    riserHeight: toleranceGoverned(catalog, envelope, 'riserHeight') ? catalog.tolerances.riserHeight : 0,
    going: toleranceGoverned(catalog, envelope, 'going') ? catalog.tolerances.going : 0,
  };
  const sMin = s.min.value + margin.riserHeight;
  const sMax = s.max.value - margin.riserHeight;
  const aMin = a.min.value + margin.going;
  const aMax = (a.max?.value ?? Number.POSITIVE_INFINITY) - margin.going;

  const options: SolverOption[] = [];
  let rejected = 0;

  const nFrom = Math.ceil(input.floorToFloor / sMax);
  const nTo = Math.floor(input.floorToFloor / sMin);
  for (let n = nFrom; n <= nTo; n++) {
    const riser = input.floorToFloor / n;
    const split = splitRisers(n, input.flights);
    if (split.some((r) => r < minPerFlight)) continue;

    const ideal = target - 2 * riser;
    const goings = new Set<number>();
    for (const g of [ideal - rounding, ideal, ideal + rounding]) {
      const rounded = Math.round(g / rounding) * rounding;
      goings.add(Math.min(aMax, Math.max(aMin, rounded)));
    }

    for (const going of goings) {
      const design = buildDesign(input, n, going);
      const metrics = computeMetrics(design);
      const evaluation = evaluate(catalog, ctx, design, metrics);

      const stepFailure = evaluation.results.some((r) => {
        if (r.severity !== 'error' || r.status !== 'fail') return false;
        const rule = catalog.rules.find((x) => x.id === r.ruleId);
        return rule?.check.type !== 'manual' && STEP_METRICS.has((rule?.check as { metric: string }).metric);
      });
      const tooLong = input.availableRunLength !== undefined && metrics.runLength > input.availableRunLength;
      if (stepFailure || tooLong) {
        rejected++;
        continue;
      }
      const score = Math.abs(metrics.stepLength.max - target) + 0.5 * Math.abs(riser - preferred);
      options.push({ design, metrics, evaluation, score });
    }
  }

  options.sort((x, y) => x.score - y.score || x.metrics.runLength - y.metrics.runLength);
  return { envelope, margin, options, rejected };
}
