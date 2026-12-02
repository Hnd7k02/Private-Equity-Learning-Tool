# Aufgabenliste

Abhaken mit `[x]`, sobald der Task grün gepusht ist. Spezifikation zu jedem Punkt in `docs/MASTER_PROMPT.md` (Abschnittsnummern in Klammern). Reihenfolge einhalten. Neue Tasks, die sich ergeben, unten in der passenden Phase ergänzen.

## P0 · Gerüst (§3)

- [x] T-001 Uhrzeit prüfen (`TZ=Europe/Zurich date`), Start und Branch in `PROGRESS.md`
- [x] T-002 `Hnd7k02/FX-and-ETD-Learning-File` und `Hnd7k02/Aktien-Lernkarten` flach nach `/tmp` klonen, deren `CLAUDE.md`, `DECISIONS.md`, `package.json` und Struktur lesen
- [x] T-003 `python3 docs/reference/pm_reference.py` laufen lassen, Ausgabe mit `docs/reference/REFERENCE_VALUES.md` vergleichen
- [x] T-004 Astro 7, TypeScript strict, Preact, MDX; Node 24 (`.nvmrc`); Basis-Pfad `/Private-Equity-Learning-Tool/`; Astro-Telemetrie aus
- [x] T-005 ESLint, Prettier, Vitest mit Coverage-Schwelle, Playwright mit axe (Projekte Chromium 390 × 844 mit Touch, Chromium 1440 × 900; WebKit iPhone und iPad nur in CI)
- [x] T-006 `src/styles/tokens.css` aus `docs/design/tokens.css`, `base.css`, Schriften selbst gehostet (Fontsource, woff2-Subset)
- [x] T-007 `src/lib/format.ts` (de-CH) mit Tests
- [x] T-008 i18n mit `defineDict` (de, en vorbereitet), Routen-Helfer
- [x] T-009 Content-Bausteine aus Forward First übernehmen und anpassen: `Num`, `Fact`, `Formula`, `Derivation`, `Takeaway`, `Callout` (Denkfehler), `Praxis`, `Figure`
- [x] T-010 Daten aus `docs/input/` nach `src/data/` (typisiert, Schema-Tests), Glossar-Seed übernehmen
- [x] T-011 Modul-Registry `src/data/modules.ts` (Slugs, Familien, Titel, Abschnitte, Minuten, Labore)
- [x] T-012 `scripts/lint-content.ts` (Sperrwörter, ß, Prozent-Leerzeichen, abgetippte Zahlen in MDX) und `scripts/check-links.ts`, beide in `npm run check`
- [x] T-013 CI (`ubuntu-24.04`, Push auf `main` und `claude/**`: check, build, e2e) und Pages-Workflow (Push auf `main`, Quelle «GitHub Actions»)
- [x] T-014 `LICENSE`, `LICENSE-DATA.md`, README-Grundgerüst, `CLAUDE.md` um Befehle ergänzen; erster grüner Build; Commit und Push

## P1 · Rechenkern (§7)

- [x] T-101 `irr.ts` (npv, irr mit Bisektion, null ohne Vorzeichenwechsel)
- [x] T-102 `waterfall.ts` (`distribute`, `singleDealWaterfall`, `americanVsEuropean` mit Clawback)
- [x] T-103 `fund.ts` (`simulateFund`: Takahashi-Alexander, Gebühren, zeitbasierter European Waterfall, Netto-NAV)
- [x] T-104 `lbo.ts`
- [x] T-105 `metrics.ts` (Multiples, KS-PME, Timing, Subscription Line)
- [x] T-106 `credit.ts`, `secondaries.ts`, `evergreen.ts` (Gate über mehrere Quartale), `pacing.ts` (Superposition, Löser, Denominator-Effekt)
- [x] T-107 `example.ts` mit den Parametern aus §6
- [x] T-108 `tests/unit/reference.test.ts`: alle Werte aus `REFERENCE_VALUES.md`
- [x] T-109 Eigenschaftstests (Summen, Monotonie, Grenzfälle)
- [x] T-110 `npm run backtest`: mindestens 200 Zufallssätze je Modell gegen die Python-Referenz
- [x] T-111 `src/lib/nums/` Registry mit den Zahlen des Beispiels für `<Num>`

