import { describe, expect, it } from 'vitest';
import { planGeometry, renderPlanSvg, renderSectionSvg } from '../src/drawing.js';
import { goodStair } from './fixtures.js';

describe('plan geometry', () => {
  it('U-shaped stair: two flights side by side with a landing across both', () => {
    const d = { ...goodStair(), layout: 'U' as const, eyeWidth: 100 };
    const g = planGeometry(d);
    expect(g.width).toBe(2 * 1200 + 100);
    expect(g.height).toBe(9 * 280 + 1300);
    // 9 treads per flight -> 10 edge lines each
    expect(g.treadLines.length).toBe(20);
    expect(g.stepCentres.length).toBe(18);
    expect(g.landings[0]).toEqual({ x: 0, y: 9 * 280, w: 2500, h: 1300 });
  });

  it('straight stair with one landing is drawn in line', () => {
    const d = { ...goodStair(), layout: 'straight' as const };
    const g = planGeometry(d);
    expect(g.width).toBe(1200);
    expect(g.height).toBe(2 * 9 * 280 + 1300);
    expect(g.walkingLine[g.walkingLine.length - 1]).toEqual({ x: 600, y: g.height });
  });

  it('L-shaped stair turns the second flight by 90°', () => {
    const d = { ...goodStair(), layout: 'L' as const };
    const g = planGeometry(d);
    expect(g.width).toBe(1200 + 9 * 280);
    expect(g.flights[1]).toMatchObject({ x: 1200, w: 9 * 280, h: 1200 });
  });
});

describe('svg output', () => {
  it('renders plan and section', () => {
    const d = goodStair();
    const plan = renderPlanSvg(d);
    const section = renderSectionSvg(d);
    expect(plan.startsWith('<svg')).toBe(true);
    expect(plan).toContain('Laufbreite 1.200');
    expect(section).toContain('10 + 10 Steigungen');
    expect(section).not.toContain('NaN');
    expect(plan).not.toContain('NaN');
  });
});
