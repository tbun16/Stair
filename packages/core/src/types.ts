/**
 * Frozen interfaces of the stair core.
 * Units: lengths in millimetres (mm), areas in m², angles in degrees.
 * Changing anything here is a planning step: update .agent/STATE.md first.
 */

// ---------------------------------------------------------------------------
// Project input and derived context
// ---------------------------------------------------------------------------

export type StateCode = 'DE-BW';
export type BuildingUse = 'office';
export type BuildingClass = 1 | 2 | 3 | 4 | 5;

/** What the architect enters about the building (LBO BW § 2 Abs. 4, § 38, § 39). */
export interface ProjectInput {
  state: StateCode;
  /** Stichtag (ISO date) that decides which rule versions apply. */
  referenceDate: string;
  use: BuildingUse;
  /** Höhe nach § 2 Abs. 4 Satz 2 LBO in m: FOK of the highest storey with a possible Aufenthaltsraum over mean ground. */
  heightM: number;
  /** Not directly attached to a neighbouring building (§ 2 Abs. 4 Satz 6 LBO). */
  freestanding: boolean;
  /** Gross floor area (BGF, without basements) of each Nutzungseinheit in m². */
  unitAreasM2: number[];
  /** Total floor area of the office/administration use in m² (§ 38 Abs. 2 Nr. 4 LBO). */
  officeFloorAreaTotalM2: number;
  /** Floor area of the largest storey in m² (§ 38 Abs. 2 Nr. 20 LBO). */
  largestStoreyAreaM2: number;
  /** Workplaces per ArbStättV (true for practically every office). */
  isWorkplace: boolean;
  /** Children up to six years regularly present, e.g. company daycare (§ 16 Abs. 8 LBO). */
  childrenUnder6Expected: boolean;
}

export interface Finding {
  /** Short German statement, e.g. "Gebäudeklasse 4". */
  label: string;
  /** Why, with paragraph reference. */
  reason: string;
}

/** Facts derived from ProjectInput; the rule engine only sees these (plus stair facts). */
export interface ProjectContext {
  input: ProjectInput;
  buildingClass: BuildingClass;
  isSpecialBuilding: boolean;
  accessibilityRequired: boolean;
  findings: Finding[];
}

// ---------------------------------------------------------------------------
// Stair design
// ---------------------------------------------------------------------------

export type StairRole = 'required' | 'additional';
/** Plan shape, used for drawing and Revit (metrics do not depend on it). */
export type StairLayout = 'straight' | 'L' | 'U';
export type Construction = 'precast-concrete' | 'in-situ-concrete' | 'steel' | 'timber';

export interface Flight {
  /** Number of risers (Steigungen) in this flight. */
  risers: number;
  /** Riser height s in mm (uniform within the flight). */
  riserHeight: number;
  /** Going a in mm (Auftritt, measured on the walking line). */
  going: number;
  /** Usable width in mm (nutzbare Laufbreite). */
  clearWidth: number;
}

export interface Landing {
  /** Length in walking direction in mm. */
  length: number;
  /** Usable width in mm. */
  clearWidth: number;
}

export interface DoorAtStair {
  /** Door leaf opens towards the stair. */
  opensTowardStair: boolean;
  /** Door leaf width in mm. */
  leafWidth: number;
  /** Depth of the landing between door and first/last step in mm. */
  landingDepth: number;
}

export interface StairDesign {
  id: string;
  name: string;
  role: StairRole;
  /** Plan shape (default: straight for 1 flight, U for 2 flights). */
  layout?: StairLayout;
  /** Gap between the two flights of a U-shaped stair in mm (Treppenauge, default 100). */
  eyeWidth?: number;
  construction?: Construction;
  /** Floor-to-floor height (finished floor to finished floor) in mm. */
  floorToFloor: number;
  flights: Flight[];
  /** Intermediate landings: exactly flights.length - 1 entries. */
  landings: Landing[];
  /** Nosing / Unterschneidung in mm (0 = none). */
  nosing: number;
  openRisers: boolean;
  /** Clear gap between treads in mm, only for open risers. */
  openRiserGap?: number;
  /** Lowest clear headroom along the stair in mm (lichte Durchgangshöhe). */
  headroomMin?: number;
  handrails?: {
    sides: 0 | 1 | 2;
    /** Top of handrail above nosing line in mm. */
    height: number;
    /** Continuous over landings and flights. */
    continuous: boolean;
    /** Horizontal extension at top and bottom in mm. */
    extension: number;
  };
  /** Largest fall height at a free side (stair eye etc.) in mm. */
  fallHeightMax?: number;
  /** Guard (Umwehrung) at free sides. */
  guard?: { height: number; maxOpening: number; gapToEdge: number };
  /** Stair lies in its own continuous stairwell (notwendiger Treppenraum). */
  inStairwell?: boolean;
  loadBearing?: { nonCombustible: boolean; fireRetardant: boolean };
  /** Longest distance from any point of an Aufenthaltsraum to the stairwell exit in mm. */
  escapeDistanceMax?: number;
  /** Persons relying on this stair as escape route (ASR A2.3). */
  occupantsServed?: number;
  doorTop?: DoorAtStair;
  doorBottom?: DoorAtStair;
  stepMarkings?: boolean;
}

