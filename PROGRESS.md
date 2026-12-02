# PROGRESS – Dry Powder

## Bericht Phase O: Offline-Datei (2. Dezember 2026)

- **Ergebnis:** `release/dry-powder.html`, **Version 1** vom 02.12.2026, **1.53 MB** (1’603’886 Bytes, Ziel ≤ 3 MB, Grenze 5 MB); `release/dry-powder-v1.html` ist byteidentisch (SHA-256 im Build und in den Tests geprüft). Alle 95 Routen (85 Seiten, 10 Aliasse), alle 24 Inseln, Glossar mit Suche, Popover und «G»-Overlay, GP-Atlas mit 16 Häusern, Quiz und Fortschritt in `localStorage` wie im Web. Kein Netz, kein Server; CSP ohne jeden Netzaufruf.
- **Laden:** Im Branch `claude/brave-thompson-i3se5j` (nach dem Merge auf `main`) die Datei `release/dry-powder.html` öffnen, «Download raw file», per Mail an den Arbeits-PC, dort Doppelklick: öffnet in Chrome oder Edge. Nach dem Merge erzeugt Actions → «Release» → «Run workflow» ein GitHub Release mit der Datei als Download (vorher laufen alle Prüfungen).
- **iPad:** Die Vorschau der Dateien-App führt kein JavaScript aus, und iPadOS öffnet lokale HTML-Dateien nicht im Browser. Der Ladetext sagt das und verlinkt die Website. Auf dem iPad bleibt die Website der Weg (D-49).
- **Transport:** Jedes Byte ist ASCII; nur die Escapes aus dem Mailtest von Forward First; Bedeutungsbeweis (acorn, regexpp), Mailsimulation und Prüfung der geschriebenen Bytes im Build (D-48). Startdiagnose mit gelbem Kasten, wenn die Datei nach 4 s nicht bereit ist (auf langsamen Netzlaufwerken erst bei `DOMContentLoaded`).
- **Tests (CI grün, Commit 68f2ecc):** `npm run check` (1’080 Unit-Tests, Coverage `src/lib` über 99 %), Build und Backtest; Web-E2E auf allen vier Geräten (Chromium 390 und 1440, WebKit iPhone 224 und iPad 223 bestanden); Offline-E2E über `file://` mit gesperrtem Netz: «Offline Chromium» (1440 und 390) 101 bestanden, «Offline WebKit iPad» (hoch und quer) 105 bestanden. Übersprungene Fälle laufen gezielt nur in einem Projekt oder nur auf Touch.
- **Härtung (M4):** Drei unabhängige Reviews (PC-Browser, iPad WebKit, Router-Zustand), jeder Befund von einem separaten Skeptiker nachgestellt: 24 verschiedene Befunde bestätigt, keiner widerlegt, alle bis auf einen behoben, jeder mit Regressionstest (D-49). Einige Korrekturen verbessern auch die Website (Glas in Safari 17, 44-px-Regler auf iOS, Popover am unteren Rand, Druck der Labore, Legende im Waterfall-Labor).
- **Offen:** Test auf den echten Geräten (Arbeits-PC mit Edge, iPad); das Atlas-Quiz beginnt nach Zurück eine neue Runde (bekannter Unterschied, D-49); tatsächliche Browser-Untergrenze Safari bzw. iPadOS 16.4 und Chrome 111; Silbentrennung an Bindestrichen auf dem Handy (aus Phase D).
- **Pull Request:** offen auf `main`, nicht gemergt.

## Morgenbericht

