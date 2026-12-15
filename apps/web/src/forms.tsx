import type { ProjectInput } from '@stair/core';
import { useState, type ReactNode } from 'react';
import { CONSTRUCTION_LABEL, type DoorInput, type StairInput } from './model';

// ------------------------------------------------------------ primitives

export function Num(props: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  unit?: string;
  step?: number;
  optional?: boolean;
  hint?: string;
}) {
  const { label, value, onChange, unit, step = 1, optional, hint } = props;
  return (
    <label className="field" title={hint}>
      <span className="label">{label}</span>
      <span className="input">
        <input
          type="number"
          step={step}
          value={value ?? ''}
          placeholder={optional ? 'nicht erfasst' : ''}
          onChange={(e) => {
            const raw = e.target.value;
            if (raw === '') onChange(optional ? null : 0);
            else if (Number.isFinite(Number(raw))) onChange(Number(raw));
          }}
        />
        {unit && <span className="unit">{unit}</span>}
      </span>
    </label>
  );
}

export function Check(props: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="check" title={props.hint}>
      <input type="checkbox" checked={props.checked} onChange={(e) => props.onChange(e.target.checked)} />
      <span>{props.label}</span>
    </label>
  );
}

export function Select<T extends string | number>(props: {
  label: string;
  value: T;
  options: Array<[T, string]>;
  onChange: (v: T) => void;
}) {
  return (
    <label className="field">
      <span className="label">{props.label}</span>
      <span className="input">
        <select
          value={String(props.value)}
          onChange={(e) => {
            const hit = props.options.find(([v]) => String(v) === e.target.value);
            if (hit) props.onChange(hit[0]);
          }}
        >
          {props.options.map(([v, l]) => <option key={String(v)} value={String(v)}>{l}</option>)}
        </select>
      </span>
    </label>
  );
}

export function Section(props: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="section" open={props.open ?? true}>
      <summary>{props.title}</summary>
      <div className="grid">{props.children}</div>
    </details>
  );
}

/** Comma-separated list of numbers, e.g. unit areas. Keeps the raw text while typing. */
function NumList(props: { label: string; value: number[]; onChange: (v: number[]) => void; unit?: string; hint?: string }) {
  const [text, setText] = useState(props.value.join(', '));
  return (
    <label className="field wide" title={props.hint}>
      <span className="label">{props.label}</span>
      <span className="input">
        <input
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            const nums = e.target.value.split(/[;,\s]+/).filter(Boolean).map(Number);
            if (nums.length > 0 && nums.every((n) => Number.isFinite(n) && n > 0)) props.onChange(nums);
          }}
        />
        {props.unit && <span className="unit">{props.unit}</span>}
      </span>
    </label>
  );
}

// ------------------------------------------------------------ project form

export function ProjectForm(props: {
  name: string;
  onName: (v: string) => void;
  project: ProjectInput;
  onChange: (p: ProjectInput) => void;
}) {
  const p = props.project;
  const set = <K extends keyof ProjectInput>(k: K, v: ProjectInput[K]) => props.onChange({ ...p, [k]: v });
  return (
    <Section title="Projekt (Gebäude)">
      <label className="field wide">
        <span className="label">Projektname</span>
        <span className="input"><input type="text" value={props.name} onChange={(e) => props.onName(e.target.value)} /></span>
      </label>
      <label className="field">
        <span className="label">Stichtag</span>
        <span className="input"><input type="date" value={p.referenceDate} onChange={(e) => set('referenceDate', e.target.value)} /></span>
      </label>
      <Num label="Höhe nach § 2 Abs. 4 LBO" unit="m" step={0.1} value={p.heightM} onChange={(v) => set('heightM', v ?? 0)}
        hint="Fußbodenoberkante des höchstgelegenen Geschosses mit möglichem Aufenthaltsraum über Geländeoberfläche im Mittel" />
      <NumList label="Nutzungseinheiten (BGF je NE, ohne Keller)" unit="m²" value={p.unitAreasM2} onChange={(v) => set('unitAreasM2', v)}
        hint="Brutto-Grundfläche jeder Nutzungseinheit, durch Komma getrennt" />
      <Num label="Bürofläche insgesamt (§ 38 Abs. 2 Nr. 4)" unit="m²" value={p.officeFloorAreaTotalM2} onChange={(v) => set('officeFloorAreaTotalM2', v ?? 0)}
        hint="Grundfläche des Büro-/Verwaltungsgebäudes insgesamt – Auslegung durch Regelverantwortlichen festzulegen" />
      <Num label="Größtes Geschoss" unit="m²" value={p.largestStoreyAreaM2} onChange={(v) => set('largestStoreyAreaM2', v ?? 0)} />
      <Check label="Freistehend" checked={p.freestanding} onChange={(v) => set('freestanding', v)} />
      <Check label="Arbeitsstätte (ArbStättV)" checked={p.isWorkplace} onChange={(v) => set('isWorkplace', v)} />
      <Check label="Kinder bis 6 Jahre (z. B. Betriebskita)" checked={p.childrenUnder6Expected} onChange={(v) => set('childrenUnder6Expected', v)} />
    </Section>
  );
}

// ------------------------------------------------------------ stair form

function DoorFields(props: { title: string; door: DoorInput; onChange: (d: DoorInput) => void }) {
  const d = props.door;
  const set = <K extends keyof DoorInput>(k: K, v: DoorInput[K]) => props.onChange({ ...d, [k]: v });
  return (
    <div className="door">
      <Check label={props.title} checked={d.present} onChange={(v) => set('present', v)} />
      {d.present && (
        <>
          <Check label="schlägt zur Treppe auf" checked={d.opensTowardStair} onChange={(v) => set('opensTowardStair', v)} />
          <Num label="Türbreite" unit="mm" value={d.leafWidth} onChange={(v) => set('leafWidth', v ?? 0)} />
          <Num label="Absatztiefe vor Tür" unit="mm" value={d.landingDepth} onChange={(v) => set('landingDepth', v ?? 0)} />
        </>
      )}
    </div>
  );
}

