# PROGRESS – Dry Powder

## Morgenbericht

_Wird bis 03:55 ausgefüllt: höchstens 10 Zeilen. Was fertig ist, was offen ist, was gebraucht wird, wie man es ansieht._

## Stand

- Phase: P0–P6 fertig, QA-Runden 1 und 2 abgeschlossen, **Phase D (Design-Uplift) läuft**
- Start der Nacht-Session: Dienstag, 1. Dezember 2026, 21:39 (Europe/Zurich)
- Branch: `claude/brave-thompson-i3se5j`
- Vor jedem Push: `npm run check` und `npm run build` grün im sauberen Worktree; E2E der betroffenen Bereiche auf Chromium 390 und 1440 (CI zusätzlich WebKit iPhone und iPad)

Vorbereitet (1. Dezember 2026): Konzept und Designrichtung vom Auftraggeber abgenommen, Master-Prompt, Aufgabenliste, Content Guide, Designreferenz mit Tokens, bereinigte GP-Daten, Python-Referenz mit Referenzwerten.

## Phasen

| Phase                      | Status    | Notiz                                                                                      |
| -------------------------- | --------- | ------------------------------------------------------------------------------------------ |
| P0 Gerüst                  | fertig    | Astro 7, TS strict, Preact, MDX, Vitest, Playwright + axe, CI, Pages-Workflow              |
| P1 Rechenkern              | fertig    | `src/lib/pm`, Backtest gegen Python-Referenz: 250 Fälle je Modell, 0 Abweichungen          |
| P2 Design-System und Hülle | fertig    | Tokens, Kopf, Footer, Glossar-Overlay, Fortschritt                                         |
| P3 Labore                  | fertig    | 9 Labore auf dem Rechenkern                                                                |
| P4 Inhalte                 | fertig    | 10 Module × 4 Abschnitte + Quiz, Glossar mit 155 Begriffen, Quellen                        |
| P5 GP-Atlas                | fertig    | Galerie, Profile, Matrix, Heatmap, Vergleich, Quiz                                         |
| P6 Qualität                | fertig    | Lints, Coverage ≥ 90 %, E2E mit axe auf allen Seitentypen                                  |
| QA-Loop                    | fertig    | Runde 1 (Reviews, Touch, Tastatur, Bewegung) und Runde 2 (Didaktik, Layout, WebKit)        |
| Phase D Design-Uplift      | in Arbeit | Kritiken je Bereich, Umsetzung parallel: Start, Labore, GP-Atlas, Module, Grafiken, Global |
| P8 Stretch                 | in Arbeit | Fünf weitere GP-Profile (eigener Branch, Merge nur nach Prüfung)                           |

## Phase D: Design-Uplift

Ablauf: Vorher-Screenshots aller Seiten (Auswahl in `docs/screenshots/before/`), fünf Design-Kritiker ohne eigene Bauerfahrung (Start, Labore, GP-Atlas, Module, Mobile 390) mit priorisierten Listen, dann Umsetzung je Bereich in eigenen Worktrees und Zusammenführung nach Prüfung.

| Zeit  | Was                                                                                                  | Ergebnis |
| ----- | ---------------------------------------------------------------------------------------------------- | -------- |
| 00:16 | QA-Runde 2: Didaktik-Korrekturen in allen 10 Modulen                                                 | gepusht  |
| 00:17 | Startseite: Hero «Fonds-Monitor» (Kapitalfluss Du → Fonds → Firmen → zurück, Zählwerk-KPIs, J-Kurve) | gepusht  |
| 00:18 | Vorher-Screenshots gesichert                                                                         | gepusht  |
| 00:23 | Modulseiten: Merksatz einheitlich, leere Absätze, schmale Tabellen auf dem Handy                     | gepusht  |
| 00:28 | E2E: WebKit-Fehler der CI behoben (404-Konsole, axe nach Übergängen, Lernpfad nach Viewport)         | gepusht  |

## Log

| Zeit (Europe/Zurich) | Was                                                                                        | Ergebnis                                            |
| -------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| 21:39                | Start, Dokumente gelesen                                                                   | Branch `claude/brave-thompson-i3se5j`               |
| 21:45                | T-002 Geschwister-Repos nach `/tmp` geklont, `CLAUDE.md`, `DECISIONS.md`, Struktur gelesen | ok                                                  |
| 21:46                | T-003 `python3 docs/reference/pm_reference.py`                                             | Exit 0, Ausgabe identisch mit `REFERENCE_VALUES.md` |
| 00:29                | T-803: fünf GP-Kurzprofile (Apollo, Ares, Thoma Bravo, Ardian, Hg), Quiz q32 bis q41       | Branch `feat/gp-atlas-five-houses`, Tests grün      |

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