- **Fertig:** Phase D (Design-Uplift) auf allen Seitentypen: Startseite mit Hero «Fonds-Monitor», selbstzeichnendem Zeitraffer und sichtbarem Fortschritt; Lab-Kit 2 für alle 9 Labore (eigene Regler, KPI-Delta zur Basis, Tooltips mit Herleitung, Basis als Geisterlinie, Bottom Sheet auf dem Handy); GP-Atlas mit 16 Häusern (AuM-Blasen, Feder, Seitenblatt, Deal-Zeitstrahl, Heatmap-Belege); Modulseiten mit Seitenleiste ab 1180 px, Merksatz-Karte und Grafik in jedem Abschnitt; globaler Kopf, Icon-Set, 404 mit J-Kurve, Glossar als Lexikon.
- **Prüfung vor dem letzten Push:** `npm run check`, Build, Backtest (0 Abweichungen) und alle E2E-Tests auf Chromium 390 und 1440 mit axe grün; JavaScript pro Seite höchstens rund 92 KB gzip (Atlas-Matrix), Budget 120 KB.
- **Fünf neue GP-Profile** (Apollo, Ares, Thoma Bravo, Ardian, Hg) mit Quellen; ein unabhängiger Faktencheck fand 23 Punkte, alle korrigiert (D-39).
- **Zeit:** Um etwa 02:00 erreichten alle Agents das Nutzungslimit, der Worker startete neu und lief erst um 06:25 weiter. Danach keine neuen Features, nur bereits grün committete Arbeit zusammengeführt und geprüft (D-45).
- **Offen:** einzelne Feinschliff-Punkte aus den Kritiken (siehe «Phase D: offen»), WebKit läuft nur in der CI (letzter Lauf vor Batch 2: nur ein iPad-Überlauf im Atlas, inzwischen behoben, aber noch nicht in der CI bestätigt).
- **Nach-Runde (02.12., ab 07:30, mit Freigabe):** Die CI zum Endstand der Nacht war rot (13 Fehler: Zeitraffer-Quelle, WebKit-Telefonerkennung in den Tests, Reglerfüllung bei reduzierter Bewegung, Fokus der Becken, Lernpfad-Breakpoint). Alles behoben, dazu die Wertblase auf deaktivierten Reglern, ein verschluckter Tipp auf «Regler» direkt nach dem Laden und ein wackeliger axe-Lauf auf der Startseite; die CI läuft jetzt in fünf parallelen Jobs (D-46).
- **Live:** <https://hnd7k02.github.io/Private-Equity-Learning-Tool/> (PR #1 gemergt, Pages aktiv, CI auf `main` grün).
- **Nächster Auftrag:** Phase O ist erledigt, siehe «Bericht Phase O» oben.
- **Bitte prüfen:** Ansicht der neuen Startseite und eines Labors auf dem eigenen Handy; offene Fragen zu den GP-Daten unten.
- **Ansehen:** Vorher/Nachher-Screenshots in `docs/screenshots/before/` und `docs/screenshots/after/`, README-Bilder neu; lokal `npm ci && npm run build && npm run preview`.

### Vorher/Nachher (wichtigste Seiten)

| Seite                             | Vorher                                                                                                             | Nachher                                                                                                                                                                                                                                                                                                        |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Startseite                        | Hero mit leerer rechter Hälfte, Zeitraffer ohne Tooltips, «0 %» als Fortschritt, Lab-Raster mit Löchern            | Hero «Fonds-Monitor» (Kapitalfluss Du → Fonds → Firmen → zurück, Zählwerk-KPIs, J-Kurve), Zeitraffer zeichnet sich selbst mit Tooltip pro Jahr, Tiefpunkt und Break-even mit Führungslinien, Jahr im Chart ziehbar; Lernpfad als Fortschrittskurve mit «Du bist hier»; Labor-Band mit Hauptkachel; Atlas-Reihe |
| Labore (alle 9)                   | Regler 28 px ohne Basis, KPIs ohne Vergleich, nur Pacing mit Tooltip, auf dem Handy Regler weit unter dem Diagramm | Regler mit Familienfarbe, Ticks, Wertblase, Basis-Kerbe und Reset; KPI-Delta zur Basis; Tooltips mit Formel und Werten; Basis als Geisterlinie; Anmerkungen; feste KPI-Leiste und Bottom Sheet auf dem Handy                                                                                                   |
| GP-Atlas Matrix                   | 11 gleich grosse Punkte, Feder kaputt, Profil verdeckt den Punkt                                                   | 16 Häuser als AuM-Blasen (kotiert/partnergehalten), Quadranten mit Anzahl, Gleiten mit Feder, Hover-Karte, Seitenblatt                                                                                                                                                                                         |
| GP-Atlas Profil, Galerie, Heatmap | Textlastig, Deals als Liste, Belege nur per Klick                                                                  | Profilkopf mit Fakten-Leiste und AuM-Lineal, Deal-Zeitstrahl als Grafik, reichere Karten, Heatmap-Belege bei Hover und animierte Sortierung                                                                                                                                                                    |
| Modulseiten                       | Lesespalte mit leerem Drittel ab 1180 px, 24 von 40 Abschnitten ohne Grafik                                        | Seitenleiste mit Abschnitten, Kernzahlen und Begriffen; Grafik in jedem Abschnitt (z. B. 05/2 «Vier Becken»); Merksatz-Karte; Schritt-Karten; Quiz mit Mikroanimation und Score-Ring                                                                                                                           |
| 404, Glossar, Über                | Kurze 404, Glossar 52’700 px hoch auf dem Handy                                                                    | 404 «Tiefpunkt erreicht.» mit J-Kurve; Glossar als Lexikon mit fester Suche (18’700 px); Über mit Inhaltsleiste und Fortschrittsraster                                                                                                                                                                         |

