import { deriveContext } from '../src/context.js';
import type { ProjectInput, StairDesign } from '../src/types.js';

/** 4-storey office, 4 units of 380 m² each, height 10.8 m -> GK 4, Sonderbau (§ 38 Abs. 2 Nr. 4). */
export const officeInput: ProjectInput = {
  state: 'DE-BW',
  referenceDate: '2026-12-01',
  use: 'office',
  heightM: 10.8,
  freestanding: true,
  unitAreasM2: [380, 380, 380, 380],
  officeFloorAreaTotalM2: 1520,
  largestStoreyAreaM2: 380,
  isWorkplace: true,
  childrenUnder6Expected: false,
};

export const officeCtx = () => deriveContext(officeInput);

/** A fully specified U-shaped office stair: 2 x 10 risers of 180 mm, going 280 mm. */
export function goodStair(): StairDesign {
  return {
    id: 'T1',
    name: 'Treppe T1',
    role: 'required',
    floorToFloor: 3600,
    flights: [
      { risers: 10, riserHeight: 180, going: 280, clearWidth: 1200 },
      { risers: 10, riserHeight: 180, going: 280, clearWidth: 1200 },
    ],
    landings: [{ length: 1300, clearWidth: 1200 }],
    nosing: 0,
    openRisers: false,
    headroomMin: 2200,
    handrails: { sides: 2, height: 900, continuous: true, extension: 300 },
    fallHeightMax: 3600,
    guard: { height: 1000, maxOpening: 120, gapToEdge: 40 },
    inStairwell: true,
    loadBearing: { nonCombustible: true, fireRetardant: true },
    escapeDistanceMax: 30000,
    occupantsServed: 60,
    doorTop: { opensTowardStair: false, leafWidth: 1000, landingDepth: 1500 },
    doorBottom: { opensTowardStair: true, leafWidth: 1000, landingDepth: 1500 },
    stepMarkings: true,
  };
}