## P2 · Design-System und Hülle (§4, docs/design)

- [x] T-201 Layout, Glas-Kopfzeile, Navigation, Footer mit Disclaimer und Autorenzeile, 404-Seite
- [x] T-202 Startseite: Hero
- [x] T-203 Fund-Zeitraffer (§8.1) mit Play, Ticker-Zahlen, Phasen, Scrubber, Formeln zum Aufklappen
- [x] T-204 Lernpfad als J-Kurve (§8.11) mit Vorschaukarte und mobiler Liste
- [x] T-205 Dunkles Labor-Band mit Mini-Grafiken; Karten «Weiter, wo du warst» und «GP-Atlas»
- [x] T-206 Modulvorlage: Kopfband, Stepper mit Status, Lesespalte, Pager, Quiz-Komponente, Check-Frage
- [x] T-207 Labor-Bühne als Komponente: Glow je Familie, Glas-Chips, KPI-Kacheln mit Ticker, Regler, Szenario-Knöpfe, «Was du siehst», «Werte als Tabelle»
- [x] T-208 Glossar-Popover und Overlay mit `G`
- [x] T-209 Fortschritt (`dp-progress-v1`, Fallback ohne Speicher)
- [x] T-210 E2E-Smoke, axe, Screenshots 390/820/1440 angesehen und korrigiert

## P3 · Labore (§8)

- [x] T-301 Waterfall-Rechner (§8.4) inkl. European/American mit Clawback-Zeitstrahl
- [x] T-302 LBO-Labor (§8.3)
- [x] T-303 J-Kurven-Labor (§8.2) inkl. Geisterlinie und Brutto-Netto-Brücke
- [x] T-304 Kennzahlen-Labor (§8.5) mit vier Tabs
- [x] T-305 Kapitalstruktur-Stack (§8.6)
- [x] T-306 Gate-Simulator und Secondary-Rechner (§8.7)
- [x] T-307 Pacing-Planer (§8.8) inkl. Denominator-Effekt
- [x] T-308 Struktur-Schema (§8.10)
- [x] T-309 Risiko-Rendite-Karte (§8.9)
- [x] T-310 Landkarte (§8.12)
- [x] T-311 `/labore/` Übersicht und `/labore/{lab}/` Vollbild
- [x] T-312 Je Labor: E2E (Regler, Szenarien, Tastatur, reduzierte Bewegung), axe, Screenshot angesehen

## P4 · Inhalte (§10, docs/CONTENT_GUIDE.md)

- [x] T-401 Modul 01 Landkarte
- [x] T-402 Modul 02 Fondsstruktur
- [x] T-403 Modul 03 J-Kurve
- [x] T-404 Modul 04 Buyout & LBO
- [x] T-405 Modul 05 Waterfall
- [x] T-406 Modul 06 Kennzahlen
- [x] T-407 Modul 07 Spektrum
- [x] T-408 Modul 08 Private Credit
- [x] T-409 Modul 09 Secondaries, Co-Invest & Evergreen
- [x] T-410 Modul 10 Portfolio
- [x] T-411 Glossar auf rund 120 Begriffe, Kategorien, Regex getestet
- [x] T-412 Über-Seite mit Methodik, Annahmen, Quellenliste, Fortschritt zurücksetzen

Pro Modul gilt: 4 Abschnitte, mindestens ein Denkfehler, Merksatz pro Abschnitt, Check-Frage pro Abschnitt, 4 Quizfragen, Fakten mit Quelle, Labor eingebunden, Screenshot angesehen.

## P5 · GP-Atlas (§9)

- [x] T-501 Typen und Schema inkl. neuer Felder (Flaggschiff, Produkte für Privatanleger, jeweils mit Quelle)
- [x] T-502 Galerie mit Filtern, Sortierung und AuM-Vergleich
- [x] T-503 Profilseiten für alle 11 Häuser
- [x] T-504 Matrix mit Achsenwahl, Seitenblatt, Label-Kollisionsvermeidung
- [x] T-505 Heatmap mit Belegen
- [x] T-506 Vergleich von 2–3 Häusern
- [x] T-507 «Wer war's?»-Quiz
- [x] T-508 Recherche: neueste AuM, Flaggschiff-Serien, Produkte für Privatanleger; nur mit Quelle und Datum
- [x] T-509 Querverweise Module ↔ Atlas, Link zum Börsen-Atlas

