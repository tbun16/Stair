/**
 * Prints the rule catalogue as a markdown table (verification overview).
 *   pnpm rules:table > docs/rules/RULES.md
 */
import { DEFAULT_CATALOG_PATH, loadCatalog } from '@stair/core/node';

const cat = loadCatalog(DEFAULT_CATALOG_PATH);
const level = { 'official-text': 'amtl. Text geprüft', secondary: 'Sekundärquelle', unverified: 'UNGEPRÜFT' } as const;
const esc = (s: string) => s.replace(/\|/g, '\\|');

const lines = [
  `# Regelkatalog ${cat.id} v${cat.version}`,
  '',
  `_${cat.description}_`,
  '',
  'Automatisch erzeugt mit `pnpm rules:table`. Nicht von Hand bearbeiten – Quelle ist `rules/bw-office.yaml`.',
  '',
];
const counts = { 'official-text': 0, secondary: 0, unverified: 0 };
for (const r of cat.rules) if (r.source.kind !== 'internal') counts[r.verification.sourceLevel]++;
const approved = cat.rules.filter((r) => r.verification.approvedBy).length;
lines.push(
  `Stand: ${counts['official-text']} Regeln gegen amtlichen Text geprüft, ${counts.secondary} aus Sekundärquellen, ${counts.unverified} ungeprüft; ${approved} vom Regelverantwortlichen freigegeben.`,
  '',
  '| Regel | Titel | Quelle | Art | Prüfstand | Freigabe | Hinweis |',
  '|---|---|---|---|---|---|---|',
);
for (const r of cat.rules) {
  const sev = { error: 'Pflicht', warning: 'Hinweis', info: 'Info' }[r.severity];
  const appr = r.verification.approvedBy ? `${r.verification.approvedBy} (${r.verification.approvedOn})` : '–';
  lines.push(`| \`${r.id}\` | ${esc(r.title)} | ${esc(`${r.source.doc} ${r.source.clause}`)} | ${sev} | ${r.source.kind === 'internal' ? 'intern' : level[r.verification.sourceLevel]} | ${appr} | ${esc(r.verification.note ?? '')} |`);
}
process.stdout.write(lines.join('\n') + '\n');
