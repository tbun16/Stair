import type { BuildingClass, Finding, ProjectContext, ProjectInput } from './types.js';

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2 });

/** Gebäudeklasse nach § 2 Abs. 4 Satz 1 LBO BW (Neufassung 16.03.2026). */
export function deriveBuildingClass(input: ProjectInput): { buildingClass: BuildingClass; reason: string } {
  const h = input.heightM;
  const units = input.unitAreasM2;
  const total = units.reduce((a, b) => a + b, 0);
  const small = units.length <= 2 && total <= 400;

  if (h <= 7 && small) {
    return input.freestanding
      ? { buildingClass: 1, reason: `Höhe ${fmt(h)} m ≤ 7 m, freistehend, ≤ 2 Nutzungseinheiten mit zusammen ${fmt(total)} m² ≤ 400 m² (§ 2 Abs. 4 Nr. 1 LBO)` }
      : { buildingClass: 2, reason: `Höhe ${fmt(h)} m ≤ 7 m, ≤ 2 Nutzungseinheiten mit zusammen ${fmt(total)} m² ≤ 400 m² (§ 2 Abs. 4 Nr. 2 LBO)` };
  }
  if (h <= 7) {
    return { buildingClass: 3, reason: `Höhe ${fmt(h)} m ≤ 7 m, aber nicht GK 1/2 (§ 2 Abs. 4 Nr. 3 LBO)` };
  }
  if (h <= 13 && units.every((a) => a <= 400)) {
    return { buildingClass: 4, reason: `Höhe ${fmt(h)} m ≤ 13 m und jede Nutzungseinheit ≤ 400 m² (§ 2 Abs. 4 Nr. 4 LBO)` };
  }
  const why = h > 13 ? `Höhe ${fmt(h)} m > 13 m` : `eine Nutzungseinheit > 400 m² (größte: ${fmt(Math.max(...units))} m²)`;
  return { buildingClass: 5, reason: `${why} (§ 2 Abs. 4 Nr. 5 LBO)` };
}

/** Derive the legal context the rule engine works with. */
export function deriveContext(input: ProjectInput): ProjectContext {
  if (input.state !== 'DE-BW') throw new Error(`Unsupported state ${input.state}`);
  if (input.unitAreasM2.length === 0) throw new Error('At least one Nutzungseinheit required');

  const findings: Finding[] = [];
  const { buildingClass, reason } = deriveBuildingClass(input);
  findings.push({ label: `Gebäudeklasse ${buildingClass}`, reason });

  const special: string[] = [];
  if (input.heightM > 22) special.push(`Hochhaus: Höhe ${fmt(input.heightM)} m > 22 m (§ 38 Abs. 2 Nr. 1 LBO)`);
  if (input.use === 'office' && input.officeFloorAreaTotalM2 > 400) {
    special.push(`Büro- und Verwaltungsgebäude mit ${fmt(input.officeFloorAreaTotalM2)} m² > 400 m² Grundfläche insgesamt (§ 38 Abs. 2 Nr. 4 LBO)`);
  }
  if (input.largestStoreyAreaM2 > 1600) {
    special.push(`Größtes Geschoss ${fmt(input.largestStoreyAreaM2)} m² > 1600 m² (§ 38 Abs. 2 Nr. 20 LBO)`);
  }
  const isSpecialBuilding = special.length > 0;
  findings.push(
    isSpecialBuilding
      ? { label: 'Sonderbau', reason: special.join('; ') }
      : { label: 'Kein Sonderbau (nach den erfassten Kriterien)', reason: 'Keiner der erfassten Tatbestände des § 38 Abs. 2 LBO erfüllt' },
  );

  const accessibilityRequired = input.use === 'office';
  if (accessibilityRequired) {
    findings.push({
      label: 'Barrierefreiheit erforderlich',
      reason: 'Bürogebäude (§ 39 Abs. 2 Nr. 14 LBO); technische Umsetzung nach DIN 18040-1 über VwV TB BW (Umfang prüfen)',
    });
  }
  if (input.isWorkplace) {
    findings.push({ label: 'Arbeitsstätte', reason: 'ArbStättV mit ASR A1.8 (Verkehrswege) und ASR A2.3 (Fluchtwege) anzuwenden' });
  }

  return { input, buildingClass, isSpecialBuilding, accessibilityRequired, findings };
}
