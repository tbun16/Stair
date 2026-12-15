import { formatNumber, unitOf } from './engine.js';
import type { CheckResult, Envelope, Evaluation, Metrics, ProjectContext, RuleCatalog, StairDesign } from './types.js';

const METRIC_LABELS: Record<string, string> = {
  riserHeight: 'Steigung s',
  going: 'Auftritt a',
  stepLength: 'Schrittmaß 2s + a',
  pitch: 'Steigungswinkel',
  clearWidth: 'Nutzbare Breite',
  risersPerFlight: 'Steigungen je Lauf',
  totalRisers: 'Steigungen gesamt',
  totalRiseDeviation: 'Abweichung Geschosshöhe',
  runLength: 'Lauflänge (abgewickelt)',
  landingLength: 'Podestlänge',
  nosing: 'Unterschneidung',
  openRiserGap: 'Lichter Stufenabstand',
  headroom: 'Lichte Durchgangshöhe',
  handrailSides: 'Handläufe (Seiten)',
  handrailHeight: 'Handlaufhöhe',
  handrailExtension: 'Handlauf-Verlängerung',
  guardHeight: 'Umwehrungshöhe',
  guardOpening: 'Öffnungen in der Umwehrung',
  guardGap: 'Abstand Umwehrung',
  escapeDistance: 'Rettungsweglänge',
};

const STATUS_LABEL: Record<string, string> = {
  pass: 'erfüllt',
  fail: 'NICHT erfüllt',
  manual: 'manuell prüfen',
  'missing-input': 'Angabe fehlt',
};

const SEVERITY_LABEL: Record<string, string> = { error: 'Pflicht', warning: 'Hinweis', info: 'Info' };

function label(metric: string): string {
  return METRIC_LABELS[metric] ?? metric;
}

function withUnit(metric: string, n: number): string {
  const u = unitOf(metric);
  return u ? `${formatNumber(n)} ${u}` : formatNumber(n);
}

function verificationText(r: CheckResult): string {
  const level = { 'official-text': 'amtl. Text', secondary: 'Sekundärquelle', unverified: 'UNGEPRÜFT' }[r.verification.sourceLevel];
  if (r.source.kind === 'internal') return 'intern';
  const approval = r.verification.approvedBy ? `frei: ${r.verification.approvedBy}` : 'nicht freigegeben';
  return `${level}, ${approval}`;
}

