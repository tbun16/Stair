import { describe, expect, it } from 'vitest';
import { deriveBuildingClass, deriveContext } from '../src/context.js';
import { officeInput } from './fixtures.js';

const cls = (over: Partial<typeof officeInput>) => deriveBuildingClass({ ...officeInput, ...over }).buildingClass;

describe('building class (§ 2 Abs. 4 LBO BW)', () => {
  it('GK 1/2: low, max two units, max 400 m² together', () => {
    expect(cls({ heightM: 6, unitAreasM2: [150, 200], freestanding: true })).toBe(1);
    expect(cls({ heightM: 6, unitAreasM2: [150, 200], freestanding: false })).toBe(2);
  });
  it('GK 3: low but larger', () => {
    expect(cls({ heightM: 7, unitAreasM2: [300, 300] })).toBe(3);
  });
  it('GK 4: up to 13 m with every unit <= 400 m²', () => {
    expect(cls({ heightM: 13, unitAreasM2: [400, 400, 400] })).toBe(4);
  });
  it('GK 5: higher than 13 m or a unit > 400 m²', () => {
    expect(cls({ heightM: 13.1, unitAreasM2: [100] })).toBe(5);
    expect(cls({ heightM: 10, unitAreasM2: [401] })).toBe(5);
  });
});

describe('deriveContext', () => {
  it('flags offices > 400 m² as Sonderbau and requires accessibility', () => {
    const ctx = deriveContext(officeInput);
    expect(ctx.buildingClass).toBe(4);
    expect(ctx.isSpecialBuilding).toBe(true);
    expect(ctx.accessibilityRequired).toBe(true);
    expect(ctx.findings.map((f) => f.reason).join(' ')).toContain('§ 38 Abs. 2 Nr. 4');
  });
  it('small office is no Sonderbau', () => {
    const ctx = deriveContext({ ...officeInput, officeFloorAreaTotalM2: 350, unitAreasM2: [350], heightM: 6 });
    expect(ctx.isSpecialBuilding).toBe(false);
  });
  it('flags Hochhaus above 22 m', () => {
    const ctx = deriveContext({ ...officeInput, heightM: 22.5, officeFloorAreaTotalM2: 300 });
    expect(ctx.isSpecialBuilding).toBe(true);
    expect(ctx.findings.map((f) => f.reason).join(' ')).toContain('Hochhaus');
  });
});
