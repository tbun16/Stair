import type { DoorAtStair, Metrics, Range, StairDesign } from './types.js';

function range(values: number[]): Range {
  return { min: Math.min(...values), max: Math.max(...values) };
}

function doorOk(door: DoorAtStair | undefined): boolean | undefined {
  if (door === undefined) return undefined;
  return !door.opensTowardStair || door.landingDepth >= door.leafWidth;
}

/** Throws if the design is structurally inconsistent (not a rule violation). */
export function validateDesign(d: StairDesign): void {
  if (d.flights.length < 1) throw new Error(`${d.id}: at least one flight required`);
  if (d.landings.length !== d.flights.length - 1) {
    throw new Error(`${d.id}: expected ${d.flights.length - 1} landings, got ${d.landings.length}`);
  }
  for (const f of d.flights) {
    if (!Number.isInteger(f.risers) || f.risers < 1) throw new Error(`${d.id}: risers must be a positive integer`);
    if (!(f.riserHeight > 0 && f.going > 0 && f.clearWidth > 0)) throw new Error(`${d.id}: dimensions must be positive`);
  }
  if (!(d.floorToFloor > 0)) throw new Error(`${d.id}: floorToFloor must be positive`);
}

/** Derive all check-relevant values from a stair design. Pure function. */
export function computeMetrics(d: StairDesign): Metrics {
  validateDesign(d);
  const fl = d.flights;

  const totalRise = fl.reduce((sum, f) => sum + f.risers * f.riserHeight, 0);
  // Each flight has risers - 1 treads; its last riser arrives on a landing or the floor.
  const treadRun = fl.reduce((sum, f) => sum + (f.risers - 1) * f.going, 0);
  const landingRun = d.landings.reduce((sum, l) => sum + l.length, 0);

  const doors = [doorOk(d.doorTop), doorOk(d.doorBottom)].filter((v): v is boolean => v !== undefined);

  return {
    riserHeight: range(fl.map((f) => f.riserHeight)),
    going: range(fl.map((f) => f.going)),
    stepLength: range(fl.map((f) => 2 * f.riserHeight + f.going)),
    pitch: range(fl.map((f) => (Math.atan(f.riserHeight / f.going) * 180) / Math.PI)),
    clearWidth: range([...fl.map((f) => f.clearWidth), ...d.landings.map((l) => l.clearWidth)]),
    risersPerFlight: range(fl.map((f) => f.risers)),
    totalRisers: fl.reduce((sum, f) => sum + f.risers, 0),
    totalRiseDeviation: Math.abs(totalRise - d.floorToFloor),
    runLength: treadRun + landingRun,
    landingLength: d.landings.length > 0 ? range(d.landings.map((l) => l.length)) : undefined,
    nosing: d.nosing,
    openRisers: d.openRisers,
    openRiserGap: d.openRisers ? d.openRiserGap : undefined,
    headroom: d.headroomMin,
    handrailSides: d.handrails?.sides,
    handrailHeight: d.handrails?.height,
    handrailContinuous: d.handrails?.continuous,
    handrailExtension: d.handrails?.extension,
    fallHeight: d.fallHeightMax,
    guardHeight: d.guard?.height,
    guardOpening: d.guard?.maxOpening,
    guardGap: d.guard?.gapToEdge,
    inStairwell: d.inStairwell,
    loadBearingNonCombustible: d.loadBearing?.nonCombustible,
    loadBearingFireRetardant: d.loadBearing?.fireRetardant,
    escapeDistance: d.escapeDistanceMax,
    occupantsServed: d.occupantsServed,
    doorLandingOk: doors.length > 0 ? doors.every(Boolean) : undefined,
    stepMarkings: d.stepMarkings,
  };
}

/** Metric names a rule may reference in a range/equals check. */
export const METRIC_NAMES = [
  'riserHeight', 'going', 'stepLength', 'pitch', 'clearWidth', 'risersPerFlight', 'totalRisers',
  'totalRiseDeviation', 'runLength', 'landingLength', 'nosing', 'openRisers', 'openRiserGap', 'headroom',
  'handrailSides', 'handrailHeight', 'handrailContinuous', 'handrailExtension', 'fallHeight', 'guardHeight',
  'guardOpening', 'guardGap', 'inStairwell', 'loadBearingNonCombustible', 'loadBearingFireRetardant',
  'escapeDistance', 'occupantsServed', 'doorLandingOk', 'stepMarkings',
] as const satisfies ReadonlyArray<keyof Metrics>;
