# Stair design tool for a German architecture office: plan v4

## v4 decisions and status (15.12.2026)

| Topic | Decision | Effect |
|---|---|---|
| Revit | **Revit 2025** | L3 add-in: C# on .NET 8, Revit 2025 API, dockable panel with WebView2 hosting the web app. L1 is done (see below) |
| Stair construction | **Precast concrete** | Default construction in the tool (non-combustible, assumed fire-retardant). LPH 5 checklist: impact sound, tolerances with the precast plant, structural vs finished dimensions of the first and last riser. First LPH 6 templates will be for precast concrete |
| Rule owner | **The user** | Approves rules in `rules/bw-office.yaml` (initials + date). Open checks: `docs/rules/VERIFICATION.md` |

**Built in Phase 1:**
- browser app `apps/web`:
  - project and stair input, solver variants or own geometry;
  - plan and developed section;
  - checks with sources, report (print/PDF/Markdown);
  - rule catalogue view, project files `.treppe.json`;
- Revit L1: `docs/revit/STAIR-TYPES.md` (three Precast Stair types plus stair-calculator settings) and `revit/Treppennachweis_SharedParameters.txt` (8 `TN_*` parameters), both generated from the rules (`pnpm revit:presets`);
- 39 tests.

**Next steps:**
1. Rule owner check, starting with the free sources: the VwV TB BW text and ASR A1.8 / A2.3 from BAuA.
2. Test L1 in Revit 2025: import the shared parameters, create the types.
3. L2: IFC import of a Revit stair into the app.
4. L3 add-in prototype: Revit 2025, read `Stairs`/`StairsRun`, write the `TN_*` parameters.
5. LPH 5/6: step list and precast-concrete spec texts (Excel/PDF).

---

## v3 decisions and status (15.12.2026)

| Topic | Decision | Effect |
|---|---|---|
| Revit | **Full Revit** (version still open) | L3 add-in is possible. Revit 2025+ uses .NET 8, older versions .NET Framework 4.8 |
| Tender software | **None yet** | LPH 6 output starts as Excel/PDF (quantities and spec texts). GAEB XML follows once software is chosen |
| Uses | **Offices only** | Rule scope: LBO BW, ASR A1.8/A2.3 (workplace), DIN 18040-1 (barrier-free), DIN 18065. Other special-building rules (assembly, retail) postponed |
| DIN standards | **Not bought for now** | DIN rules stay `unverified`. Reports keep the "Entwurfsstand" warning and must not be used for permits. Free alternative: DIN reading rooms (see `docs/rules/VERIFICATION.md`) |
| Rule owner | Explained in `docs/rules/VERIFICATION.md`; person still to name | Needed to approve rules |

**Phase 0 findings from the official LBO text (GBl. 2026 Nr. 44):**
- The LBO itself now contains the stair rules (width ≥ 1 m, handrail, door landing, stairwell, guards 0.9 m).
- **Office buildings over 400 m² total floor area are special buildings** (§ 38 Abs. 2 Nr. 4), so most office projects are. The tool flags this automatically.
- **Office buildings must be barrier-free** (§ 39 Abs. 2 Nr. 14).
- The BW guard height is 0.9 m with no 1.10 m step above 12 m in the LBO. How this fits with DIN 18065 is still open.

**Built so far (Phase 0/1 core):**
- rule catalogue `rules/bw-office.yaml` with 49 rules (19 checked against the official text, 1 internal geometry check);
- TypeScript core: context, geometry, rule engine with effective envelope, solver with tolerance margin, German report;
- 33 tests and a CLI demo.

See `README.md`.

**Next steps:**
1. The rule owner checks the open points in `docs/rules/VERIFICATION.md`.
2. Web interface (Phase 1).
3. Revit stair-type presets (L1).
4. A prototype of the Revit add-in, once the Revit version is known.

---

A tool that designs stairs and checks them against the law, tailored to:

| Office answer | What it changes in the plan |
|---|---|
| **Baden-Württemberg** | Rules follow BW law: LBO BW (new consolidated version of 16.03.2026) and VwV TB BW (10.12.2025). Other states come later, if ever. |
| **Revit** | Revit is the main design environment. The tool works next to it (stair type presets, IFC import) and later inside it as a plug-in. |
| **Commercial buildings** | Uses the "sonstige Gebäude" rules of DIN 18065, plus workplace rules (ArbStättV / ASR), special-building rules (Sonderbau), and accessibility rules (DIN 18040-1 via §39 LBO). Winders and spiral stairs get lower priority. |
| **No DIN licence** | **This blocks permit use.** In BW, DIN 18065 is an adopted technical building rule for commercial buildings, so it is legally binding. The licence has to be bought (see §3). |
| **Outputs for HOAI phases 4, 5 and 6** | Three output sets: compliance report (LPH 4), step list and construction data (LPH 5), quantities and specification texts with GAEB export (LPH 6). |

> **Status of the legal statements below:** they come from secondary sources and memory. Phase 0 checks each one against the official text. Everything marked *(verify)* is a placeholder until then.

---

## 1. Goal and non-goals

**Goal:** For every stair in a commercial project in BW:
- find the geometry that complies;
- prove compliance with a citation for every check;
- deliver the stair data for permit, construction drawings and tender.

**Non-goals:**
- structural design (guard loads, the stair structure itself);
- a full fire-safety concept;
- replacing the signing architect's responsibility;
- legal advice.

---

## 2. Rules for commercial stairs in Baden-Württemberg

| Source | Status in BW | Cost | Role in the tool |
|---|---|---|---|
| **LBO BW** (new version 16.03.2026, GBl. 2026 Nr. 44): §2 building classes, §28 stairs, §28a required stairwells, §38 special buildings, §39 accessibility, §56 exemptions *(verify numbering after the new version)* | Law | free | Context (building class, special building), whether a stair is required, handrail, door/landing rule, stairwell, fire requirements |
| **LBOAVO** (implementing regulation) | Possibly repealed or merged into the LBO *(verify)* | free | Only if parts still apply |
| **VwV TB BW** (10.12.2025, GABl. 31.12.2025) | Administrative regulation that makes technical rules binding | free | Says which DIN standards are binding and with which changes |
| **DIN 18065:2020-08** stairs | **Adopted** via VwV TB. Exempt only for residential buildings of building classes 1/2 and stairs inside dwellings, so **binding for commercial** | **paid** | Core geometry |
| **DIN 18040-1** accessible public buildings | Adopted via VwV TB (Annex A 4.2/2) for the buildings listed in §39 LBO, which includes office buildings *(verify)* | **paid** | Handrails, risers, step marking, winder restrictions |
| **ArbStättV + ASR A1.8** circulation routes (2022, amended 2024) | Workplace law, applies to almost every commercial building | free (BAuA) | Stricter geometry: s 14–19 cm, **a 26–32 cm**, pitch 24°–36°, step length 59–65 cm; limits must hold **including tolerances**; handrails |
| **ASR A2.3** escape routes | Workplace law | free | Minimum width based on occupancy |
| **ASR A1.5** floors (slip resistance), **ASR A3.4** lighting | Workplace law | free | Checklist items for construction and tender |
| **Special-building rules BW:** VStättVO (assembly), VkVO (retail), GaVO (garages), school and hotel rules, industrial building guideline, high-rise guideline | Ordinances and guidelines | free | Overlays when the building is a special building |
| **Recognised rules of good practice** (BGB §633) | Contract law | n/a | In LPH 5/6 the architect owes compliance with DIN 18065 to the client even where public law exempts it |

### "Effective envelope": the main idea for commercial stairs

In commercial buildings several rule sets apply at once. For each parameter, the tool computes **the overlap of all applicable rules** and shows **which rule governs**. Example for a required stair in an office building that is also a workplace:

| Parameter | DIN 18065 (other buildings, required) | ASR A1.8 | Effective (governing rule) |
|---|---|---|---|
| Rise s | 14–19 cm | 14–19 cm | 14–19 cm |
| Going a | 26–37 cm | 26–32 cm | **26–32 cm (ASR)** |
| 2s + a | 59–65 cm | 59–65 cm | 59–65 cm |
| Pitch | from s/a | 24°–36° | 24°–36° (ASR) |
| Usable width | ≥ 100 cm | ASR A2.3 by occupancy | larger of the two |
| Handrails | LBO: at least one, both sides where needed for safety | both sides above 1.50 m width *(verify)* | both sides where §39 applies (DIN 18040-1) |