function cell(s: string | undefined): string {
  return (s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

function sourceText(r: CheckResult): string {
  return `${r.source.doc} ${r.source.clause}`;
}

export interface ReportInput {
  projectName: string;
  catalog: RuleCatalog;
  ctx: ProjectContext;
  design: StairDesign;
  metrics: Metrics;
  evaluation: Evaluation;
  envelope: Envelope;
}

/** German markdown compliance report (Treppennachweis) for one stair. */
export function renderReport(i: ReportInput): string {
  const { ctx, design: d, metrics: m, evaluation: ev } = i;
  const out: string[] = [];
  const push = (...lines: string[]) => out.push(...lines);

  push(`# Treppennachweis – ${d.name}`, '');
  push(`| | |`, `|---|---|`);
  push(`| Projekt | ${cell(i.projectName)} |`);
  push(`| Treppe | ${cell(d.name)} (${d.role === 'required' ? 'notwendige Treppe' : 'nicht notwendige Treppe'}) |`);
  push(`| Bundesland | Baden-Württemberg |`);
  push(`| Stichtag | ${ctx.input.referenceDate} |`);
  push(`| Regelwerk | ${i.catalog.id} v${i.catalog.version} |`, '');

  if (ev.hasUnverifiedRules) {
    push(
      '> **Achtung – Entwurfsstand.** Dieser Nachweis stützt sich auch auf Regeln, die noch nicht gegen den amtlichen',
      '> Text geprüft oder vom Regelverantwortlichen des Büros freigegeben sind (Spalte „Prüfstand“).',
      '> Nicht als Bauvorlage verwenden, bevor diese Regeln geprüft und freigegeben sind.',
      '',
    );
  }

  push('## 1. Einstufung', '');
  for (const f of ctx.findings) push(`- **${f.label}** – ${f.reason}`);
  push('');

  push('## 2. Geometrie', '');
  push('| Größe | Wert |', '|---|---|');
  push(`| Geschosshöhe (FFB–FFB) | ${formatNumber(d.floorToFloor)} mm |`);
  push(`| Läufe / Steigungen | ${d.flights.length} Läufe, ${d.flights.map((f) => f.risers).join(' + ')} = ${m.totalRisers} Steigungen |`);
  for (const key of ['riserHeight', 'going', 'stepLength', 'pitch', 'clearWidth', 'landingLength'] as const) {
    const v = m[key];
    if (v) push(`| ${label(key)} | ${v.min === v.max ? withUnit(key, v.min) : `${withUnit(key, v.min)} – ${withUnit(key, v.max)}`} |`);
  }
  push(`| ${label('runLength')} | ${withUnit('runLength', m.runLength)} |`, '');

  push('## 3. Maßgebende Grenzwerte (wirksamer Rahmen)', '');
  push('Engste Grenze aller hier anwendbaren Pflichtregeln und die Regel, die sie setzt:', '');
  push('| Größe | Minimum | maßgebend | Maximum | maßgebend |', '|---|---|---|---|---|');
  for (const [metric, b] of Object.entries(i.envelope)) {
    push(`| ${label(metric)} | ${b.min ? withUnit(metric, b.min.value) : '–'} | ${b.min?.ruleId ?? ''} | ${b.max ? withUnit(metric, b.max.value) : '–'} | ${b.max?.ruleId ?? ''} |`);
  }
  push('');

  const count = (st: string, sev?: string) => ev.results.filter((r) => r.status === st && (!sev || r.severity === sev)).length;
  push('## 4. Ergebnis', '');
  const verdict = !ev.compliant ? '**Nicht erfüllt** – mindestens eine Pflichtanforderung ist verletzt.'
    : !ev.complete ? '**Unvollständig** – keine Verletzung gefunden, aber Angaben fehlen.'
    : '**Erfüllt** – alle prüfbaren Pflichtanforderungen eingehalten (manuelle Punkte siehe Checkliste).';
  push(verdict, '');
  push(`- erfüllt: ${count('pass')}`);
  push(`- nicht erfüllt: ${count('fail', 'error')} Pflicht, ${count('fail', 'warning')} Hinweis`);
  push(`- Angabe fehlt: ${count('missing-input')}`);
  push(`- manuell prüfen: ${count('manual')}`);
  push(`- nicht anwendbar: ${ev.notApplicable.length}${ev.notValidAtDate.length ? `, zum Stichtag nicht gültig: ${ev.notValidAtDate.length}` : ''}`, '');

  push('## 5. Prüfungen', '');
  push('| Status | Art | Prüfung | Ist | Grenzwert | Quelle | Prüfstand |', '|---|---|---|---|---|---|---|');
  const order = { fail: 0, 'missing-input': 1, pass: 2, manual: 3 } as const;
  const checks = ev.results.filter((r) => r.status !== 'manual').sort((x, y) => order[x.status] - order[y.status]);
  for (const r of checks) {
    push(`| ${STATUS_LABEL[r.status]} | ${SEVERITY_LABEL[r.severity]} | ${cell(r.title)} | ${cell(r.actual)} | ${cell(r.limit)} | ${cell(sourceText(r))} | ${verificationText(r)} |`);
  }
  push('');

  const failed = ev.results.filter((r) => r.status === 'fail');
  if (failed.length) {
    push('### Abweichungen', '');
    for (const r of failed) push(`- **${r.title}** (${sourceText(r)}): ${r.message} Ist: ${r.actual}, gefordert: ${r.limit}.`);
    push('', 'Bei Abweichungen von technischen Bauvorschriften: Abweichung nach § 56 Abs. 1 LBO BW nur, wenn dem Zweck der Vorschrift nachweislich auf andere Weise entsprochen wird.', '');
  }

  const missing = ev.results.filter((r) => r.status === 'missing-input');
  if (missing.length) {
    push('## 6. Fehlende Angaben', '');
    for (const r of missing) push(`- ${r.title}: ${(r.missing ?? []).map(label).join(', ')} angeben`);
    push('');
  }

  const manual = ev.results.filter((r) => r.status === 'manual');
  if (manual.length) {
    push('## 7. Checkliste (manuell)', '');
    for (const r of manual) push(`- [ ] ${r.message} _(${sourceText(r)}; ${verificationText(r)})_`);
    push('');
  }

  push('---', '');
  push('_Planungshilfe. Die Verantwortung für den Nachweis liegt beim Entwurfsverfasser. DIN-Werte sind ohne Normtext',
    'nicht geprüft; Werte und Fundstellen vor Verwendung gegen die amtlichen Texte abgleichen._');
  return out.join('\n') + '\n';
}