## Stand

- Phase: P0–P6 fertig, QA-Runden 1 und 2 abgeschlossen, Phase D (Design-Uplift) abgeschlossen, Phase O (Offline-Datei) abgeschlossen
- Start der Nacht-Session: Dienstag, 1. Dezember 2026, 21:39 (Europe/Zurich)
- Branch: `claude/brave-thompson-i3se5j`
- Vor jedem Push: `npm run check` und `npm run build` grün im sauberen Worktree; E2E der betroffenen Bereiche auf Chromium 390 und 1440 (CI zusätzlich WebKit iPhone und iPad)

Vorbereitet (1. Dezember 2026): Konzept und Designrichtung vom Auftraggeber abgenommen, Master-Prompt, Aufgabenliste, Content Guide, Designreferenz mit Tokens, bereinigte GP-Daten, Python-Referenz mit Referenzwerten.

## Phasen

| Phase                      | Status | Notiz                                                                                              |
| -------------------------- | ------ | -------------------------------------------------------------------------------------------------- |
| P0 Gerüst                  | fertig | Astro 7, TS strict, Preact, MDX, Vitest, Playwright + axe, CI, Pages-Workflow                      |
| P1 Rechenkern              | fertig | `src/lib/pm`, Backtest gegen Python-Referenz: 250 Fälle je Modell, 0 Abweichungen                  |
| P2 Design-System und Hülle | fertig | Tokens, Kopf, Footer, Glossar-Overlay, Fortschritt                                                 |
| P3 Labore                  | fertig | 9 Labore auf dem Rechenkern                                                                        |
| P4 Inhalte                 | fertig | 10 Module × 4 Abschnitte + Quiz, Glossar mit 155 Begriffen, Quellen                                |
| P5 GP-Atlas                | fertig | Galerie, Profile, Matrix, Heatmap, Vergleich, Quiz                                                 |
| P6 Qualität                | fertig | Lints, Coverage ≥ 90 %, E2E mit axe auf allen Seitentypen                                          |
| QA-Loop                    | fertig | Runde 1 (Reviews, Touch, Tastatur, Bewegung) und Runde 2 (Didaktik, Layout, WebKit)                |
| Phase D Design-Uplift      | fertig | Kritiken je Bereich, Umsetzung in sieben Bereichen, zwei geprüfte Batches (D-37, D-40 bis D-45)    |
| P8 Stretch                 | fertig | Fünf weitere GP-Profile mit Faktencheck (D-39)                                                     |
| Phase O Offline-Datei      | fertig | `release/dry-powder.html` Version 1, 1.53 MB, Reviews mit Skeptiker, PR auf `main` (D-47 bis D-49) |

## Phase D: Design-Uplift