*Every value: verify in Phase 0.*

**The tolerance trap:** ASR limits must hold including manufacturing tolerances. The solver therefore designs with a safety margin (for example s ≤ 18.5 cm, not 19.0 cm) and prints the tolerance requirement into the LPH 5 and 6 outputs.

---

## 3. The DIN licence problem

- **Recommendation:** buy **DIN 18065:2020-08** and **DIN 18040-1** as single licences from DIN Media before Phase 1. The office needs them anyway, because both are binding for commercial projects in BW.
- **For a one-time check only:** some university libraries host public DIN reading rooms (*DIN-Auslegestellen*). Ask the Architektenkammer BW whether members get discounted access.
- **Until the licence is bought:**
  - all rules from free sources (LBO, VwV TB, ASR, special-building rules) are built and verified normally;
  - DIN values are entered as **unverified**, and reports print a clear warning;
  - **the report must not be used for LPH 4 submissions until those rules are verified.**
- **Copyright:** the tool stores only numbers and clause references, with messages written in our own words. Law and VwV texts can be quoted freely.

---

## 4. Revit integration in three levels

**Key question: full Revit or Revit LT?** Revit LT has no API, no add-ins and no Dynamo, so only levels 1 and 2 work with LT.

| Level | What | Needs | Phase |
|---|---|---|---|
| **L1: stair type presets** | A Revit template or family file with stair types preset to the effective envelope: max riser 185 mm, min tread 260 mm, min run width 1000 mm, stair calculator 2R + T target 630 mm (590–650). Adds shared parameters for the check status. Revit then warns while modelling. | Nothing (works in LT) | 1 |
| **L2: IFC import** | Export the stair as IFC from Revit, open it in the web app. The app reads `IfcStair` / `IfcStairFlight` and `Pset_StairFlightCommon` (number of risers, riser height, tread length…) plus geometry, then runs all checks. | IFC export (LT included, verify for your version) | 2 |
| **L3: Revit add-in** | Dockable panel in Revit that hosts the same web UI through WebView2. It reads `Stairs`, `StairsRun` and `StairsLanding`, checks live, and writes the status and rule-set version into shared parameters (for schedules and tags). Later it can create a stair from a solver option. | Full Revit, C# / .NET 8 for Revit 2025 and later | 2–3 (prototype first) |

One TypeScript rule engine is used everywhere: in the browser, and inside Revit through WebView2. The rules are written only once.

---

## 5. Outputs per HOAI phase

### LPH 4: permit planning
- **Stair compliance report (PDF) per stair:**
  - context (building class, use, special building yes/no, workplace, §39 accessibility);
  - geometry, plan and section;
  - table of all checks with value, limit, **governing rule**, and source;
  - rule-set version, reference date, and a signature field.
- **Exemption list:** draft justification text for each deviation, as a request under §56 LBO BW *(verify the paragraph)*.
- **Stairwell fire-safety key data** derived from the building class (load-bearing parts, walls, smoke venting, exits), as input for the fire-safety report.
- **Revit tag:** riser count and ratio (for example "16 STG 18,1/29,0") through a shared parameter.

### LPH 5: construction drawings
- **Step list:**
  - every step with s and a;
  - nosing overlap, open-riser gap;
  - landing dimensions;
  - for winders later: geometry of every step.
- **Handrail and guard data:** heights, positions, extensions (DIN 18040-1), opening sizes.
- **Tolerance requirements** for the stair builder (DIN 18065 tolerances; ASR limits including tolerances).
- **Checklist of items for other parties:**
  - guard loads (structural engineer);
  - impact sound DIN 4109;
  - slip resistance class (ASR A1.5);
  - step marking and contrast;
  - lighting (ASR A3.4).
- **Export:** DXF plan and section of the stair; Revit write-back in L3.

### LPH 6: tender preparation
- **Quantities taken from the model:**
  - number of steps and risers;
  - running metres of handrail and guard;
  - m² of landing;
  - step finishes;
  - number of step markings.
