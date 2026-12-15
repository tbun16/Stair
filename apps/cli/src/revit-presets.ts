/**
 * Revit 2025, level L1 (no add-in): stair-type presets and a shared parameter file,
 * derived from the rule envelope so they stay in sync with the rule catalogue.
 *   pnpm revit:presets
 * Writes docs/revit/STAIR-TYPES.md and revit/Treppennachweis_SharedParameters.txt
 */
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  type Envelope, type ProjectInput, type RuleCatalog, type StairRole, computeEnvelope, deriveContext, formatNumber,
  toleranceGoverned,
} from '@stair/core';
import { DEFAULT_CATALOG_PATH, loadCatalog } from '@stair/core/node';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const catalog = loadCatalog(DEFAULT_CATALOG_PATH);

/** Typical BW office: workplace, barrier-free, building class 4. Only role and occupancy vary per type. */
const office: ProjectInput = {
  state: 'DE-BW', referenceDate: new Date().toISOString().slice(0, 10), use: 'office', heightM: 10.8, freestanding: true,
  unitAreasM2: [380, 380, 380], officeFloorAreaTotalM2: 1140, largestStoreyAreaM2: 380, isWorkplace: true, childrenUnder6Expected: false,
};
const ctx = deriveContext(office);

interface TypeSpec { name: string; role: StairRole; occupants?: number; use: string }
const TYPES: TypeSpec[] = [
  { name: 'BW-Buero_notwendig_B1000', role: 'required', occupants: 20, use: 'Notwendige Treppe, bis 20 Personen auf dem Fluchtweg' },
  { name: 'BW-Buero_notwendig_B1200', role: 'required', occupants: 200, use: 'Notwendige Treppe, 21–200 Personen auf dem Fluchtweg' },
  { name: 'BW-Buero_nicht-notwendig', role: 'additional', use: 'Zusätzliche (nicht notwendige) Treppe, z. B. interne Verbindung' },
];

interface Preset { spec: TypeSpec; maxRiser: number; minTread: number; minWidth: number; maxTread?: number; rules: string[] }

function preset(cat: RuleCatalog, env: Envelope, spec: TypeSpec): Preset {
  const marginS = toleranceGoverned(cat, env, 'riserHeight') ? cat.tolerances.riserHeight : 0;
  const marginA = toleranceGoverned(cat, env, 'going') ? cat.tolerances.going : 0;
  const need = (v: number | undefined, what: string) => { if (v === undefined) throw new Error(`no ${what} bound`); return v; };
  return {
    spec,
    maxRiser: need(env.riserHeight?.max?.value, 'riser max') - marginS,
    minTread: need(env.going?.min?.value, 'going min') + marginA,
    maxTread: env.going?.max ? env.going.max.value - marginA : undefined,
    minWidth: need(env.clearWidth?.min?.value, 'width min'),
    rules: [env.riserHeight?.max?.ruleId, env.going?.min?.ruleId, env.going?.max?.ruleId, env.clearWidth?.min?.ruleId]
      .filter((x, i, a): x is string => !!x && a.indexOf(x) === i),
  };
}

const presets = TYPES.map((spec) => {
  // Occupancy decides the ASR A2.3 width band.
  const env = computeEnvelope(catalog, ctx, spec.role, spec.occupants === undefined ? undefined : { occupantsServed: spec.occupants });
  return preset(catalog, env, spec);
});
const step = computeEnvelope(catalog, ctx, 'required').stepLength;

