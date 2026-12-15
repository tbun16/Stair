import { formatNumber } from './engine.js';
import type { StairDesign, StairLayout } from './types.js';

/** Plan and section drawings as SVG strings (units: mm in the viewBox). Pure functions. */

interface Pt { x: number; y: number }
interface Box { x: number; y: number; w: number; h: number }

export interface PlanGeometry {
  layout: StairLayout;
  /** Flight outlines. */
  flights: Box[];
  landings: Box[];
  /** Tread edge lines (nosings), each [from, to]. */
  treadLines: Array<[Pt, Pt]>;
  /** Walking line polyline from first riser to top. */
  walkingLine: Pt[];
  /** Tread centres along the walking line, numbered from 1. */
  stepCentres: Pt[];
  width: number;
  height: number;
}

export function effectiveLayout(d: StairDesign): StairLayout {
  if (d.flights.length !== 2) return 'straight';
  return d.layout ?? 'U';
}

/**
 * Plan geometry in a y-up coordinate system (walking direction of flight 1 = +y).
 * Straight stairs with several flights are drawn in line; L/U only for two flights.
 */
export function planGeometry(d: StairDesign): PlanGeometry {
  const layout = effectiveLayout(d);
  const f = d.flights;
  const W = f[0]!.clearWidth;
  const treads = f.map((x) => x.risers - 1);
  const flights: Box[] = [];
  const landings: Box[] = [];
  const treadLines: Array<[Pt, Pt]> = [];
  const walk: Pt[] = [];
  const centres: Pt[] = [];

  // Helper: flight running in +y (dir=1) or -y (dir=-1) starting at y0, across x0..x0+W.
  const flightY = (x0: number, y0: number, n: number, a: number, dir: 1 | -1) => {
    for (let k = 0; k <= n; k++) treadLines.push([{ x: x0, y: y0 + dir * k * a }, { x: x0 + W, y: y0 + dir * k * a }]);
    for (let k = 0; k < n; k++) centres.push({ x: x0 + W / 2, y: y0 + dir * (k + 0.5) * a });
    flights.push({ x: x0, y: Math.min(y0, y0 + dir * n * a), w: W, h: n * a });
  };

  if (layout === 'U') {
    const eye = d.eyeWidth ?? 100;
    const a1 = f[0]!.going;
    const a2 = f[1]!.going;
    const L = d.landings[0]!.length;
    const Y = Math.max(treads[0]! * a1, treads[1]! * a2);
    const y1 = Y - treads[0]! * a1;
    flightY(0, y1, treads[0]!, a1, 1);
    landings.push({ x: 0, y: Y, w: 2 * W + eye, h: L });
    flightY(W + eye, Y, treads[1]!, a2, -1);
    walk.push({ x: W / 2, y: y1 }, { x: W / 2, y: Y + L / 2 }, { x: W + eye + W / 2, y: Y + L / 2 }, { x: W + eye + W / 2, y: Y - treads[1]! * a2 });
    return { layout, flights, landings, treadLines, walkingLine: walk, stepCentres: centres, width: 2 * W + eye, height: Y + L };
  }

  if (layout === 'L') {
    const a1 = f[0]!.going;
    const a2 = f[1]!.going;
    const L = d.landings[0]!.length;
    const y1 = treads[0]! * a1;
    flightY(0, 0, treads[0]!, a1, 1);
    landings.push({ x: 0, y: y1, w: W, h: L });
    // Flight 2 runs in +x along the far band of the landing.
    const band = y1 + Math.max(L, W) - W;
    for (let k = 0; k <= treads[1]!; k++) treadLines.push([{ x: W + k * a2, y: band }, { x: W + k * a2, y: band + W }]);
    for (let k = 0; k < treads[1]!; k++) centres.push({ x: W + (k + 0.5) * a2, y: band + W / 2 });
    flights.push({ x: W, y: band, w: treads[1]! * a2, h: W });
    walk.push({ x: W / 2, y: 0 }, { x: W / 2, y: band + W / 2 }, { x: W + treads[1]! * a2, y: band + W / 2 });
    return { layout, flights, landings, treadLines, walkingLine: walk, stepCentres: centres, width: W + treads[1]! * a2, height: Math.max(y1 + L, band + W) };
  }

  // straight: flights and landings in line
  let y = 0;
  walk.push({ x: W / 2, y: 0 });
  f.forEach((fl, i) => {
    flightY(0, y, treads[i]!, fl.going, 1);
    y += treads[i]! * fl.going;
    const landing = d.landings[i];
    if (landing) {
      landings.push({ x: 0, y, w: W, h: landing.length });
      y += landing.length;
    }
  });
  walk.push({ x: W / 2, y });
  return { layout, flights, landings, treadLines, walkingLine: walk, stepCentres: centres, width: W, height: y };
}