Ablauf: Vorher-Screenshots aller Seiten (Auswahl in `docs/screenshots/before/`), fünf Design-Kritiker ohne eigene Bauerfahrung (Start, Labore, GP-Atlas, Module, Mobile 390) mit priorisierten Listen, dann Umsetzung je Bereich in eigenen Worktrees und Zusammenführung nach Prüfung.

| Zeit  | Was                                                                                                  | Ergebnis |
| ----- | ---------------------------------------------------------------------------------------------------- | -------- |
| 00:16 | QA-Runde 2: Didaktik-Korrekturen in allen 10 Modulen                                                 | gepusht  |
| 00:17 | Startseite: Hero «Fonds-Monitor» (Kapitalfluss Du → Fonds → Firmen → zurück, Zählwerk-KPIs, J-Kurve) | gepusht  |
| 00:18 | Vorher-Screenshots gesichert                                                                         | gepusht  |
| 00:23 | Modulseiten: Merksatz einheitlich, leere Absätze, schmale Tabellen auf dem Handy                     | gepusht  |
| 00:28 | E2E: WebKit-Fehler der CI behoben (404-Konsole, axe nach Übergängen, Lernpfad nach Viewport)         | gepusht  |
| 00:29 | Entscheide D-36 bis D-38, Phasentabelle aktualisiert                                                 | gepusht  |
| 01:08 | Labore: Chart-Kit mit Tooltips und Herleitung, Basis als Geisterlinie (LBO, Kapitalstruktur)         | gepusht  |
| 01:48 | Global: Icon-Set, einzeiliger Kopf, 404 mit J-Kurve, Glossar als Lexikon, Über-Seite                 | gepusht  |
| 02:06 | Batch 1: Startseite, Labor-Diagramme, fünf GP-Häuser, Atlas-Matrix, Modul-Seitenleiste, Grafiken     | gepusht  |
| 06:25 | Worker nach Nutzungslimit neu gestartet; Frist 04:00 vorbei, nur noch Zusammenführung grüner Arbeit  | –        |
| 06:45 | Batch 2 und Lab-System: Regler 2.0, KPI-Delta, Bottom Sheet, Atlas-Feinschliff, Modul-Feinschliff    | gepusht  |

### Phase D: offen

Nicht mehr umgesetzt, weil die Agents um etwa 02:00 das Nutzungslimit erreichten (Reihenfolge nach Wirkung):

- Silbentrennung an Bindestrichen auf dem Handy («J-|Kurve», «Catch-|up»): ein Rehype-Schritt, der kurze Komposita in `.nobr` setzt (Klasse liegt in `base.css` bereit).
- Modul-Feinschliff aus der Layout-QA: verschachtelte `<p>` in Praxis-Boxen (01/4, 02/4, 10/4), Formeln in 04/3 und 06/3 auf dem Handy umbrechen, fette Absätze in 10/4 als Überschriften, die vierspaltige Tabelle in 07/3 auf dem Handy.
- Icon-Set noch nicht überall übernommen (Quiz, Risiko-Rendite-Karte, Landkarte, Lernpfad); einige Labels unter 11 px (`.lab-tile-tag`, `.rr-fam`, einzelne Atlas-Labels).
- ~~Quell-IDs mit Personennamen in Ankern~~: erledigt, Autorennamen wissenschaftlicher Quellen sind erlaubt (D-46).
- Die unabhängige Abschluss-QA (sechs Blickwinkel) brach am Limit ab; WebKit (iPhone, iPad) prüft erst die CI nach dem letzten Push.

## Log

| Zeit (Europe/Zurich) | Was                                                                                        | Ergebnis                                            |
| -------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| 21:39                | Start, Dokumente gelesen                                                                   | Branch `claude/brave-thompson-i3se5j`               |
| 21:45                | T-002 Geschwister-Repos nach `/tmp` geklont, `CLAUDE.md`, `DECISIONS.md`, Struktur gelesen | ok                                                  |
| 21:46                | T-003 `python3 docs/reference/pm_reference.py`                                             | Exit 0, Ausgabe identisch mit `REFERENCE_VALUES.md` |
| 00:29                | T-803: fünf GP-Kurzprofile (Apollo, Ares, Thoma Bravo, Ardian, Hg), Quiz q32 bis q41       | Branch `feat/gp-atlas-five-houses`, Tests grün      |
| 08:20 (02.12.)       | Nach-Runde: CI-Fehler behoben, CI in Check-Job und vier E2E-Jobs aufgeteilt (D-46)         | lokal Check, Build, E2E Chromium 390/1440 grün      |

