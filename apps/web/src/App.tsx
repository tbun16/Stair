import {
  type Evaluation, type Metrics, type SolverResult, type StairDesign, buildDesign, computeEnvelope, computeMetrics,
  deriveContext, evaluate, renderPlanSvg, renderReport, renderSectionSvg, solve,
} from '@stair/core';
import { marked } from 'marked';
import { useEffect, useMemo, useRef, useState } from 'react';
import { catalog } from './catalog';
import { Num, ProjectForm, Section, StairForm } from './forms';
import { type ProjectFile, defaultProject, download, loadLocal, parseProjectFile, saveLocal, solverInput } from './model';
import { ChecksTable, ContextPanel, Drawings, EnvelopeTable, RulesView, Variants, Verdict } from './views';

type Tab = 'design' | 'report' | 'rules';

interface Computed {
  res?: SolverResult;
  design: StairDesign;
  metrics: Metrics;
  evaluation: Evaluation;
}

/** Inside a sandboxed frame (e.g. a hosted preview) printing and downloads are blocked: offer copying instead. */
const EMBEDDED = (() => { try { return window.self !== window.top; } catch { return true; } })();

export function App() {
  const [file, setFile] = useState<ProjectFile>(() => loadLocal() ?? defaultProject());
  const [tab, setTab] = useState<Tab>('design');
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmNew, setConfirmNew] = useState(false);
  const copy = (text: string, what: string) => {
    navigator.clipboard.writeText(text).then(
      () => setNotice(`${what} in die Zwischenablage kopiert.`),
      () => setNotice('Kopieren nicht möglich – Browser erlaubt keinen Zugriff auf die Zwischenablage.'),
    );
  };
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => saveLocal(file), [file]);

  const stair = file.stair;
  const setStair = (s: ProjectFile['stair']) => setFile({ ...file, stair: s });

  const ctxResult = useMemo(() => {
    try { return { ctx: deriveContext(file.project) }; } catch (e) { return { error: (e as Error).message }; }
  }, [file.project]);

  const computed = useMemo((): Computed | { error: string; res?: SolverResult } => {
    if (!('ctx' in ctxResult) || !ctxResult.ctx) return { error: ctxResult.error ?? 'Projektangaben unvollständig' };
    const ctx = ctxResult.ctx;
    try {
      const input = solverInput(stair);
      let res: SolverResult | undefined;
      let design: StairDesign;
      if (stair.geometryMode === 'solver') {
        res = solve(catalog, ctx, input);
        const pick = res.options[stair.selectedOption] ?? res.options[0];
        if (!pick) return { error: 'Keine zulässige Variante – Eingaben (Lauflänge, Geschosshöhe, Laufzahl) prüfen oder eigene Geometrie eingeben.', res };
        design = pick.design;
      } else {
        design = buildDesign(input, stair.manualRisers, stair.manualGoing);
      }
      design = { ...design, name: `${stair.name} – ${design.name}` };
      const metrics = computeMetrics(design);
      return { res, design, metrics, evaluation: evaluate(catalog, ctx, design, metrics) };
    } catch (e) {
      return { error: (e as Error).message };
    }
  }, [ctxResult, stair]);

  const ctx = 'ctx' in ctxResult ? ctxResult.ctx : undefined;
  const ok = !('error' in computed) ? computed : undefined;
  const envelope = ok && ctx ? computeEnvelope(catalog, ctx, stair.role, ok.metrics) : {};
  const reportMd = ok && ctx
    ? renderReport({ projectName: file.projectName, catalog, ctx, design: ok.design, metrics: ok.metrics, evaluation: ok.evaluation, envelope })
    : '';

  const loadFile = async (f: File) => {
    try { setFile(parseProjectFile(await f.text())); setNotice(`Projekt „${f.name}“ geladen.`); }
    catch (e) { setNotice(`Datei konnte nicht geladen werden: ${(e as Error).message}`); }
  };
  const safeName = (file.projectName || 'projekt').replace(/[^\wäöüÄÖÜß-]+/g, '_');

  return (
    <div className="app">
      <header className="no-print">
        <div className="brand">Treppennachweis <span>BW · Bürogebäude · Regelwerk {catalog.version}</span></div>
        <nav>
          <button className={tab === 'design' ? 'on' : ''} onClick={() => setTab('design')}>Entwurf &amp; Prüfung</button>
          <button className={tab === 'report' ? 'on' : ''} onClick={() => setTab('report')}>Bericht</button>
          <button className={tab === 'rules' ? 'on' : ''} onClick={() => setTab('rules')}>Regelkatalog</button>
        </nav>
        <div className="actions">
          {confirmNew ? (
            <span className="confirm">Eingaben verwerfen?
              <button onClick={() => { setFile(defaultProject()); setConfirmNew(false); setNotice('Neues Projekt mit Beispielwerten.'); }}>Ja, neu</button>
              <button onClick={() => setConfirmNew(false)}>Abbrechen</button>
            </span>
          ) : <button onClick={() => setConfirmNew(true)}>Neu</button>}
          <button onClick={() => fileInput.current?.click()}>Öffnen…</button>
          {EMBEDDED
            ? <button onClick={() => copy(JSON.stringify(file, null, 2), 'Projektdatei (JSON)')}>Projekt kopieren</button>
            : <button onClick={() => download(`${safeName}.treppe.json`, JSON.stringify(file, null, 2), 'application/json')}>Speichern</button>}
          <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void loadFile(f); e.target.value = ''; }} />
        </div>
      </header>
      {notice && <div className="notice no-print" role="status">{notice}<button onClick={() => setNotice(null)} aria-label="Hinweis schließen">×</button></div>}

      {tab === 'design' && (
        <main className="design">
          <aside className="inputs no-print">
            <ProjectForm name={file.projectName} onName={(v) => setFile({ ...file, projectName: v })} project={file.project} onChange={(p) => setFile({ ...file, project: p })} />
            <StairForm stair={stair} onChange={setStair} />
          </aside>
          <section className="output">
            {ctx && <ContextPanel ctx={ctx} />}
            {'error' in ctxResult && <p className="warn">{ctxResult.error}</p>}
            <div className="panel">
              <h3>Steigungsverhältnis</h3>
              <div className="filters">
                <label><input type="radio" checked={stair.geometryMode === 'solver'} onChange={() => setStair({ ...stair, geometryMode: 'solver' })} /> Vorschläge</label>
                <label><input type="radio" checked={stair.geometryMode === 'manual'} onChange={() => setStair({ ...stair, geometryMode: 'manual' })} /> eigene Geometrie prüfen</label>
              </div>
              {stair.geometryMode === 'solver' && 'res' in computed && computed.res && (
                <Variants res={computed.res} selected={stair.selectedOption} onSelect={(i) => setStair({ ...stair, selectedOption: i })} />
              )}
              {stair.geometryMode === 'manual' && (
                <div className="grid">
                  <Num label="Steigungen gesamt" value={stair.manualRisers} onChange={(v) => setStair({ ...stair, manualRisers: Math.max(1, Math.round(v ?? 1)) })} />
                  <Num label="Auftritt a" unit="mm" value={stair.manualGoing} onChange={(v) => setStair({ ...stair, manualGoing: v ?? 0 })} />
                  <p className="muted">Steigung s = Geschosshöhe / Steigungen{stair.manualRisers > 0 ? ` = ${(stair.floorToFloor / stair.manualRisers).toFixed(1).replace('.', ',')} mm` : ''}</p>
                </div>
              )}
            </div>
            {'error' in computed && <p className="warn">{computed.error}</p>}
            {ok && (
              <>
                <Verdict ev={ok.evaluation} />
                <div className="panel"><h3>{ok.design.name}</h3><Drawings design={ok.design} /></div>
                <div className="panel"><h3>Prüfungen</h3><ChecksTable ev={ok.evaluation} /></div>
                <Section title="Maßgebende Grenzwerte (wirksamer Rahmen)" open={false}><EnvelopeTable env={envelope} /></Section>
              </>
            )}
          </section>
        </main>
      )}

      {tab === 'report' && (
        <main className="report">
          <div className="no-print toolbar">
            {EMBEDDED ? (
              <>
                <button onClick={() => copy(reportMd, 'Bericht (Markdown)')} disabled={!ok}>Bericht kopieren</button>
                <span className="muted">Drucken/PDF und Downloads sind in dieser eingebetteten Vorschau gesperrt – in der installierten Version verfügbar.</span>
              </>
            ) : (
              <>
                <button onClick={() => window.print()} disabled={!ok}>Drucken / als PDF speichern</button>
                <button onClick={() => download(`${safeName}-${stair.name}-treppennachweis.md`, reportMd, 'text/markdown')} disabled={!ok}>Markdown herunterladen</button>
              </>
            )}
          </div>
          {ok ? (
            <article className="print-area">
              <div className="report-drawings">
                <div dangerouslySetInnerHTML={{ __html: renderPlanSvg(ok.design) }} />
                <div dangerouslySetInnerHTML={{ __html: renderSectionSvg(ok.design) }} />
              </div>
              <div className="md" dangerouslySetInnerHTML={{ __html: marked.parse(reportMd, { async: false }) as string }} />
            </article>
          ) : <p className="warn">Kein Bericht – Eingaben unvollständig.</p>}
        </main>
      )}

      {tab === 'rules' && <main className="rules"><RulesView catalog={catalog} /></main>}
    </div>
  );
}
