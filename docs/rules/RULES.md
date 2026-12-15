# Regelkatalog bw-office v0.1.0

_Treppen in Bürogebäuden in Baden-Württemberg (LBO BW 2026, VwV TB BW, ASR, DIN 18065, DIN 18040-1)_

Automatisch erzeugt mit `pnpm rules:table`. Nicht von Hand bearbeiten – Quelle ist `rules/bw-office.yaml`.

Stand: 19 Regeln gegen amtlichen Text geprüft, 6 aus Sekundärquellen, 25 ungeprüft; 0 vom Regelverantwortlichen freigegeben.

| Regel | Titel | Quelle | Art | Prüfstand | Freigabe | Hinweis |
|---|---|---|---|---|---|---|
| `lbo.28.4.width` | Nutzbare Breite notwendiger Treppen | LBO BW § 28 Abs. 4 Satz 1 | Pflicht | amtl. Text geprüft | – |  |
| `lbo.28.5.handrail` | Mindestens ein fester, griffsicherer Handlauf | LBO BW § 28 Abs. 5 | Pflicht | amtl. Text geprüft | – | Weitere Ausnahmen (Abs. 5 Nr. 1, 2, 4) nicht modelliert; Stufen = Steigungen angenommen |
| `lbo.28.6.door-landing` | Treppenabsatz zwischen Tür und Treppe | LBO BW § 28 Abs. 6 | Pflicht | amtl. Text geprüft | – |  |
| `lbo.28.2.continuous` | Notwendige Treppe in einem Zuge | LBO BW § 28 Abs. 2 | Pflicht | amtl. Text geprüft | – |  |
| `lbo.28.3.fire.gk5.non-combustible` | Tragende Teile notwendiger Treppen GK 5 – nichtbrennbar | LBO BW § 28 Abs. 3 Satz 1 Nr. 1 | Pflicht | amtl. Text geprüft | – |  |
| `lbo.28.3.fire.gk5.fire-retardant` | Tragende Teile notwendiger Treppen GK 5 – feuerhemmend | LBO BW § 28 Abs. 3 Satz 1 Nr. 1 | Pflicht | amtl. Text geprüft | – |  |
| `lbo.28.3.fire.gk4` | Tragende Teile notwendiger Treppen GK 4 – nichtbrennbar | LBO BW § 28 Abs. 3 Satz 1 Nr. 2 | Pflicht | amtl. Text geprüft | – |  |
| `lbo.28.3.fire.gk3` | Tragende Teile notwendiger Treppen GK 3 – nichtbrennbar oder feuerhemmend | LBO BW § 28 Abs. 3 Satz 1 Nr. 3 | Pflicht | amtl. Text geprüft | – |  |
| `lbo.28a.1.stairwell` | Notwendiger Treppenraum | LBO BW § 28a Abs. 1 | Pflicht | amtl. Text geprüft | – | Ausnahmen Abs. 1 Satz 3 Nr. 2 (2 Geschosse in einer NE ≤ 200 m²) und Nr. 3 (Außentreppe) nicht modelliert |
| `lbo.28a.2.escape-distance` | Rettungsweglänge bis zum Treppenraum | LBO BW § 28a Abs. 2 Satz 1 | Pflicht | amtl. Text geprüft | – |  |
| `lbo.28a.4.walls.gk5` | Wände notwendiger Treppenräume GK 5 | LBO BW § 28a Abs. 4 Nr. 1 | Pflicht | amtl. Text geprüft | – |  |
| `lbo.28a.4.walls.gk4` | Wände notwendiger Treppenräume GK 4 | LBO BW § 28a Abs. 4 Nr. 2 | Pflicht | amtl. Text geprüft | – |  |
| `lbo.28a.4.walls.gk3` | Wände notwendiger Treppenräume GK 3 | LBO BW § 28a Abs. 4 Nr. 3 | Pflicht | amtl. Text geprüft | – |  |
| `lbo.28a.8.smoke.high` | Rauchableitung Treppenraum (Höhe > 13 m) | LBO BW § 28a Abs. 8 Satz 3 | Pflicht | amtl. Text geprüft | – |  |
| `lbo.28a.8.smoke.low` | Belüftung/Rauchableitung Treppenraum (Höhe ≤ 13 m) | LBO BW § 28a Abs. 8 Satz 2 und 3 | Pflicht | amtl. Text geprüft | – |  |
| `lbo.16.4.guard-height` | Umwehrung an freien Seiten – Mindesthöhe | LBO BW § 16 Abs. 4 Nr. 6, Abs. 6 | Pflicht | amtl. Text geprüft | – | Abminderung auf 0,8 m bei 0,2 m tiefem Abschluss nicht modelliert |
| `lbo.16.7.guard-gap` | Umwehrung – Abstand zur gesicherten Fläche | LBO BW § 16 Abs. 7 | Pflicht | amtl. Text geprüft | – |  |
| `lbo.16.8.guard-openings-children` | Umwehrung – Öffnungen bei Kindern bis 6 Jahre | LBO BW § 16 Abs. 8 | Pflicht | amtl. Text geprüft | – | Horizontale Elemente: bis 0,6 m Höhe max. 2 cm – nicht modelliert |
| `lbo.38.special-building` | Sonderbau – besondere Anforderungen an Treppen möglich | LBO BW § 38 Abs. 1 Nr. 6, Abs. 2 | Hinweis | amtl. Text geprüft | – |  |
| `din18065.riser.required` | Steigung notwendiger Treppen (sonstige Gebäude) | DIN 18065 Tabelle 1, sonstige Gebäude, baurechtlich notwendige Treppen | Pflicht | UNGEPRÜFT | – | Wert aus Fachliteratur; gegen Normtext prüfen (keine DIN-Lizenz im Büro) |
| `din18065.going.required` | Auftritt notwendiger Treppen (sonstige Gebäude) | DIN 18065 Tabelle 1, sonstige Gebäude, baurechtlich notwendige Treppen | Pflicht | UNGEPRÜFT | – | Wert aus Fachliteratur; gegen Normtext prüfen |
| `din18065.riser.additional` | Steigung nicht notwendiger Treppen | DIN 18065 Tabelle 1, baurechtlich nicht notwendige Treppen | Pflicht | UNGEPRÜFT | – | Wert aus Fachliteratur; gegen Normtext prüfen |
| `din18065.going.additional` | Auftritt nicht notwendiger Treppen | DIN 18065 Tabelle 1, baurechtlich nicht notwendige Treppen | Pflicht | UNGEPRÜFT | – | Wert aus Fachliteratur; gegen Normtext prüfen |
| `din18065.width.additional` | Nutzbare Laufbreite nicht notwendiger Treppen | DIN 18065 Tabelle 1, baurechtlich nicht notwendige Treppen | Pflicht | UNGEPRÜFT | – | Wert aus Fachliteratur; gegen Normtext prüfen |
| `din18065.step-length` | Steigungsverhältnis (Schrittmaß 2s + a) | DIN 18065 Steigungsverhältnis | Pflicht | UNGEPRÜFT | – | Wert aus Fachliteratur; gegen Normtext prüfen |
| `din18065.headroom` | Lichte Treppendurchgangshöhe | DIN 18065 Lichte Treppendurchgangshöhe | Pflicht | UNGEPRÜFT | – | Wert aus Fachliteratur; gegen Normtext prüfen |
| `din18065.risers-per-flight` | Stufen je Lauf bis zum Zwischenpodest | DIN 18065 Treppenpodest | Hinweis | UNGEPRÜFT | – | Wert und Verbindlichkeit (soll/muss) gegen Normtext prüfen |
| `din18065.open-riser-gap` | Lichter Stufenabstand bei offenen Stufen | DIN 18065 Lichter Stufenabstand | Pflicht | UNGEPRÜFT | – | Wert aus Fachliteratur; gegen Normtext prüfen |
| `din18065.guard-height-above-12m` | Geländerhöhe bei Absturzhöhe über 12 m | DIN 18065 Geländer | Hinweis | UNGEPRÜFT | – | LBO BW § 16 Abs. 6 nennt nur 0,9 m; Sekundärquelle (TÜV SÜD) nennt BW als Ausnahme. VwV TB BW Anlage prüfen. |
| `din18065.tolerances` | Toleranzen für Steigung und Auftritt ausschreiben | DIN 18065 Toleranzen | Info | UNGEPRÜFT | – |  |
| `asr.a18.riser` | Steigung in Arbeitsstätten | ASR A1.8 Abschnitt 4.5 Treppen | Pflicht | Sekundärquelle | – | Originaltext BAuA nicht automatisiert abrufbar |
| `asr.a18.going` | Auftritt in Arbeitsstätten | ASR A1.8 Abschnitt 4.5 Treppen | Pflicht | Sekundärquelle | – |  |
| `asr.a18.pitch` | Steigungswinkel in Arbeitsstätten | ASR A1.8 Abschnitt 4.5 Treppen | Pflicht | Sekundärquelle | – |  |
| `asr.a18.step-length` | Schrittmaß in Arbeitsstätten | ASR A1.8 Abschnitt 4.5 Treppen | Hinweis | Sekundärquelle | – |  |
| `asr.a18.handrails-both-sides` | Beidseitige Handläufe bei breiten Treppen | ASR A1.8 Abschnitt 4.5 Treppen | Pflicht | Sekundärquelle | – | Quellen uneinheitlich; Grenze 1,50 m im Originaltext prüfen |
| `asr.a23.width.upto5` | Fluchtwegbreite bis 5 Personen | ASR A2.3 Tabelle Mindestbreite der Fluchtwege | Pflicht | UNGEPRÜFT | – | Werte aus Fachliteratur; Originaltext prüfen |
| `asr.a23.width.upto20` | Fluchtwegbreite bis 20 Personen | ASR A2.3 Tabelle Mindestbreite der Fluchtwege | Pflicht | UNGEPRÜFT | – | Werte aus Fachliteratur; Originaltext prüfen |
| `asr.a23.width.upto200` | Fluchtwegbreite bis 200 Personen | ASR A2.3 Tabelle Mindestbreite der Fluchtwege | Pflicht | UNGEPRÜFT | – | Werte aus Fachliteratur; Originaltext prüfen |
| `asr.a23.width.upto300` | Fluchtwegbreite bis 300 Personen | ASR A2.3 Tabelle Mindestbreite der Fluchtwege | Pflicht | UNGEPRÜFT | – | Werte aus Fachliteratur; Originaltext prüfen |
| `asr.a23.width.upto400` | Fluchtwegbreite bis 400 Personen | ASR A2.3 Tabelle Mindestbreite der Fluchtwege | Pflicht | UNGEPRÜFT | – | Werte aus Fachliteratur; Originaltext prüfen |
| `asr.a23.width.over400` | Fluchtwegbreite über 400 Personen | ASR A2.3 Tabelle Mindestbreite der Fluchtwege | Pflicht | UNGEPRÜFT | – |  |
| `din18040.handrails-both-sides` | Handläufe beidseitig (barrierefrei) | DIN 18040-1 Treppen – Handläufe | Pflicht | UNGEPRÜFT | – | Anwendungsbereich in Bürogebäuden (ggf. nur Besucherbereiche) in VwV TB BW prüfen |
| `din18040.handrail-height` | Handlaufhöhe (barrierefrei) | DIN 18040-1 Treppen – Handläufe | Pflicht | UNGEPRÜFT | – |  |
| `din18040.handrail-extension` | Handlauf waagerecht über An- und Austritt hinaus (barrierefrei) | DIN 18040-1 Treppen – Handläufe | Pflicht | UNGEPRÜFT | – |  |
| `din18040.closed-risers` | Offene Stufen ohne Setzstufe (barrierefrei unzulässig) | DIN 18040-1 Treppen – Stufen | Pflicht | UNGEPRÜFT | – |  |
| `din18040.nosing` | Unterschneidung (barrierefrei) | DIN 18040-1 Treppen – Stufen | Pflicht | UNGEPRÜFT | – |  |
| `din18040.step-markings` | Stufenmarkierungen (barrierefrei) | DIN 18040-1 Treppen – Stufenmarkierung | Pflicht | UNGEPRÜFT | – |  |
| `din18040.straight-flights` | Gerade Läufe (barrierefrei) | DIN 18040-1 Treppen – Laufform | Hinweis | UNGEPRÜFT | – |  |
| `lph5.precast.impact-sound` | Trittschall Fertigteiltreppe | DIN 4109-1 Anforderungen an Treppen (Trittschall) | Hinweis | UNGEPRÜFT | – | Anforderung abhängig von Nutzungseinheiten/Trennbauteilen; mit Bauphysik klären |
| `lph5.precast.tolerances` | Toleranzen Fertigteil und Einbau | ASR A1.8 Abschnitt 4.5 Treppen (Grenzwerte inkl. Toleranzen) | Hinweis | Sekundärquelle | – |  |
| `lph5.precast.finish-heights` | Rohbau- und Fertigmaße der Fertigteilstufen | Planungspraxis Fertigteiltreppen | Hinweis | intern | – | Planungshinweis, keine Rechtsquelle |
| `internal.total-rise` | Summe der Steigungen = Geschosshöhe | Geometrieprüfung Konsistenz | Pflicht | intern | – | Interne Plausibilitätsprüfung, keine Rechtsquelle |
