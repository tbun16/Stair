import {
  type CheckResult, type Envelope, type Evaluation, type ProjectContext, type RuleCatalog, type SolverResult,
  type StairDesign, formatNumber, renderPlanSvg, renderSectionSvg, unitOf,
} from '@stair/core';
import { useState } from 'react';

const STATUS: Record<CheckResult['status'], { label: string; cls: string }> = {
  fail: { label: 'nicht erfüllt', cls: 'fail' },
  'missing-input': { label: 'Angabe fehlt', cls: 'missing' },
  pass: { label: 'erfüllt', cls: 'pass' },
  manual: { label: 'manuell prüfen', cls: 'manual' },
};

const LEVEL: Record<string, string> = { 'official-text': 'amtl. Text', secondary: 'Sekundärquelle', unverified: 'ungeprüft' };

export function levelBadge(r: Pick<CheckResult, 'source' | 'verification'>) {
  if (r.source.kind === 'internal') return <span className="badge internal">intern</span>;
  const lv = r.verification.sourceLevel;
  return (
    <span className={`badge ${lv}`} title={r.verification.note ?? ''}>
      {LEVEL[lv]}{r.verification.approvedBy ? ` · frei: ${r.verification.approvedBy}` : ''}
    </span>
  );
}

export function ContextPanel({ ctx }: { ctx: ProjectContext }) {
  return (
    <div className="panel">
      <h3>Einstufung</h3>
      <ul className="findings">
        {ctx.findings.map((f) => <li key={f.label}><b>{f.label}</b><br /><small>{f.reason}</small></li>)}
      </ul>
    </div>
  );
}

export function Verdict({ ev }: { ev: Evaluation }) {
  const failErr = ev.results.filter((r) => r.status === 'fail' && r.severity === 'error').length;
  const failWarn = ev.results.filter((r) => r.status === 'fail' && r.severity !== 'error').length;
  const missing = ev.results.filter((r) => r.status === 'missing-input').length;
  const manual = ev.results.filter((r) => r.status === 'manual').length;
  const cls = !ev.compliant ? 'fail' : !ev.complete ? 'missing' : 'pass';
  const text = !ev.compliant ? 'Nicht erfüllt' : !ev.complete ? 'Unvollständig' : 'Erfüllt';
  return (
    <div className={`verdict ${cls}`}>
      <div className="big">{text}</div>
      <div>
        {failErr} Pflicht verletzt · {failWarn} Hinweise · {missing} Angaben fehlen · {manual} manuell prüfen
        {ev.hasUnverifiedRules && <div className="draft">Entwurfsstand: enthält ungeprüfte bzw. nicht freigegebene Regeln – nicht als Bauvorlage verwenden.</div>}
      </div>
    </div>
  );
}

