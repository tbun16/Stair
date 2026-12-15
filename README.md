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
pnpm test          # unit and property tests
pnpm demo          # example office stair: solver variants + report
pnpm demo -- --out docs/examples/beispiel-treppennachweis.md
pnpm rules:table > docs/rules/RULES.md   # rule overview with verification status
```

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
| `apps/cli` | Demo and rule-table generator |
| `docs/PLAN.md` | Overall plan (phases, Revit integration, LPH 4–6 outputs) |

Units: millimetres and degrees. DIN standards are copyrighted, so the catalogue stores only numbers and clause references, never DIN text. The loader enforces this.
