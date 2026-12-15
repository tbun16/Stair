import {
  type Construction, type DoorAtStair, type ProjectInput, type SolverInput, type StairDesign, type StairLayout,
  type StairRole,
} from '@stair/core';

export interface DoorInput {
  present: boolean;
  opensTowardStair: boolean;
  leafWidth: number;
  landingDepth: number;
}

/** Everything the user enters about one stair (UI state, saved in the project file). */
export interface StairInput {
  name: string;
  role: StairRole;
  layout: StairLayout;
  flights: number;
  floorToFloor: number;
  clearWidth: number;
  landingLength: number;
  eyeWidth: number;
  availableRunLength: number | null;
  construction: Construction;
  geometryMode: 'solver' | 'manual';
  selectedOption: number;
  manualRisers: number;
  manualGoing: number;
  nosing: number;
  openRisers: boolean;
  openRiserGap: number | null;
  headroomMin: number | null;
  handrailSides: 0 | 1 | 2;
  handrailHeight: number;
  handrailContinuous: boolean;
  handrailExtension: number;
  fallHeightMax: number | null;
  guardHeight: number | null;
  guardOpening: number | null;
  guardGap: number | null;
  inStairwell: boolean;
  escapeDistanceMax: number | null;
  occupantsServed: number | null;
  doorTop: DoorInput;
  doorBottom: DoorInput;
  stepMarkings: boolean;
}

export interface ProjectFile {
  format: 'stair-project';
  version: 1;
  projectName: string;
  project: ProjectInput;
  stair: StairInput;
}

export const CONSTRUCTION_LABEL: Record<Construction, string> = {
  'precast-concrete': 'Stahlbeton-Fertigteil',
  'in-situ-concrete': 'Stahlbeton Ortbeton',
  steel: 'Stahl (ungeschützt)',
  timber: 'Holz',
};

/**
 * Fire behaviour of load-bearing parts per construction (assumption, to be confirmed by the
 * structural/fire engineer): reinforced concrete non-combustible and at least fire-retardant,
 * unprotected steel non-combustible only, timber neither.
 */
export function loadBearingFor(c: Construction): { nonCombustible: boolean; fireRetardant: boolean } {
  switch (c) {
    case 'precast-concrete':
    case 'in-situ-concrete':
      return { nonCombustible: true, fireRetardant: true };
    case 'steel':
      return { nonCombustible: true, fireRetardant: false };
    case 'timber':
      return { nonCombustible: false, fireRetardant: false };
  }
}

export function defaultProject(): ProjectFile {
  return {
    format: 'stair-project',
    version: 1,
    projectName: 'Neues Bürogebäude',
    project: {
      state: 'DE-BW',
      referenceDate: new Date().toISOString().slice(0, 10),
      use: 'office',
      heightM: 10.8,
      freestanding: true,
      unitAreasM2: [380, 380, 380, 380],
      officeFloorAreaTotalM2: 1520,
      largestStoreyAreaM2: 380,
      isWorkplace: true,
      childrenUnder6Expected: false,
    },
    stair: {
      name: 'T1',
      role: 'required',
      layout: 'U',
      flights: 2,
      floorToFloor: 3600,
      clearWidth: 1200,
      landingLength: 1300,
      eyeWidth: 100,
      availableRunLength: 6500,
      construction: 'precast-concrete',
      geometryMode: 'solver',
      selectedOption: 0,
      manualRisers: 20,
      manualGoing: 270,
      nosing: 0,
      openRisers: false,
      openRiserGap: null,
      headroomMin: 2250,
      handrailSides: 2,
      handrailHeight: 900,
      handrailContinuous: true,
      handrailExtension: 300,
      fallHeightMax: 3600,
      guardHeight: 1000,
      guardOpening: 120,
      guardGap: 40,
      inStairwell: true,
      escapeDistanceMax: 28000,
      occupantsServed: 60,
      doorTop: { present: true, opensTowardStair: false, leafWidth: 1010, landingDepth: 1500 },
      doorBottom: { present: true, opensTowardStair: true, leafWidth: 1010, landingDepth: 1400 },
      stepMarkings: true,
    },
  };
}

const opt = <T,>(v: T | null): T | undefined => (v === null ? undefined : v);

function door(d: DoorInput): DoorAtStair {
  return d.present ? { opensTowardStair: d.opensTowardStair, leafWidth: d.leafWidth, landingDepth: d.landingDepth }
    : { opensTowardStair: false, leafWidth: 0, landingDepth: 0 };
}

/** Non-geometric part of the design, shared by solver variants and manual geometry. */
export function baseDesign(s: StairInput): Partial<StairDesign> {
  return {
    id: s.name || 'T1',
    layout: s.layout,
    eyeWidth: s.eyeWidth,
    construction: s.construction,
    loadBearing: loadBearingFor(s.construction),
    nosing: s.nosing,
    openRisers: s.openRisers,
    openRiserGap: s.openRisers ? opt(s.openRiserGap) : undefined,
    headroomMin: opt(s.headroomMin),
    handrails: { sides: s.handrailSides, height: s.handrailHeight, continuous: s.handrailContinuous, extension: s.handrailExtension },
    fallHeightMax: opt(s.fallHeightMax),
    guard: s.guardHeight === null ? undefined : { height: s.guardHeight, maxOpening: s.guardOpening ?? 0, gapToEdge: s.guardGap ?? 0 },
    inStairwell: s.inStairwell,
    escapeDistanceMax: opt(s.escapeDistanceMax),
    occupantsServed: opt(s.occupantsServed),
    doorTop: door(s.doorTop),
    doorBottom: door(s.doorBottom),
    stepMarkings: s.stepMarkings,
  };
}

export function solverInput(s: StairInput): SolverInput {
  return {
    floorToFloor: s.floorToFloor,
    flights: s.flights,
    clearWidth: s.clearWidth,
    landingLength: s.landingLength,
    availableRunLength: opt(s.availableRunLength),
    role: s.role,
    base: baseDesign(s),
  };
}

const STORAGE_KEY = 'stair.project.v1';

export function saveLocal(p: ProjectFile): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); } catch { /* storage full or blocked: ignore */ }
}

export function loadLocal(): ProjectFile | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? parseProjectFile(raw) : null;
  } catch {
    return null;
  }
}

/** Parse a saved project; missing fields fall back to defaults so older files keep working. */
export function parseProjectFile(text: string): ProjectFile {
  const data = JSON.parse(text) as Partial<ProjectFile>;
  if (data.format !== 'stair-project') throw new Error('Keine Treppen-Projektdatei (format fehlt).');
  const d = defaultProject();
  return {
    ...d,
    ...data,
    project: { ...d.project, ...data.project },
    stair: { ...d.stair, ...data.stair },
  } as ProjectFile;
}

export function download(filename: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