## Offene Fragen

_Fakten ohne belastbare Quelle, Entscheide, die der Auftraggeber prüfen sollte._

- **Quellen-Links prüfen:** Die Sandbox konnte nur `www.sec.gov` direkt öffnen. Alle anderen Quellen (Geschäftsberichte der Häuser, Preqin, McKinsey, IMF, FCA, Bundesrat, FINMA, NACUBO, Jefferies) wurden über die Websuche gegengeprüft (Titel, URL, Datum und Zahl stimmten über mehrere Treffer überein), aber nicht im Original geöffnet. Details in `docs/research/RESEARCH_NOTES.md`.
- Treemap im Modul 01 nutzt Preqin-Zahlen per Ende 2023 (neuere Aufteilung nach Anlageklasse aus einer einzigen Quelle nicht gefunden).
- Offen aus der Recherche: Dry Powder aller Private-Markets-Fonds, Anteil Privatanleger 2025/26, Schulden/EBITDA in LBOs, Quartilsspanne zwischen Managern (Modul 06), Allokationen von Pensionskassen, mehrere Lancierungsjahre von Produkten.
- Secondaries-Volumen stammen aus einem Marktbericht einer Investmentbank (nur als Quelle genannt, nicht als Akteur im Text) – bitte bestätigen.
- Ungeprüftes Lehrbuchwissen im Modul 02 (bitte gegenlesen): Zahlungsfrist im Capital Call Notice «meist rund zehn Geschäftstage»; Abwahl «For Cause» mit tieferer Schwelle als No-Fault Divorce; Gebührenrabatt für frühe Zusagen; Steuertransparenz der Limited Partnership; Vergleich mit der Schweizer Kommanditgesellschaft.
- Modul 08: IMF- und BIS-Seiten waren gesperrt; die zwei IMF-Zitate sind über Suchauszüge geprüft. Ein BIS-Artikel 2026 sieht andere Wachstumstreiber von Private Credit als das IMF; der Text folgt dem IMF.
- Modul 09: EUR-Lex, fedlex und FCA waren gesperrt; ELTIF-2.0-Details über mehrere Sekundärquellen geprüft, Quelle ist die Verordnung selbst. Die Grenzen der BVV 2 für Pensionskassen fehlen deshalb.
- GP-Atlas, fünf neue Kurzprofile (D-39): Grösse und Final Close von Hg Saturn 4 nicht belegt; Hg-AuM ohne Stichtag; Ardian-AuM ist «verwaltet oder beraten»; kein Privatanleger-Produkt von Thoma Bravo gefunden; Final Close von Ares SDL IV offen. Faktencheck vom 02.12.2026 eingearbeitet (23 Korrekturen, u. a. Status von ADT, Intel Fab 34, Floor & Decor und SolarWinds). Details in `docs/research/RESEARCH_NOTES.md`, Fragen 14–18.
- Forward First: Die Pages-Adresse zeigt nicht das Tool (es wird als Offline-Datei über GitHub Releases verteilt); Modul 10 verlinkt darum das Repo.

## So siehst du das Ergebnis an

- **Online:** nach dem Merge des Branches `claude/brave-thompson-i3se5j` auf `main` deployt `.github/workflows/pages.yml` automatisch nach <https://hnd7k02.github.io/Private-Equity-Learning-Tool/> (einmalig: Settings → Pages → Source «GitHub Actions»).
- **Lokal:** `npm ci && npm run build && npm run preview`, dann <http://localhost:4321/Private-Equity-Learning-Tool/>.
- **Tests:** `npm run check`, `npm run e2e -- --project=chromium-390 --project=chromium-1440`, `npm run backtest`.
