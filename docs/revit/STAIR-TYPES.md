# Revit 2025 – Treppentypen für Bürogebäude in BW (Stufe L1)

Automatisch erzeugt aus Regelwerk **bw-office v0.1.0** mit `pnpm revit:presets` – nicht von Hand bearbeiten.
Werte = wirksamer Rahmen der Regeln **abzüglich Konstruktionszuschlag** (Grenzwerte der ASR A1.8 gelten inkl. Toleranzen).

> Die Werte stützen sich teilweise auf noch nicht freigegebene Regeln (siehe docs/rules/RULES.md). Revit prüft nur einen Teil:
> maximaler Auftritt (ASR 32 cm), Steigungswinkel, Handläufe, Umwehrung, Brandschutz usw. prüft nur das Treppen-Tool.

## Typen (Systemfamilie „Fertigteiltreppe“ / Precast Stair)

| Typname | Einsatz | Maximale Setzstufenhöhe | Minimale Auftrittstiefe | Minimale Laufbreite | nur im Tool geprüft | maßgebende Regeln |
|---|---|---|---|---|---|---|
| `BW-Buero_notwendig_B1000` | Notwendige Treppe, bis 20 Personen auf dem Fluchtweg | 185 mm | 265 mm | 1.000 mm | Auftritt ≤ 315 mm | asr.a18.riser, asr.a18.going, lbo.28.4.width |
| `BW-Buero_notwendig_B1200` | Notwendige Treppe, 21–200 Personen auf dem Fluchtweg | 185 mm | 265 mm | 1.200 mm | Auftritt ≤ 315 mm | asr.a18.riser, asr.a18.going, asr.a23.width.upto200 |
| `BW-Buero_nicht-notwendig` | Zusätzliche (nicht notwendige) Treppe, z. B. interne Verbindung | 185 mm | 265 mm | 500 mm | Auftritt ≤ 315 mm | asr.a18.riser, asr.a18.going, din18065.width.additional |

**Berechnungsregeln → Treppenrechner** (für alle Typen):

| Einstellung | Wert |
|---|---|
| Treppenrechner für Steigungsberechnung verwenden | ja |
| Berechnung | 1 × Auftrittstiefe + 2 × Setzstufenhöhe |
| Zielergebnis | 630 mm |
| Maximales Ergebnis | 650 mm |
| Minimales Ergebnis | 590 mm |

_Parameterbezeichnungen der deutschen Oberfläche bitte am Bildschirm abgleichen (englisch: Maximum Riser Height, Minimum Tread Depth, Minimum Run Width, Calculation Rules / Stair Calculator)._

## Einrichtung in Revit 2025 (einmalig, dann in der Bürovorlage .rte speichern)

1. **Gemeinsame Parameter:** Verwalten → Gemeinsam genutzte Parameter → Datei `revit/Treppennachweis_SharedParameters.txt` wählen.
2. **Projektparameter:** Verwalten → Projektparameter → die `TN_*`-Parameter als **Exemplarparameter** der Kategorie **Treppen** hinzufügen (Gruppe z. B. „Identitätsdaten“).
3. **Treppentypen:** Treppe → Systemfamilie „Fertigteiltreppe“ → Typ duplizieren → Namen und Werte aus der Tabelle oben eintragen.
4. **Bauteilliste Treppen** mit: Tatsächliche Anzahl Setzstufen, Tatsächliche Setzstufenhöhe, Tatsächliche Auftrittstiefe, Typ, `TN_Status`, `TN_Steigungsverhaeltnis`, `TN_Regelwerk`.
5. **Beschriftung:** Treppen-Beschriftung mit `TN_Steigungsverhaeltnis` (z. B. „20 Stg. 18/27“).

Bis zum Add-in (Stufe L3) werden die `TN_*`-Werte aus dem Treppennachweis von Hand übertragen.

## Gemeinsame Parameter (Gruppe „Treppennachweis“)

| Parameter | Typ | Bedeutung |
|---|---|---|
| `TN_Status` | Text | Ergebnis Treppennachweis: erfuellt / nicht erfuellt / unvollstaendig |
| `TN_Entwurfsstand` | Ja/Nein | Ja = Nachweis stuetzt sich auf nicht freigegebene Regeln |
| `TN_Steigungsverhaeltnis` | Text | z. B. 20 Stg. 18/27 |
| `TN_Funktion` | Text | notwendig / nicht notwendig |
| `TN_Regelwerk` | Text | Regelkatalog und Version, z. B. bw-office v0.1.0 |
| `TN_Stichtag` | Text | Stichtag der Rechtslage (JJJJ-MM-TT) |
| `TN_Pruefdatum` | Text | Datum der Pruefung (JJJJ-MM-TT) |
| `TN_Hinweise` | Text | Offene Punkte / Abweichungen |