- **Specification text templates** per trade (concrete, precast, structural steel, metalwork, joinery, natural/cast stone), filled with values from the model (geometry, tolerances, R class, handrail specification).
  - Use **our own text templates**: the standard text library STLB-Bau is licensed.
  - If the office already licenses STLB-Bau, we map to it instead.
- **GAEB DA XML export** (X81 / X83) for import into the office's tender software, with the step list and compliance report as attachments.

---

## 6. Architecture

```
            ┌──────────── Rule catalogue (YAML, versioned, with sources) ───────────┐
            │  LBO BW 2026 · VwV TB BW 2025 · DIN 18065* · DIN 18040-1* · ASR · SBauVO │
            └──────────────────────────────┬──────────────────────────────────────┘
ProjectContext ──► Rule selection (applicability + reference date) ──► effective envelope
                                           │
StairModel ──► Geometry engine ──► derived metrics ──► Rule engine ──► results + governing rule
   ▲   ▲                                                    │
   │   └── Solver (options that comply, with tolerance margin) ◄─┘
   │
   ├── manual input (web app)
   ├── IFC import from Revit (L2)
   └── Revit add-in via WebView2 bridge (L3)
                                           ▼
   LPH 4: compliance report PDF · LPH 5: step list / DXF · LPH 6: quantities / spec texts / GAEB XML
```
`*` = unverified until the DIN licence is bought

