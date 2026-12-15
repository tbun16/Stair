# Checking and approving the rules

## Why a "rule owner" is needed

The tool is only as reliable as its rule list (`rules/bw-office.yaml`). Software cannot take legal responsibility, so **one person in the office** has to:

1. **check** each rule once against the official text (law, ASR, DIN);
2. **approve** it by writing their initials and the date into the rule;
3. **re-check** when a law or standard changes, for example a new VwV TB BW, an amendment to the LBO, or a new DIN edition.

This should be the person who signs building applications (the *Entwurfsverfasser*) or someone they trust with it. About half a day for the first pass, then minutes per change.

Until a rule is approved, every report carries the warning **"Entwurfsstand – nicht als Bauvorlage verwenden"**.

## The three levels

| Level | Meaning | Usable for a permit? |
|---|---|---|
| `official-text` | Compared word for word with the published official text | Yes, once approved by the rule owner |
| `secondary` | Taken from reputable summaries (accident insurers, authorities, test bodies) | No, check the original first |
| `unverified` | From professional literature or memory | No |

The current status of every rule is in [RULES.md](RULES.md), generated with `pnpm rules:table`.

## How to approve a rule

In `rules/bw-office.yaml`, for the rule in question:

```yaml
verification: { sourceLevel: official-text, checkedAgainst: "VwV TB BW 10.12.2025, Anlage A 4.2/2", approvedBy: "MM", approvedOn: "2027-01-12" }
```

If the official text says something different, correct the number (or tell me) **before** approving.

## Open checks (status 15.12.2026)

### Done: LBO BW, consolidated version of 16.03.2026 (GBl. 2026 Nr. 44)

Read in full from the official Gesetzblatt PDF. Stair-relevant content:

| Paragraph | Content used by the tool |
|---|---|
| § 2 Abs. 4 | Building classes 1–5 (derived automatically) |
| § 16 Abs. 4 Nr. 6, Abs. 6–8 | Guard at free sides above 1 m drop: at least 0.9 m high (0.8 m with a 0.2 m deep top rail); at most 6 cm gap to the edge; openings at most 12 cm only where children up to 6 are present |
| § 28 | Required stair; continuous through all storeys from building class 4; load-bearing parts by building class; **width ≥ 1 m**; at least one handrail (except for ≤ 5 steps); landing in front of doors |
| § 28a | Required stairwell from building class 3; 35 m to the stairwell; walls by building class; lighting; smoke venting |
| § 38 Abs. 2 | **Office buildings over 400 m² total floor area are special buildings** (Nr. 4); high-rise over 22 m (Nr. 1); storeys over 1600 m² (Nr. 20) |
| § 39 Abs. 2 Nr. 14 | **Office buildings must be barrier-free** |
| § 56 Abs. 1 | Deviations from technical rules if the purpose is met in another way |

Not modelled yet (shown in the rule notes): some exceptions in § 28 Abs. 5 and § 28a Abs. 1, the 0.8 m guard option, and the 2 cm limit for horizontal guard bars.

**To check by the rule owner:** how "Grundfläche insgesamt" in § 38 Abs. 2 Nr. 4 is interpreted (sum of all storeys?). The tool currently asks for the total office floor area.

### Still open

| # | What to check | Where (free) | Affected rules |
|---|---|---|---|
| 1 | VwV TB BW of 10.12.2025: does it introduce DIN 18065:2020-08 and with which BW changes? In particular the guard height above 12 m fall height (a secondary source says BW keeps 0.90 m) and the handrail height | Gemeinsames Amtsblatt BW 31.12.2025 / landesrecht-bw.de | `din18065.*` |
| 2 | VwV TB BW Annex A 4.2/2: scope of DIN 18040-1 in office buildings (whole building or only visitor areas?) | as 1 | `din18040.*` |
| 3 | ASR A1.8 (2022/2024), section 4.5: riser 14–19 cm, going 26–32 cm, pitch 24°–36°, "limits including tolerances", handrails on both sides above 1.50 m | baua.de (download as PDF by hand; the site blocks automated access) | `asr.a18.*` |
| 4 | ASR A2.3: table of escape-route widths (0.875 / 1.00 / 1.20 / 1.80 / 2.40 m) | baua.de | `asr.a23.*` |
| 5 | DIN 18065:2020-08: table 1 "sonstige Gebäude"; step length 59–65 cm; headroom 2.00 m; 18 steps per flight; open-riser gap 12 cm; tolerances | **Needs a copy of the standard.** Without buying it: a DIN reading room (*DIN-Auslegestelle*) in a university or state library, free on site | `din18065.*`, `tolerances` |
| 6 | DIN 18040-1: handrails on both sides, height 85–90 cm, extension 30 cm, closed risers, nosing ≤ 2 cm, step marking, winder limit | as 5 | `din18040.*` |
| 7 | LBOAVO: repealed, or does any stair or guard rule still apply? (The new LBO no longer refers to it.) | landesrecht-bw.de | – |

**No DIN licence (decision 15.12.2026):** the DIN values stay at `unverified`. The tool still works for design and internal checks, but reports must not go into a permit submission until items 5 and 6 are checked. Many items overlap with ASR A1.8, which is free: for office workplaces the ASR values are often the stricter ones anyway (for example the 32 cm maximum going).
