# Aufgabenliste

Abhaken mit `[x]`, sobald der Task grün gepusht ist. Spezifikation zu jedem Punkt in `docs/MASTER_PROMPT.md` (Abschnittsnummern in Klammern). Reihenfolge einhalten. Neue Tasks, die sich ergeben, unten in der passenden Phase ergänzen.

## P0 · Gerüst (§3)

- [ ] T-001 Uhrzeit prüfen (`TZ=Europe/Zurich date`), Start und Branch in `PROGRESS.md`
- [ ] T-002 `Hnd7k02/FX-and-ETD-Learning-File` und `Hnd7k02/Aktien-Lernkarten` flach nach `/tmp` klonen, deren `CLAUDE.md`, `DECISIONS.md`, `package.json` und Struktur lesen
- [ ] T-003 `python3 docs/reference/pm_reference.py` laufen lassen, Ausgabe mit `docs/reference/REFERENCE_VALUES.md` vergleichen
- [ ] T-004 Astro 7, TypeScript strict, Preact, MDX; Node 24 (`.nvmrc`); Basis-Pfad `/Private-Equity-Learning-Tool/`; Astro-Telemetrie aus
- [ ] T-005 ESLint, Prettier, Vitest mit Coverage-Schwelle, Playwright mit axe (Projekte Chromium 390 × 844 mit Touch, Chromium 1440 × 900; WebKit iPhone und iPad nur in CI)
- [ ] T-006 `src/styles/tokens.css` aus `docs/design/tokens.css`, `base.css`, Schriften selbst gehostet (Fontsource, woff2-Subset)
- [ ] T-007 `src/lib/format.ts` (de-CH) mit Tests
- [ ] T-008 i18n mit `defineDict` (de, en vorbereitet), Routen-Helfer
- [ ] T-009 Content-Bausteine aus Forward First übernehmen und anpassen: `Num`, `Fact`, `Formula`, `Derivation`, `Takeaway`, `Callout` (Denkfehler), `Praxis`, `Figure`
- [ ] T-010 Daten aus `docs/input/` nach `src/data/` (typisiert, Schema-Tests), Glossar-Seed übernehmen
- [ ] T-011 Modul-Registry `src/data/modules.ts` (Slugs, Familien, Titel, Abschnitte, Minuten, Labore)
- [ ] T-012 `scripts/lint-content.ts` (Sperrwörter, ß, Prozent-Leerzeichen, abgetippte Zahlen in MDX) und `scripts/check-links.ts`, beide in `npm run check`
- [ ] T-013 CI (`ubuntu-24.04`, Push auf `main` und `claude/**`: check, build, e2e) und Pages-Workflow (Push auf `main`, Quelle «GitHub Actions»)
- [ ] T-014 `LICENSE`, `LICENSE-DATA.md`, README-Grundgerüst, `CLAUDE.md` um Befehle ergänzen; erster grüner Build; Commit und Push

## P1 · Rechenkern (§7)

- [ ] T-101 `irr.ts` (npv, irr mit Bisektion, null ohne Vorzeichenwechsel)
- [ ] T-102 `waterfall.ts` (`distribute`, `singleDealWaterfall`, `americanVsEuropean` mit Clawback)
- [ ] T-103 `fund.ts` (`simulateFund`: Takahashi-Alexander, Gebühren, zeitbasierter European Waterfall, Netto-NAV)
- [ ] T-104 `lbo.ts`
- [ ] T-105 `metrics.ts` (Multiples, KS-PME, Timing, Subscription Line)
- [ ] T-106 `credit.ts`, `secondaries.ts`, `evergreen.ts` (Gate über mehrere Quartale), `pacing.ts` (Superposition, Löser, Denominator-Effekt)
- [ ] T-107 `example.ts` mit den Parametern aus §6
- [ ] T-108 `tests/unit/reference.test.ts`: alle Werte aus `REFERENCE_VALUES.md`
- [ ] T-109 Eigenschaftstests (Summen, Monotonie, Grenzfälle)
- [ ] T-110 `npm run backtest`: mindestens 200 Zufallssätze je Modell gegen die Python-Referenz
- [ ] T-111 `src/lib/nums/` Registry mit den Zahlen des Beispiels für `<Num>`

## P2 · Design-System und Hülle (§4, docs/design)

- [ ] T-201 Layout, Glas-Kopfzeile, Navigation, Footer mit Disclaimer und Autorenzeile, 404-Seite
- [ ] T-202 Startseite: Hero
- [ ] T-203 Fund-Zeitraffer (§8.1) mit Play, Ticker-Zahlen, Phasen, Scrubber, Formeln zum Aufklappen
- [ ] T-204 Lernpfad als J-Kurve (§8.11) mit Vorschaukarte und mobiler Liste
- [ ] T-205 Dunkles Labor-Band mit Mini-Grafiken; Karten «Weiter, wo du warst» und «GP-Atlas»
- [ ] T-206 Modulvorlage: Kopfband, Stepper mit Status, Lesespalte, Pager, Quiz-Komponente, Check-Frage
- [ ] T-207 Labor-Bühne als Komponente: Glow je Familie, Glas-Chips, KPI-Kacheln mit Ticker, Regler, Szenario-Knöpfe, «Was du siehst», «Werte als Tabelle»
- [ ] T-208 Glossar-Popover und Overlay mit `G`
- [ ] T-209 Fortschritt (`dp-progress-v1`, Fallback ohne Speicher)
- [ ] T-210 E2E-Smoke, axe, Screenshots 390/820/1440 angesehen und korrigiert