// ---------------------------------------------------------------------------
// Metrics and facts
// ---------------------------------------------------------------------------

export interface Range {
  min: number;
  max: number;
}

/**
 * Derived values. Numeric metrics that vary over flights are Ranges.
 * Undefined = not entered yet (checks become "missing input").
 */
export interface Metrics {
  riserHeight: Range;
  going: Range;
  /** 2s + a in mm. */
  stepLength: Range;
  /** Pitch in degrees. */
  pitch: Range;
  clearWidth: Range;
  risersPerFlight: Range;
  totalRisers: number;
  /** |sum of risers - floorToFloor| in mm. */
  totalRiseDeviation: number;
  /** Developed run length: treads + landings, in mm. */
  runLength: number;
  landingLength?: Range;
  nosing: number;
  openRisers: boolean;
  openRiserGap?: number;
  headroom?: number;
  handrailSides?: number;
  handrailHeight?: number;
  handrailContinuous?: boolean;
  handrailExtension?: number;
  fallHeight?: number;
  guardHeight?: number;
  guardOpening?: number;
  guardGap?: number;
  inStairwell?: boolean;
  loadBearingNonCombustible?: boolean;
  loadBearingFireRetardant?: boolean;
  escapeDistance?: number;
  occupantsServed?: number;
  /** Landing depth >= door width wherever a door opens toward the stair. */
  doorLandingOk?: boolean;
  stepMarkings?: boolean;
}

export type FactValue = number | boolean | string | Range;
/** Flat lookup used by conditions: context facts + stair facts + metrics. */
export type Facts = Record<string, FactValue | undefined>;

// ---------------------------------------------------------------------------
// Rules
// ---------------------------------------------------------------------------

export type SourceKind = 'law' | 'technical_building_rule' | 'workplace_rule' | 'standard' | 'internal';

export interface RuleSource {
  /** e.g. "LBO BW", "DIN 18065", "ASR A1.8" */
  doc: string;
  /** e.g. "Neufassung 16.03.2026 (GBl. 2026 Nr. 44)" */
  edition: string;
  /** e.g. "§ 28 Abs. 4 Satz 1" */
  clause: string;
  kind: SourceKind;
  url?: string;
  /** Short verbatim quote (only for freely quotable texts: laws, ASR). Never DIN text. */
  quote?: string;
}

/**
 * official-text: compared with the official published text.
 * secondary: taken from a reputable secondary source (authority/insurer/test body).
 * unverified: from memory / not yet checked. Must never be relied on for a permit.
 */
export type SourceLevel = 'official-text' | 'secondary' | 'unverified';

export interface RuleVerification {
  sourceLevel: SourceLevel;
  /** What the value was compared against. */
  checkedAgainst?: string;
  /** Office rule owner sign-off (name/initials) — null until approved. */
  approvedBy: string | null;
  approvedOn: string | null;
  note?: string;
}

export type CompareOp = 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte' | 'in';

/** Safe condition language — no eval. */
export type Condition =
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition }
  | { fact: string; op: CompareOp; value: number | boolean | string | Array<number | string> };

export type Check =
  | { type: 'range'; metric: string; min?: number; max?: number }
  | { type: 'equals'; metric: string; value: number | boolean }
  | { type: 'manual'; instruction: string };

export type Severity = 'error' | 'warning' | 'info';

export interface Rule {
  id: string;
  title: string;
  source: RuleSource;
  verification: RuleVerification;
  valid: { from: string; to?: string | null };
  /** Omitted = always applies. */
  appliesWhen?: Condition;
  check: Check;
  severity: Severity;
  /** German message shown on failure / as checklist text. */
  message: string;
  /** The limit must hold including manufacturing tolerances (e.g. ASR A1.8). */
  limitIncludesTolerance?: boolean;
}

export interface RuleCatalog {
  id: string;
  version: string;
  description: string;
  /** Default construction tolerances in mm used as design margin. */
  tolerances: { riserHeight: number; going: number; source: string; sourceLevel: SourceLevel };
  rules: Rule[];
}

// ---------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------

export type CheckStatus = 'pass' | 'fail' | 'manual' | 'missing-input';

export interface CheckResult {
  ruleId: string;
  title: string;
  status: CheckStatus;
  severity: Severity;
  message: string;
  /** Human-readable actual value, e.g. "175–180 mm". */
  actual?: string;
  /** Human-readable limit, e.g. "140–190 mm". */
  limit?: string;
  /** Facts that were missing (for status missing-input). */
  missing?: string[];
  source: RuleSource;
  verification: RuleVerification;
}

export interface Evaluation {
  results: CheckResult[];
  /** Rules that did not apply in this context (for transparency). */
  notApplicable: string[];
  /** Rules in the catalogue that are not valid at the reference date. */
  notValidAtDate: string[];
  /** True if no applicable error-severity rule failed. */
  compliant: boolean;
  /** True if no applicable error-severity rule is missing input. */
  complete: boolean;
  /** True if any applied rule is not at sourceLevel official-text or lacks approval. */
  hasUnverifiedRules: boolean;
}

export interface Bound {
  value: number;
  ruleId: string;
}

/** Tightest bounds per metric over all applicable error rules, with the governing rule. */
export type Envelope = Record<string, { min?: Bound; max?: Bound }>;