- **Stack:**
  - TypeScript monorepo: `packages/core` (geometry, solver, rule engine as pure functions), `packages/rules` (YAML plus schema), `packages/outputs` (PDF, DXF, GAEB);
  - `apps/web` (React + Vite, SVG);
  - later `revit/` (C# add-in, thin bridge only).
- **Data:** `.treppe.json` per project, stored in the project folder next to the `.rvt`. Local-first, no cloud.
- **Rule format:** each rule has id, source (document, clause, edition), validity dates, an applicability condition (safe expression, no `eval`), check, severity, and verification status (who checked it and when).

---

## 7. MVP rule scope (about 40 rules)

1. **Context:** building class from height, number of units and floor area (§2 LBO); special-building detection (§38); §39 accessibility applies; workplace yes/no; required or additional stair.
2. **Geometry:**
   - s, a, 2s + a, pitch;
   - usable width;
   - clear headroom ≥ 2.00 m;
   - maximum steps per flight;
   - landing length;
   - nosing overlap, open-riser gap;
   - tolerances.
3. **Width by occupancy:** ASR A2.3; special-building rules (for example VStättVO) as overlays.
4. **Handrails and guards:** LBO §28, DIN 18065, ASR A1.8, DIN 18040-1 (both sides, height, extension, continuous); guard heights by fall height.
5. **Door/landing rule:** LBO §28.
6. **Fire:**
   - load-bearing parts by building class;
   - required stairwell (§28a);
   - escape route length (entered by the user);
   - exits.
7. **Accessibility (DIN 18040-1):**
   - closed risers;
   - nosing overlap limit;
   - straight flights or winder restriction;
   - step marking and contrast.
8. **Checks done by hand:** slip resistance, impact sound, guard loads, lighting.

---

## 8. Roadmap

| Phase | Content | Done when | Effort (1 developer) |
|---|---|---|---|
| **0: Rules and inputs** | Buy DIN 18065 and DIN 18040-1. Check against official texts: LBO BW 2026 (§§2, 28, 28a, 38, 39, 56), LBOAVO status, VwV TB annexes, ASR A1.8 / A2.3 / A1.5. Build the rule matrix. Collect 10–15 stairs from past commercial projects (at least one special building). Pin down Revit version and LT vs full. Get one sample IFC export of a stair and the tender software's GAEB import format. | Matrix verified by a named architect | 2 weeks |
| **1: MVP (LPH 4)** | Web app; context wizard for BW commercial; straight, L- and U-shaped stairs with landings; solver with tolerance margin; about 40 rules; effective envelope; live SVG; compliance report PDF; Revit stair type presets (L1) | All reference stairs give the expected result; report accepted by the office | 5–7 weeks |
| **2: LPH 5/6 + Revit** | Step list, DXF, quantities, spec templates, GAEB XML; IFC import (L2); Revit add-in prototype (L3, only with full Revit); deeper special-building rules (VStättVO, VkVO) and accessibility | A real project taken through LPH 4 to 6 with the tool | 6–8 weeks |
| **3: Extend** | Revit write-back and stair creation; winders and spiral stairs; rule-update workflow (yearly VwV TB, LBO amendments); possibly other states | — | as needed |

**Why winders come later:** required stairs in commercial buildings are mostly straight flights with landings, and DIN 18040-1 restricts winders.

---

## 9. Risks

| Risk | Mitigation |
|---|---|
| No DIN licence, so DIN rules cannot be verified | Buy it in Phase 0; until then mark rules as unverified and do not use reports for LPH 4 |
| BW law changes often (new LBO 2026, VwV TB roughly yearly) | Versioned rule sets, reference date per project, changelog, re-check alert for open projects |
| Revit LT has no API | L1 and L2 work without the API; L3 only with full Revit |
| WebView2 inside the office's Revit version | Prototype before building L3 |
| GAEB import differs between tender programs | Test early with the office's program; start with a minimal X81/X83 subset |
| Liability | Visible verification status, architect signs off, clear disclaimer, every result traceable to its source |

---

## 10. Open questions

Answered 15.12.2026: full Revit; no tender software yet; offices only; no DIN purchase for now. Still open:

1. **Revit version** (for example 2024, 2025, 2026)? This decides the add-in technology.
2. **Typical stair constructions:** precast concrete, steel, timber? This decides which spec templates come first.
3. **Rule owner:** who checks and approves the rules? (See `docs/rules/VERIFICATION.md`.)
4. **§ 38 Abs. 2 Nr. 4 LBO:** how is "Grundfläche insgesamt" interpreted (sum of all storeys)?

---

## Sources consulted (secondary; verify against official texts in Phase 0)

- LBO BW, consolidated version 16.03.2026: [GBl. 2026 Nr. 44](https://www.landtag-bw.de/files/live/sites/LTBW/files/dokumente/gesetzblaetter/2026/GBl2026044.pdf), [AKBW Merkblatt 610 LBO 2026](https://www.akbw.de/fileadmin/download/dokumenten_datenbank/AKBW_Merkblaetter/Baurecht_Planungsrecht/Merkblatt610_LBO2026.pdf), [LBO §28](https://lxgesetze.de/lbo/28), [§28a](https://lxgesetze.de/lbo/28a), [§39](https://lxgesetze.de/lbo/39)
- VwV TB BW: [AKBW Merkblatt 611 VwV TB 2026](https://www.akbw.de/fileadmin/download/dokumenten_datenbank/AKBW_Merkblaetter/Baurecht_Planungsrecht/Merkblatt611_VwV-TB-2026.pdf), [AKBW handout on technical rules 2026](https://www.akbw.de/fileadmin/download/Freie_Dokumente/Fortbildung_IFBau/Skripte_Online-Seminare/269120_STOIBER_update26_Technische_Baubestimmungen_Handout.pdf), [VwV TB BW 2025 extract](https://nullbarriere.de/files/pdf/gesetze/vv-tb/baden-wuerttemberg-vvtb-2025.pdf)
- LBOAVO status: [AKBW Merkblatt 620 LBOAVO](https://akbw.fuf.de/fileadmin/download/dokumenten_datenbank/AKBW_Merkblaetter/Baurecht_Planungsrecht/Merkblatt620_LBOAVO.pdf), [LBOAVO §10](https://lxgesetze.de/lboavo/10)
- ASR A1.8: [BAuA ASR A1.8](https://www.baua.de/DE/Angebote/Regelwerk/ASR/ASR-A1-8), [BAuA, Gestaltung sicherer Treppen](https://www.baua.de/DE/Themen/Arbeitsgestaltung/Arbeitsstaetten/Sichere-Treppen-und-Fussboeden/Gestaltung-sicherer-Treppen)
- Overview DIN 18065: [TÜV SÜD](https://www.tuvsud.com/de-de/indust-re/bautechnik-info/allgemeine-bautechnik/treppen-bruestungen-gelaender/din-18065)
