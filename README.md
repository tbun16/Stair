# Stair: stair design and checking for office buildings in Baden-Württemberg

A planning aid that designs stairs and checks them against the law. For each stair it:

- works out the building class, special-building status and accessibility duty from LBO BW;
- proposes stair layouts that comply, keeping a margin for building tolerances;
- checks every rule and names its source (law or standard and clause) and how well that rule has been verified;
- writes a German compliance report (*Treppennachweis*).

> **Status: early prototype (Phase 0/1).** The LBO rules are checked against the official text. The DIN and ASR values are not yet. Reports are marked "Entwurfsstand" until the office's rule owner approves the rules ([docs/rules/VERIFICATION.md](docs/rules/VERIFICATION.md)).

## Quick start

```bash
pnpm install
pnpm web           # browser app at http://localhost:5173 (design, check, report, rule catalogue)
pnpm test          # unit and property tests
pnpm demo          # command-line example: solver variants + report
pnpm rules:table > docs/rules/RULES.md   # rule overview with verification status
pnpm revit:presets # Revit 2025 stair types + shared parameter file from the rules
pnpm web:build     # static build in apps/web/dist (any web server / intranet)
```

### Browser app

- **Entwurf & Prüfung:** enter the building and the stair. Pick a suggested variant, or enter your own riser count and going. You get the classification, the verdict, plan, developed section, and every check with its source and verification status.
- **Bericht:** compliance report with drawings. Print it, or save it as PDF via the browser.
- **Regelkatalog:** every rule with its verification status, which is your to-do list as rule owner.
- Projects are saved as `.treppe.json` (button "Speichern") and also kept automatically in the browser.

### Revit 2025 (level L1)

[docs/revit/STAIR-TYPES.md](docs/revit/STAIR-TYPES.md) has the stair types (Precast Stair) and the stair-calculator settings. [revit/Treppennachweis_SharedParameters.txt](revit/Treppennachweis_SharedParameters.txt) is the shared parameter file. Both are generated from the rule catalogue.

Example output: [docs/examples/beispiel-treppennachweis.md](docs/examples/beispiel-treppennachweis.md)

## Layout

| Path | Contents |
|---|---|
| `rules/bw-office.yaml` | Rule catalogue: data, not code. Each rule has its source, validity dates, applicability condition, check, and verification status |
| `packages/core/src/types.ts` | Fixed interfaces (project, stair, metrics, rules, results) |
| `packages/core/src/context.ts` | Building class (§ 2), special building (§ 38), accessibility (§ 39) |
| `packages/core/src/geometry.ts` | Stair → derived values (rise, going, 2s + a, pitch, widths, …) |
| `packages/core/src/engine.ts` | Rule evaluation and "effective envelope" (tightest limit plus the rule that sets it) |
| `packages/core/src/solver.ts` | Enumerates compliant variants and ranks them by comfort |
| `packages/core/src/report.ts` | German markdown report |
| `packages/core/src/drawing.ts` | Plan and developed section as SVG |
| `apps/web` | Browser app (React + Vite) |
| `apps/cli` | Demo, rule-table generator, Revit preset generator |
| `revit/` | Revit shared parameter file |
| `docs/PLAN.md` | Overall plan (phases, Revit integration, LPH 4–6 outputs) |

Units: millimetres and degrees. DIN standards are copyrighted, so the catalogue stores only numbers and clause references, never DIN text. The loader enforces this.
