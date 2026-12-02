# Dry Powder – Private Markets zum Anfassen

Ein helles, interaktives Lerntool für Private Markets: **zehn Module** vom Capital Call bis zum Carry, **neun Labore** auf einem getesteten Rechenkern und ein **GP-Atlas** mit den grössten Häusern. Lernen zuerst, Wow durch interaktive Grafiken mit Sinn. Drittes Tool nach [Forward First](https://github.com/Hnd7k02/FX-and-ETD-Learning-File) (Devisen und Derivate) und [Börsen-Atlas](https://github.com/Hnd7k02/Aktien-Lernkarten) (kotierte Firmen).

**Ansehen:** nach dem Merge auf `main` unter <https://hnd7k02.github.io/Private-Equity-Learning-Tool/>. Lokal: `npm ci && npm run build && npm run preview`.

![Startseite mit Fund-Zeitraffer und Lernpfad als J-Kurve](docs/screenshots/home-1440.png)

|                                                                           |                                                               |
| ------------------------------------------------------------------------- | ------------------------------------------------------------- |
| ![LBO-Labor mit Value-Creation-Bridge](docs/screenshots/lab-lbo-1440.png) | ![Waterfall-Rechner](docs/screenshots/lab-waterfall-1440.png) |
| ![GP-Atlas Matrix](docs/screenshots/atlas-matrix-1440.png)                | ![Modulseite Waterfall](docs/screenshots/module-1440.png)     |

<p>
  <img src="docs/screenshots/home-390.png" alt="Startseite auf dem iPhone" width="260" />
  <img src="docs/screenshots/lab-j-kurve-390.png" alt="J-Kurven-Labor auf dem iPhone" width="260" />
</p>

## Was drin ist

- **Lernpfad** in vier Familien: Mechanik (01 Landkarte, 02 Fondsstruktur, 03 J-Kurve), Rendite (04 Buyout & LBO, 05 Waterfall, 06 Kennzahlen), Strategien (07 Spektrum, 08 Private Credit, 09 Secondaries & Evergreen), Praxis (10 Portfolio). Je vier Abschnitte (Intuition, Mechanik, Rechnen/Labor, In der Praxis), Denkfehler, Merksätze, Check-Fragen und ein Quiz.
- **Labore** auf dunkler Bühne: J-Kurve, LBO, Waterfall, Kennzahlen (Timing, DPI · RVPI · TVPI, PME, Subscription Line), Kapitalstruktur-Stack, Gate-Simulator und Secondary-Rechner, Pacing-Planer, Struktur-Schema, Risiko-Rendite-Karte. Dazu der Fund-Zeitraffer auf der Startseite und die Landkarte der Anlageklassen.
- **GP-Atlas** mit 16 Häusern (elf aus dem Vorgängerprojekt, fünf recherchierte Kurzprofile): Galerie mit AuM-Vergleich, Profile mit Sektor-DNA, Ankerdeals, Flaggschiff-Fonds und Produkten für Privatanleger (beschreibend, mit Quelle), Matrix mit sechs umschaltbaren Achsen, Heatmap, Vergleich und das Pattern-Quiz «Wer war's?». Positionen und Heatmap sind als eigene Einschätzung gekennzeichnet.
- **Glossar** mit über 150 Begriffen, Popover im Text, Suche (Taste `G` auf jeder Seite).
- **Fortschritt** nur im Browser (`localStorage`, ohne Tracking), mit Fallback bei gesperrtem Speicher.

## Bedienung

Regler mit Maus, Finger oder Pfeiltasten; Szenario-Knöpfe wechseln mit Animation, Regler folgen ohne Verzögerung. «Was du siehst» und «Werte als Tabelle» unter jedem Labor. `G` öffnet die Glossar-Suche, `Esc` schliesst. Alles ist mit der Tastatur bedienbar; bei «Bewegung reduzieren» laufen keine Animationen.

## Rechenmodelle in drei Sätzen

Der Beispielfonds folgt dem Yale-Modell (Takahashi-Alexander) in Jahresschritten: Abrufe als Anteil der offenen Zusage, Ausschüttungen mit wachsendem Anteil am NAV, Management Fee auf Zusage und später auf NAV. Der European Waterfall verteilt Ausschüttungen in vier Stufen (Kapital, Hurdle, Catch-up, Split); der Netto-NAV ist der Anteil der Investoren bei einer gedachten Liquidation. Die Beispielfirma zeigt die Value-Creation-Bridge eines LBO aus Wachstum, Multiple und Entschuldung.

Spezifikation ist die Python-Referenz [`docs/reference/pm_reference.py`](docs/reference/pm_reference.py); der TypeScript-Kern in `src/lib/pm` liefert dieselben Zahlen (Referenztests aller Werte in [`REFERENCE_VALUES.md`](docs/reference/REFERENCE_VALUES.md), Backtest mit 250 Zufallsfällen je Modell).

## Struktur

```
src/lib/pm/        Rechenkern (reine Funktionen, getestet)
src/lib/labs/      Logik und Geometrie der Labore
src/lib/nums/      Zahlen-Registry für <Num> in den Texten
src/data/          Module, Labore, GP-Atlas, Glossar, Marktdaten
src/content/       Abschnitte (MDX), Quiz, belegte Fakten, Quellen
src/components/    Bausteine, Inseln (Preact), Labor-Bühne, Atlas, Layout
src/pages/         Routen
scripts/           Content-Lint, Link-Check, Backtest, Screenshots, Test-Server
tests/             unit/ (Vitest), e2e/ (Playwright + axe)
docs/              Auftrag, Aufgaben, Design, Eingaben, Referenz, Recherche, Screenshots
```

Entscheide mit Herkunft stehen in [`DECISIONS.md`](DECISIONS.md), der Stand in [`PROGRESS.md`](PROGRESS.md), der Auftrag in [`docs/MASTER_PROMPT.md`](docs/MASTER_PROMPT.md).

## Befehle

Node 24 (`.nvmrc`), Python 3 für die Referenz.

| Befehl                                   | Was                                                                                                               |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `npm ci`                                 | Abhängigkeiten installieren                                                                                       |
| `npm run dev`                            | Entwicklungsserver                                                                                                |
| `npm run check`                          | `astro check`, ESLint, Prettier, Vitest mit Coverage (≥ 90 % Zeilen in `src/lib`), Content-Lint, Link-Check       |
| `npm run build`                          | Statische Seite nach `dist/` (Basis-Pfad `/Private-Equity-Learning-Tool/`), danach Link-Check der gebauten Seiten |
| `npm run preview`                        | Gebaute Seite lokal ansehen                                                                                       |
| `npm run e2e`                            | Playwright mit axe gegen die gebaute Seite (Chromium 390 und 1440; in CI zusätzlich WebKit iPhone und iPad)       |
| `npm run backtest`                       | Rechenkern gegen die Python-Referenz mit Zufallsparametern                                                        |
| `npm run screenshots`                    | README-Bilder; mit `-- --all` alle Seiten in 390, 820, 1180 und 1440 px                                           |
| `python3 docs/reference/pm_reference.py` | Referenzwerte der Python-Spezifikation                                                                            |

## Lizenz

Code: MIT (`LICENSE`). Texte und Daten: CC BY 4.0 (`LICENSE-DATA.md`). Firmennamen gehören ihren Inhabern; es werden keine Logos verwendet.

Nur zu Bildungszwecken. Keine Anlageberatung. Beispielwerte, keine Marktdaten.

Konzept und Produktentscheide: Dario Moffa · Gebaut mit Claude Code