export function Variants(props: { res: SolverResult; selected: number; onSelect: (i: number) => void }) {
  const { res } = props;
  if (res.options.length === 0) {
    return <p className="warn">Keine zulässige Variante gefunden ({res.rejected} verworfen). Lauflänge, Geschosshöhe oder Laufzahl prüfen.</p>;
  }
  return (
    <div>
      <p className="muted">
        {res.options.length} zulässige Varianten, {res.rejected} verworfen. Konstruktionszuschlag (Grenzwerte inkl. Toleranzen):
        Steigung {res.margin.riserHeight} mm, Auftritt {res.margin.going} mm.
      </p>
      <table className="table compact">
        <thead><tr><th></th><th>Steigungen</th><th>s</th><th>a</th><th>2s+a</th><th>Winkel</th><th>Lauflänge</th></tr></thead>
        <tbody>
          {res.options.slice(0, 10).map((o, i) => (
            <tr key={o.design.id} className={i === props.selected ? 'sel' : ''} onClick={() => props.onSelect(i)}>
              <td><input type="radio" checked={i === props.selected} onChange={() => props.onSelect(i)} aria-label={`Variante ${i + 1}`} /></td>
              <td>{o.design.flights.map((f) => f.risers).join(' + ')}</td>
              <td>{formatNumber(o.metrics.riserHeight.max)} mm</td>
              <td>{formatNumber(o.metrics.going.max)} mm</td>
              <td>{formatNumber(o.metrics.stepLength.max)} mm</td>
              <td>{formatNumber(o.metrics.pitch.max)}°</td>
              <td>{formatNumber(o.metrics.runLength)} mm</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const METRIC_DE: Record<string, string> = {
  riserHeight: 'Steigung', going: 'Auftritt', stepLength: '2s + a', pitch: 'Winkel', clearWidth: 'Breite',
  handrailSides: 'Handläufe', handrailHeight: 'Handlaufhöhe', handrailExtension: 'Handlauf-Verlängerung',
  headroom: 'Durchgangshöhe', guardHeight: 'Umwehrung', guardGap: 'Abstand Umwehrung', guardOpening: 'Öffnungen',
  escapeDistance: 'Rettungsweg', nosing: 'Unterschneidung', totalRiseDeviation: 'Abw. Geschosshöhe', risersPerFlight: 'Stg./Lauf',
  openRiserGap: 'Stufenabstand', landingLength: 'Podestlänge',
};

export function EnvelopeTable({ env }: { env: Envelope }) {
  const rows = Object.entries(env).filter(([k]) => k !== 'totalRiseDeviation');
  const fmt = (k: string, v: number) => `${formatNumber(v)}${unitOf(k) ? ` ${unitOf(k)}` : ''}`;
  return (
    <table className="table compact">
      <thead><tr><th>Größe</th><th>min</th><th>max</th><th>maßgebende Regel</th></tr></thead>
      <tbody>
        {rows.map(([k, b]) => (
          <tr key={k}>
            <td>{METRIC_DE[k] ?? k}</td>
            <td>{b.min ? fmt(k, b.min.value) : '–'}</td>
            <td>{b.max ? fmt(k, b.max.value) : '–'}</td>
            <td><small>{[b.min?.ruleId, b.max?.ruleId].filter((x, i, a) => x && a.indexOf(x) === i).join(', ')}</small></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ChecksTable({ ev }: { ev: Evaluation }) {
  const [filter, setFilter] = useState<'all' | 'open'>('open');
  const order = { fail: 0, 'missing-input': 1, manual: 2, pass: 3 } as const;
  const rows = [...ev.results]
    .filter((r) => filter === 'all' || r.status !== 'pass')
    .sort((a, b) => order[a.status] - order[b.status] || (a.severity === 'error' ? -1 : 1));
  return (
    <div>
      <div className="filters">
        <label><input type="radio" checked={filter === 'open'} onChange={() => setFilter('open')} /> offene Punkte</label>
        <label><input type="radio" checked={filter === 'all'} onChange={() => setFilter('all')} /> alle Prüfungen ({ev.results.length})</label>
      </div>
      <table className="table">
        <thead><tr><th>Status</th><th>Prüfung</th><th>Ist</th><th>Grenzwert</th><th>Quelle</th><th>Prüfstand</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.ruleId}>
              <td><span className={`status ${STATUS[r.status].cls}`}>{STATUS[r.status].label}</span>{r.severity !== 'error' && <small> ({r.severity === 'warning' ? 'Hinweis' : 'Info'})</small>}</td>
              <td>
                {r.title}
                {(r.status === 'fail' || r.status === 'manual' || r.status === 'missing-input') && <div className="msg">{r.status === 'missing-input' ? `Angabe fehlt: ${(r.missing ?? []).map((m) => METRIC_DE[m] ?? m).join(', ')}` : r.message}</div>}
              </td>
              <td>{r.actual ?? ''}</td>
              <td>{r.limit ?? ''}</td>
              <td><small>{r.source.doc} {r.source.clause}</small></td>
              <td>{levelBadge(r)}</td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={6} className="muted">Keine offenen Punkte.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export function Drawings({ design }: { design: StairDesign }) {
  return (
    <div className="drawings">
      <figure>
        <figcaption>Grundriss</figcaption>
        <div className="svg" dangerouslySetInnerHTML={{ __html: renderPlanSvg(design) }} />
      </figure>
      <figure>
        <figcaption>Schnitt (abgewickelt)</figcaption>
        <div className="svg" dangerouslySetInnerHTML={{ __html: renderSectionSvg(design) }} />
      </figure>
    </div>
  );
}

export function RulesView({ catalog }: { catalog: RuleCatalog }) {
  const [level, setLevel] = useState<string>('all');
  const rules = catalog.rules.filter((r) => level === 'all' || (r.source.kind !== 'internal' && r.verification.sourceLevel === level));
  const count = (lv: string) => catalog.rules.filter((r) => r.source.kind !== 'internal' && r.verification.sourceLevel === lv).length;
  const approved = catalog.rules.filter((r) => r.verification.approvedBy).length;
  return (
    <div>
      <p>
        Regelkatalog <b>{catalog.id} v{catalog.version}</b>: {count('official-text')} gegen amtlichen Text geprüft,{' '}
        {count('secondary')} aus Sekundärquellen, {count('unverified')} ungeprüft. <b>{approved} freigegeben.</b>
      </p>
      <p className="muted">
        Freigabe durch den Regelverantwortlichen: nach Abgleich mit dem amtlichen Text Initialen und Datum in
        <code> rules/bw-office.yaml</code> eintragen (oder Claude mitteilen). Anleitung: docs/rules/VERIFICATION.md.
      </p>
      <div className="filters">
        {[['all', 'alle'], ['official-text', 'amtl. Text'], ['secondary', 'Sekundärquelle'], ['unverified', 'ungeprüft']].map(([v, l]) => (
          <label key={v}><input type="radio" checked={level === v} onChange={() => setLevel(v!)} /> {l}</label>
        ))}
      </div>
      <table className="table">
        <thead><tr><th>Regel</th><th>Quelle</th><th>Prüfung</th><th>Prüfstand</th><th>Hinweis</th></tr></thead>
        <tbody>
          {rules.map((r) => {
            const c = r.check;
            const what = c.type === 'manual' ? 'manuell' : c.type === 'equals' ? `${METRIC_DE[c.metric] ?? c.metric} = ${String(c.value)}`
              : `${METRIC_DE[c.metric] ?? c.metric} ${c.min !== undefined ? `≥ ${formatNumber(c.min)}` : ''}${c.min !== undefined && c.max !== undefined ? ', ' : ''}${c.max !== undefined ? `≤ ${formatNumber(c.max)}` : ''}`;
            return (
              <tr key={r.id}>
                <td>{r.title}<br /><small className="muted">{r.id}</small></td>
                <td><small>{r.source.doc} {r.source.clause}<br />{r.source.edition}</small></td>
                <td><small>{what}</small></td>
                <td>{levelBadge(r)}</td>
                <td><small>{r.verification.note ?? ''}</small></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