// ------------------------------------------------------------------ markdown
const mm = (v: number) => `${formatNumber(v)} mm`;
const md: string[] = [
  '# Revit 2025 – Treppentypen für Bürogebäude in BW (Stufe L1)',
  '',
  `Automatisch erzeugt aus Regelwerk **${catalog.id} v${catalog.version}** mit \`pnpm revit:presets\` – nicht von Hand bearbeiten.`,
  'Werte = wirksamer Rahmen der Regeln **abzüglich Konstruktionszuschlag** (Grenzwerte der ASR A1.8 gelten inkl. Toleranzen).',
  '',
  '> Die Werte stützen sich teilweise auf noch nicht freigegebene Regeln (siehe docs/rules/RULES.md). Revit prüft nur einen Teil:',
  '> maximaler Auftritt (ASR 32 cm), Steigungswinkel, Handläufe, Umwehrung, Brandschutz usw. prüft nur das Treppen-Tool.',
  '',
  '## Typen (Systemfamilie „Fertigteiltreppe“ / Precast Stair)',
  '',
  '| Typname | Einsatz | Maximale Setzstufenhöhe | Minimale Auftrittstiefe | Minimale Laufbreite | nur im Tool geprüft | maßgebende Regeln |',
  '|---|---|---|---|---|---|---|',
  ...presets.map((p) => `| \`${p.spec.name}\` | ${p.spec.use} | ${mm(p.maxRiser)} | ${mm(p.minTread)} | ${mm(p.minWidth)} | ${p.maxTread ? `Auftritt ≤ ${mm(p.maxTread)}` : '–'} | ${p.rules.join(', ')} |`),
  '',
  '**Berechnungsregeln → Treppenrechner** (für alle Typen):',
  '',
  '| Einstellung | Wert |',
  '|---|---|',
  '| Treppenrechner für Steigungsberechnung verwenden | ja |',
  '| Berechnung | 1 × Auftrittstiefe + 2 × Setzstufenhöhe |',
  `| Zielergebnis | ${mm(630)} |`,
  `| Maximales Ergebnis | ${mm(step?.max?.value ?? 650)} |`,
  `| Minimales Ergebnis | ${mm(step?.min?.value ?? 590)} |`,
  '',
  '_Parameterbezeichnungen der deutschen Oberfläche bitte am Bildschirm abgleichen (englisch: Maximum Riser Height, Minimum Tread Depth, Minimum Run Width, Calculation Rules / Stair Calculator)._',
  '',
  '## Einrichtung in Revit 2025 (einmalig, dann in der Bürovorlage .rte speichern)',
  '',
  '1. **Gemeinsame Parameter:** Verwalten → Gemeinsam genutzte Parameter → Datei `revit/Treppennachweis_SharedParameters.txt` wählen.',
  '2. **Projektparameter:** Verwalten → Projektparameter → die `TN_*`-Parameter als **Exemplarparameter** der Kategorie **Treppen** hinzufügen (Gruppe z. B. „Identitätsdaten“).',
  '3. **Treppentypen:** Treppe → Systemfamilie „Fertigteiltreppe“ → Typ duplizieren → Namen und Werte aus der Tabelle oben eintragen.',
  '4. **Bauteilliste Treppen** mit: Tatsächliche Anzahl Setzstufen, Tatsächliche Setzstufenhöhe, Tatsächliche Auftrittstiefe, Typ, `TN_Status`, `TN_Steigungsverhaeltnis`, `TN_Regelwerk`.',
  '5. **Beschriftung:** Treppen-Beschriftung mit `TN_Steigungsverhaeltnis` (z. B. „20 Stg. 18/27“).',
  '',
  'Bis zum Add-in (Stufe L3) werden die `TN_*`-Werte aus dem Treppennachweis von Hand übertragen.',
  '',
  '## Gemeinsame Parameter (Gruppe „Treppennachweis“)',
  '',
];

interface Param { name: string; type: 'TEXT' | 'YESNO'; desc: string }
const PARAMS: Param[] = [
  { name: 'TN_Status', type: 'TEXT', desc: 'Ergebnis Treppennachweis: erfuellt / nicht erfuellt / unvollstaendig' },
  { name: 'TN_Entwurfsstand', type: 'YESNO', desc: 'Ja = Nachweis stuetzt sich auf nicht freigegebene Regeln' },
  { name: 'TN_Steigungsverhaeltnis', type: 'TEXT', desc: 'z. B. 20 Stg. 18/27' },
  { name: 'TN_Funktion', type: 'TEXT', desc: 'notwendig / nicht notwendig' },
  { name: 'TN_Regelwerk', type: 'TEXT', desc: 'Regelkatalog und Version, z. B. bw-office v0.1.0' },
  { name: 'TN_Stichtag', type: 'TEXT', desc: 'Stichtag der Rechtslage (JJJJ-MM-TT)' },
  { name: 'TN_Pruefdatum', type: 'TEXT', desc: 'Datum der Pruefung (JJJJ-MM-TT)' },
  { name: 'TN_Hinweise', type: 'TEXT', desc: 'Offene Punkte / Abweichungen' },
];
md.push('| Parameter | Typ | Bedeutung |', '|---|---|---|', ...PARAMS.map((p) => `| \`${p.name}\` | ${p.type === 'TEXT' ? 'Text' : 'Ja/Nein'} | ${p.desc} |`), '');

// ------------------------------------------------------- shared parameter file
/** Stable GUID per parameter name (name-based, so re-generating never breaks existing projects). */
function guid(name: string): string {
  const h = createHash('sha1').update(`stair-tool/revit/${name}`).digest('hex');
  const v = ((parseInt(h[16]!, 16) & 0x3) | 0x8).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${v}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
// ASCII only + CRLF: Revit reads this safely regardless of the file encoding it expects.
const sp = [
  '# This is a Revit shared parameter file.',
  '# Do not edit manually.',
  '*META\tVERSION\tMINVERSION',
  'META\t2\t1',
  '*GROUP\tID\tNAME',
  'GROUP\t1\tTreppennachweis',
  '*PARAM\tGUID\tNAME\tDATATYPE\tDATACATEGORY\tGROUP\tVISIBLE\tDESCRIPTION\tUSERMODIFIABLE\tHIDEWHENNOVALUE',
  ...PARAMS.map((p) => `PARAM\t${guid(p.name)}\t${p.name}\t${p.type}\t\t1\t1\t${p.desc}\t1\t0`),
].join('\r\n') + '\r\n';
if (!/^[\x00-\x7F]*$/.test(sp)) throw new Error('shared parameter file must be ASCII');

mkdirSync(`${root}docs/revit`, { recursive: true });
mkdirSync(`${root}revit`, { recursive: true });
writeFileSync(`${root}docs/revit/STAIR-TYPES.md`, md.join('\n'));
writeFileSync(`${root}revit/Treppennachweis_SharedParameters.txt`, sp);
process.stderr.write(`Geschrieben: docs/revit/STAIR-TYPES.md, revit/Treppennachweis_SharedParameters.txt\n`);
for (const p of presets) process.stderr.write(`  ${p.spec.name}: s ≤ ${p.maxRiser}, a ≥ ${p.minTread}, b ≥ ${p.minWidth}\n`);