export function StairForm(props: { stair: StairInput; onChange: (s: StairInput) => void }) {
  const s = props.stair;
  const set = <K extends keyof StairInput>(k: K, v: StairInput[K]) => props.onChange({ ...s, [k]: v });
  return (
    <>
      <Section title="Treppe – Grunddaten">
        <label className="field">
          <span className="label">Bezeichnung</span>
          <span className="input"><input type="text" value={s.name} onChange={(e) => set('name', e.target.value)} /></span>
        </label>
        <Select label="Funktion" value={s.role} onChange={(v) => set('role', v)}
          options={[['required', 'notwendige Treppe'], ['additional', 'nicht notwendige Treppe']]} />
        <Select label="Bauart" value={s.construction} onChange={(v) => set('construction', v)}
          options={Object.entries(CONSTRUCTION_LABEL) as Array<[StairInput['construction'], string]>} />
        <Select label="Läufe" value={s.flights} onChange={(v) => props.onChange({ ...s, flights: v, layout: v === 2 ? (s.layout === 'straight' ? 'U' : s.layout) : 'straight' })}
          options={[[1, '1 Lauf'], [2, '2 Läufe, 1 Podest'], [3, '3 Läufe, 2 Podeste']]} />
        {s.flights === 2 && (
          <Select label="Form" value={s.layout} onChange={(v) => set('layout', v)}
            options={[['U', 'gegenläufig (U)'], ['L', 'gewinkelt (L)'], ['straight', 'gerade mit Podest']]} />
        )}
        <Num label="Geschosshöhe FFB–FFB" unit="mm" value={s.floorToFloor} onChange={(v) => set('floorToFloor', v ?? 0)} />
        <Num label="Nutzbare Laufbreite" unit="mm" value={s.clearWidth} onChange={(v) => set('clearWidth', v ?? 0)} />
        {s.flights > 1 && <Num label="Podestlänge" unit="mm" value={s.landingLength} onChange={(v) => set('landingLength', v ?? 0)} />}
        {s.flights === 2 && s.layout === 'U' && <Num label="Treppenauge" unit="mm" value={s.eyeWidth} onChange={(v) => set('eyeWidth', v ?? 0)} />}
        <Num label="Verfügbare Lauflänge (abgewickelt)" unit="mm" optional value={s.availableRunLength} onChange={(v) => set('availableRunLength', v)} />
      </Section>

      <Section title="Stufen, Handläufe, Umwehrung" open={false}>
        <Num label="Unterschneidung" unit="mm" value={s.nosing} onChange={(v) => set('nosing', v ?? 0)} />
        <Check label="Offene Stufen (ohne Setzstufe)" checked={s.openRisers} onChange={(v) => set('openRisers', v)} />
        {s.openRisers && <Num label="Lichter Stufenabstand" unit="mm" optional value={s.openRiserGap} onChange={(v) => set('openRiserGap', v)} />}
        <Check label="Stufenmarkierungen" checked={s.stepMarkings} onChange={(v) => set('stepMarkings', v)} />
        <Num label="Lichte Durchgangshöhe (min.)" unit="mm" optional value={s.headroomMin} onChange={(v) => set('headroomMin', v)} />
        <Select label="Handläufe" value={s.handrailSides} onChange={(v) => set('handrailSides', v)}
          options={[[0, 'keiner'], [1, 'einseitig'], [2, 'beidseitig']]} />
        <Num label="Handlaufhöhe" unit="mm" value={s.handrailHeight} onChange={(v) => set('handrailHeight', v ?? 0)} />
        <Num label="Handlauf-Verlängerung An-/Austritt" unit="mm" value={s.handrailExtension} onChange={(v) => set('handrailExtension', v ?? 0)} />
        <Check label="Handlauf durchgehend" checked={s.handrailContinuous} onChange={(v) => set('handrailContinuous', v)} />
        <Num label="Absturzhöhe an freien Seiten (max.)" unit="mm" optional value={s.fallHeightMax} onChange={(v) => set('fallHeightMax', v)} />
        <Num label="Umwehrungshöhe" unit="mm" optional value={s.guardHeight} onChange={(v) => set('guardHeight', v)} />
        <Num label="Größte Öffnung Umwehrung" unit="mm" optional value={s.guardOpening} onChange={(v) => set('guardOpening', v)} />
        <Num label="Abstand Umwehrung–Treppe" unit="mm" optional value={s.guardGap} onChange={(v) => set('guardGap', v)} />
      </Section>

      <Section title="Treppenraum, Rettungsweg, Türen" open={false}>
        <Check label="Im notwendigen Treppenraum" checked={s.inStairwell} onChange={(v) => set('inStairwell', v)} />
        <Num label="Rettungsweglänge bis Treppenraum (max.)" unit="mm" optional value={s.escapeDistanceMax} onChange={(v) => set('escapeDistanceMax', v)} />
        <Num label="Personen auf diesem Fluchtweg" optional value={s.occupantsServed} onChange={(v) => set('occupantsServed', v)} />
        <DoorFields title="Tür am Austritt (oben)" door={s.doorTop} onChange={(d) => set('doorTop', d)} />
        <DoorFields title="Tür am Antritt (unten)" door={s.doorBottom} onChange={(d) => set('doorBottom', d)} />
      </Section>
    </>
  );
}
