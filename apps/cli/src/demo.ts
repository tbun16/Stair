/**
 * Demo: design and check a required stair in a BW office building.
 *   pnpm demo                 -> print report to stdout
 *   pnpm demo -- --out <file> -> also write the report as markdown
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import {
  type ProjectInput, type StairDesign, computeEnvelope, deriveContext, evaluate, formatNumber, renderReport, solve,
} from '@stair/core';
import { DEFAULT_CATALOG_PATH, loadCatalog } from '@stair/core/node';

const project: ProjectInput = {
  state: 'DE-BW',
  referenceDate: '2026-12-15',
  use: 'office',
  heightM: 10.8, // FOK top storey above mean ground
  freestanding: true,
  unitAreasM2: [380, 380, 380, 380], // one office unit per storey
  officeFloorAreaTotalM2: 1520,
  largestStoreyAreaM2: 380,
  isWorkplace: true,
  childrenUnder6Expected: false,
};

// Everything except the stepping geometry, which the solver chooses.
const base: Partial<StairDesign> = {
  id: 'T1',
  nosing: 0,
  openRisers: false,
  headroomMin: 2250,
  handrails: { sides: 2, height: 900, continuous: true, extension: 300 },
  fallHeightMax: 3600,
  guard: { height: 1000, maxOpening: 120, gapToEdge: 40 },
  inStairwell: true,
  loadBearing: { nonCombustible: true, fireRetardant: true }, // precast concrete
  escapeDistanceMax: 28000,
  occupantsServed: 60,
  doorTop: { opensTowardStair: false, leafWidth: 1010, landingDepth: 1500 },
  doorBottom: { opensTowardStair: true, leafWidth: 1010, landingDepth: 1400 },
  construction: 'precast-concrete',
  layout: 'U',
  stepMarkings: true,
};

const args = process.argv.slice(2);
const outIdx = args.indexOf('--out');
const outFile = outIdx >= 0 ? args[outIdx + 1] : undefined;

const catalog = loadCatalog(DEFAULT_CATALOG_PATH);
const ctx = deriveContext(project);
const res = solve(catalog, ctx, {
  floorToFloor: 3600,
  flights: 2,
  clearWidth: 1200,
  landingLength: 1300,
  availableRunLength: 6500,
  role: 'required',
  base,
});

const log = (s = '') => process.stderr.write(s + '\n');
log(`Kontext: ${ctx.findings.map((f) => f.label).join(' · ')}`);
log(`Konstruktionszuschlag (Grenzwerte inkl. Toleranzen): Steigung ${res.margin.riserHeight} mm, Auftritt ${res.margin.going} mm`);
log(`${res.options.length} zulässige Varianten, ${res.rejected} verworfen. Beste 5:`);
log('  Rang  Steigungen  s [mm]  a [mm]  2s+a  Winkel  Lauflänge');
res.options.slice(0, 5).forEach((o, i) => {
  const m = o.metrics;
  log(`  ${String(i + 1).padEnd(5)} ${String(m.totalRisers).padEnd(11)} ${formatNumber(m.riserHeight.max).padEnd(7)} ${String(m.going.max).padEnd(7)} ${formatNumber(m.stepLength.max).padEnd(5)} ${formatNumber(m.pitch.max).padEnd(7)} ${formatNumber(m.runLength)} mm`);
});
log();

const best = res.options[0];
if (!best) {
  log('Keine zulässige Variante gefunden.');
  process.exit(1);
}
const design: StairDesign = { ...best.design, name: `T1 – ${best.design.name}` };
const evaluation = evaluate(catalog, ctx, design, best.metrics);
const report = renderReport({
  projectName: 'Beispiel: Bürogebäude, 4 Geschosse (Demo)',
  catalog,
  ctx,
  design,
  metrics: best.metrics,
  evaluation,
  envelope: computeEnvelope(catalog, ctx, design.role, best.metrics),
});

if (outFile) {
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, report);
  log(`Bericht geschrieben: ${outFile}`);
} else {
  process.stdout.write(report);
}