const STYLE = `<style>
  .o{fill:none;stroke:#222;stroke-width:1.6}.t{stroke:#444;stroke-width:0.8}.l{fill:#f3f1ea;stroke:#222;stroke-width:1.2}
  .w{fill:none;stroke:#c0392b;stroke-width:1.2}.h{fill:none;stroke:#2c6fbb;stroke-width:1;stroke-dasharray:6 4}
  .f{stroke:#222;stroke-width:2}.s{fill:#e9e4d8;stroke:#222;stroke-width:1.4}
  text{font-family:system-ui,sans-serif;fill:#222}
</style>`;

const n0 = (v: number) => Math.round(v * 10) / 10;

/** Plan (Grundriss) with treads, landings, walking line with start dot and arrow, step numbers. */
export function renderPlanSvg(d: StairDesign): string {
  const g = planGeometry(d);
  const pad = Math.max(g.width, g.height) * 0.08 + 300;
  const font = Math.max(70, Math.max(g.width, g.height) / 45);
  const vbW = g.width + 2 * pad;
  const vbH = g.height + 2 * pad;
  // y-up model -> SVG y-down
  const X = (x: number) => n0(x + pad);
  const Y = (y: number) => n0(g.height + pad - y);
  const parts: string[] = [];
  for (const b of g.landings) parts.push(`<rect class="l" x="${X(b.x)}" y="${Y(b.y + b.h)}" width="${n0(b.w)}" height="${n0(b.h)}" vector-effect="non-scaling-stroke"/>`);
  for (const b of g.flights) parts.push(`<rect class="o" x="${X(b.x)}" y="${Y(b.y + b.h)}" width="${n0(b.w)}" height="${n0(b.h)}" vector-effect="non-scaling-stroke"/>`);
  for (const [p, q] of g.treadLines) parts.push(`<line class="t" x1="${X(p.x)}" y1="${Y(p.y)}" x2="${X(q.x)}" y2="${Y(q.y)}" vector-effect="non-scaling-stroke"/>`);
  const wl = g.walkingLine.map((p) => `${X(p.x)},${Y(p.y)}`).join(' ');
  parts.push(`<polyline class="w" points="${wl}" vector-effect="non-scaling-stroke"/>`);
  const s0 = g.walkingLine[0]!;
  parts.push(`<circle cx="${X(s0.x)}" cy="${Y(s0.y)}" r="${n0(font * 0.45)}" fill="#c0392b"/>`);
  // arrow head at the end of the walking line
  const e = g.walkingLine[g.walkingLine.length - 1]!;
  const p = g.walkingLine[g.walkingLine.length - 2]!;
  const ang = Math.atan2(Y(e.y) - Y(p.y), X(e.x) - X(p.x));
  const ah = font * 1.2;
  const pt = (da: number) => `${n0(X(e.x) - ah * Math.cos(ang + da))},${n0(Y(e.y) - ah * Math.sin(ang + da))}`;
  parts.push(`<polygon points="${X(e.x)},${Y(e.y)} ${pt(0.4)} ${pt(-0.4)}" fill="#c0392b"/>`);
  g.stepCentres.forEach((c, i) => {
    parts.push(`<text x="${n0(X(c.x) + font * 0.6)}" y="${n0(Y(c.y) + font * 0.35)}" font-size="${n0(font * 0.8)}">${i + 1}</text>`);
  });
  const W = d.flights[0]!.clearWidth;
  parts.push(`<text x="${X(0)}" y="${n0(Y(0) + font * 2)}" font-size="${n0(font)}">Laufbreite ${formatNumber(W)} · Auftritt ${formatNumber(d.flights[0]!.going)} · ${g.layout === 'straight' ? 'gerade' : g.layout === 'U' ? 'zweiläufig gegenläufig (U)' : 'zweiläufig gewinkelt (L)'}</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n0(vbW)} ${n0(vbH)}" role="img" aria-label="Grundriss ${d.name}">${STYLE}${parts.join('')}</svg>`;
}

/** Developed section (abgewickelter Schnitt) with steps, landings, floors and the 2.00 m headroom check line. */
export function renderSectionSvg(d: StairDesign, headroomCheck = 2000): string {
  const pts: Pt[] = [{ x: 0, y: 0 }];
  const nosings: Pt[][] = [];
  let x = 0;
  let y = 0;
  d.flights.forEach((f, i) => {
    const flightNosings: Pt[] = [];
    for (let k = 0; k < f.risers; k++) {
      y += f.riserHeight;
      pts.push({ x, y });
      flightNosings.push({ x, y });
      if (k < f.risers - 1) {
        x += f.going;
        pts.push({ x, y });
      }
    }
    nosings.push(flightNosings);
    const landing = d.landings[i];
    if (landing) {
      x += landing.length;
      pts.push({ x, y });
    }
  });
  const runEnd = x;
  const ext = 600;
  const width = runEnd + 2 * ext;
  const height = d.floorToFloor + headroomCheck + 400;
  const pad = 250;
  const font = Math.max(70, width / 45);
  const X = (v: number) => n0(v + ext + pad);
  const Y = (v: number) => n0(height + pad - v - 200);
  const parts: string[] = [];
  // stair body: profile + soffit approximation (closed polygon under the profile)
  const soffit = 180;
  const body = [...pts, { x: runEnd, y: y - soffit }, { x: 0, y: -soffit }];
  parts.push(`<polygon class="s" points="${body.map((p) => `${X(p.x)},${Y(p.y)}`).join(' ')}" vector-effect="non-scaling-stroke"/>`);
  parts.push(`<line class="f" x1="${X(-ext)}" y1="${Y(0)}" x2="${X(0)}" y2="${Y(0)}" vector-effect="non-scaling-stroke"/>`);
  parts.push(`<line class="f" x1="${X(runEnd)}" y1="${Y(d.floorToFloor)}" x2="${X(runEnd + ext)}" y2="${Y(d.floorToFloor)}" vector-effect="non-scaling-stroke"/>`);
  for (const fl of nosings) {
    const a = fl[0]!;
    const b = fl[fl.length - 1]!;
    parts.push(`<line class="h" x1="${X(a.x)}" y1="${Y(a.y + headroomCheck)}" x2="${X(b.x)}" y2="${Y(b.y + headroomCheck)}" vector-effect="non-scaling-stroke"/>`);
  }
  const f0 = d.flights[0]!;
  parts.push(`<text x="${X(-ext)}" y="${n0(Y(0) - font * 0.6)}" font-size="${n0(font)}">±0</text>`);
  parts.push(`<text x="${X(runEnd)}" y="${n0(Y(d.floorToFloor) - font * 0.6)}" font-size="${n0(font)}">+${formatNumber(d.floorToFloor)}</text>`);
  parts.push(`<text x="${X(0)}" y="${n0(Y(0) + font * 2)}" font-size="${n0(font)}">${d.flights.map((f) => f.risers).join(' + ')} Steigungen · s/a = ${formatNumber(f0.riserHeight)}/${formatNumber(f0.going)} · gestrichelt: ${formatNumber(headroomCheck / 1000)} m Durchgangshöhe</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n0(width + 2 * pad)} ${n0(height + 2 * pad)}" role="img" aria-label="Schnitt ${d.name}">${STYLE}${parts.join('')}</svg>`;
}