## P3 · Labore (§8)

- [ ] T-301 Waterfall-Rechner (§8.4) inkl. European/American mit Clawback-Zeitstrahl
- [ ] T-302 LBO-Labor (§8.3)
- [ ] T-303 J-Kurven-Labor (§8.2) inkl. Geisterlinie und Brutto-Netto-Brücke
- [ ] T-304 Kennzahlen-Labor (§8.5) mit vier Tabs
- [ ] T-305 Kapitalstruktur-Stack (§8.6)
- [ ] T-306 Gate-Simulator und Secondary-Rechner (§8.7)
- [ ] T-307 Pacing-Planer (§8.8) inkl. Denominator-Effekt
- [ ] T-308 Struktur-Schema (§8.10)
- [ ] T-309 Risiko-Rendite-Karte (§8.9)
- [ ] T-310 Landkarte (§8.12)
- [ ] T-311 `/labore/` Übersicht und `/labore/{lab}/` Vollbild
- [ ] T-312 Je Labor: E2E (Regler, Szenarien, Tastatur, reduzierte Bewegung), axe, Screenshot angesehen

## P4 · Inhalte (§10, docs/CONTENT_GUIDE.md)

- [ ] T-401 Modul 01 Landkarte
- [ ] T-402 Modul 02 Fondsstruktur
- [ ] T-403 Modul 03 J-Kurve
- [ ] T-404 Modul 04 Buyout & LBO
- [ ] T-405 Modul 05 Waterfall
- [ ] T-406 Modul 06 Kennzahlen
- [ ] T-407 Modul 07 Spektrum
- [ ] T-408 Modul 08 Private Credit
- [ ] T-409 Modul 09 Secondaries, Co-Invest & Evergreen
- [ ] T-410 Modul 10 Portfolio
- [ ] T-411 Glossar auf rund 120 Begriffe, Kategorien, Regex getestet
- [ ] T-412 Über-Seite mit Methodik, Annahmen, Quellenliste, Fortschritt zurücksetzen

Pro Modul gilt: 4 Abschnitte, mindestens ein Denkfehler, Merksatz pro Abschnitt, Check-Frage pro Abschnitt, 4 Quizfragen, Fakten mit Quelle, Labor eingebunden, Screenshot angesehen.

## P5 · GP-Atlas (§9)

- [ ] T-501 Typen und Schema inkl. neuer Felder (Flaggschiff, Produkte für Privatanleger, jeweils mit Quelle)
- [ ] T-502 Galerie mit Filtern, Sortierung und AuM-Vergleich
- [ ] T-503 Profilseiten für alle 11 Häuser
- [ ] T-504 Matrix mit Achsenwahl, Seitenblatt, Label-Kollisionsvermeidung
- [ ] T-505 Heatmap mit Belegen
- [ ] T-506 Vergleich von 2–3 Häusern
- [ ] T-507 «Wer war's?»-Quiz
- [ ] T-508 Recherche: neueste AuM, Flaggschiff-Serien, Produkte für Privatanleger; nur mit Quelle und Datum
- [ ] T-509 Querverweise Module ↔ Atlas, Link zum Börsen-Atlas

## P6 · Qualität (§12)

- [ ] T-601 E2E komplett, axe ohne Verstösse, keine Konsolenfehler
- [ ] T-602 Content-Lint, Link-Check, Backtest grün
- [ ] T-603 Screenshots aller Seiten in 390, 820, 1180, 1440 angesehen, Korrekturen
- [ ] T-604 Unabhängiges Review per Subagent: Fakten, Rechnungen, UI, Barrierefreiheit
- [ ] T-605 README mit Screenshots, Morgenbericht-Entwurf in `PROGRESS.md`

## QA-Loop (§14), bis 03:40 wiederholen

| Runde | Start | Gefundene Fehler | Behoben | Push |
|---|---|---|---|---|
| 1 | | | | |

## P8 · Stretch (erst nach zwei Loop-Runden ohne neue Fehler)

- [ ] T-801 Offline-Einzeldatei nach Forward First (D-08)
- [ ] T-802 Englisch komplett (D-09)
- [ ] T-803 Fünf zusätzliche GP-Kurzprofile mit Belegen (D-10)

## Abschluss (03:40–04:00)

- [ ] T-901 Keine neuen Features mehr
- [ ] T-902 Letzter Durchlauf: check, build, e2e, backtest
- [ ] T-903 Morgenbericht oben in `PROGRESS.md`
- [ ] T-904 Letzter Commit und Push