## P6 · Qualität (§12)

- [x] T-601 E2E komplett, axe ohne Verstösse, keine Konsolenfehler
- [x] T-602 Content-Lint, Link-Check, Backtest grün
- [x] T-603 Screenshots aller Seiten in 390, 820, 1180, 1440 angesehen, Korrekturen
- [x] T-604 Unabhängiges Review per Subagent: Fakten, Rechnungen, UI, Barrierefreiheit
- [x] T-605 README mit Screenshots, Morgenbericht-Entwurf in `PROGRESS.md`

## QA-Loop (§14), bis 03:40 wiederholen

| Runde | Start | Gefundene Fehler | Behoben | Push |
|---|---|---|---|---|
| 1 | 22:58 | Inhalt 01–05: ~20 · Inhalt 06–10: ~20 · Konsistenz/Compliance: 39 · Atlas: 5 · UI: ~15 · A11y: 9 | alle bis auf bewusste Ausnahmen (Matrix-Punkte 28 px, D-30) | 23:24–23:59 |
| 2 | 00:00 | | | |

## P8 · Stretch (erst nach zwei Loop-Runden ohne neue Fehler)

- [ ] T-801 Offline-Einzeldatei nach Forward First (D-08) → eigene Phase O (D-47)
- [ ] T-802 Englisch komplett (D-09)
- [x] T-803 Fünf zusätzliche GP-Kurzprofile mit Belegen (D-10, D-39)

## Abschluss (03:40–04:00)

- [ ] T-901 Keine neuen Features mehr
- [ ] T-902 Letzter Durchlauf: check, build, e2e, backtest
- [ ] T-903 Morgenbericht oben in `PROGRESS.md`
- [ ] T-904 Letzter Commit und Push

## Phase O · Offline-HTML (docs/OFFLINE.md, D-47)

Meilensteine M1–M4 aus `docs/OFFLINE.md` §7; nach jedem Task committen und pushen.

- [x] T-1001 Forward First nach `/tmp/ff` klonen, D-13, D-40, D-41, D-42 und den Offline-Code lesen; Plan als D-48 in `DECISIONS.md`
- [x] T-1002 Seitenskripte in `src/client/` als idempotente `init()`-Funktionen; Web-E2E bleibt grün
- [x] T-1003 URL-Helfer für Hash-Routen und normale URLs; Inseln und Skripte, die Query, Anker oder Basis-Pfad lesen, darauf umstellen
- [x] T-1004 `scripts/build-offline.ts`: Seiten packen, Aliasse, Links umschreiben, Schriften und Favicon als Data-URIs, CSP, Grössenlimit
- [x] T-1005 `src/offline/main.tsx`: Router, Insel-Mount aller 24 Inseln, Seitenskripte nach jedem Wechsel, View Transitions mit Fallback (M1: erste lauffähige `release/dry-powder.html` pushen)
- [x] T-1006 Transport-Regel, Bedeutungsbeweis, Mailsimulation, Startdiagnose, Version und byteidentische Kopie (M2)
- [x] T-1007 `playwright.offline.config.ts` und `tests/offline/` (Crawl, Inseln, Regler, Glossar, Anker, Zurück/Vor, Fortschritt, 404, Diagnose, Transport, Grösse, axe)
- [x] T-1008 CI-Jobs «Offline Chromium» und «Offline WebKit iPad», `release.yml` (M3)
- [ ] T-1009 Unabhängige Reviews (PC-Browser, iPad WebKit, Router-Zustand) mit Skeptiker, Befunde beheben (M4)
- [ ] T-1010 QA-Runden mit Screenshots der Datei auf 1440 und 820
- [ ] T-1011 Bericht in `PROGRESS.md`, Pull Request auf `main`
