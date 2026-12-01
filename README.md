# Dry Powder – Private Markets zum Anfassen

Interaktives Lerntool für Private Markets: zehn Module vom Capital Call bis zum Carry, neun Labore mit live gerechneten Zahlen und ein GP-Atlas mit den grössten Häusern. Drittes Tool nach [Forward First](https://github.com/Hnd7k02/FX-and-ETD-Learning-File) und [Börsen-Atlas](https://github.com/Hnd7k02/Aktien-Lernkarten).

**Status:** im Aufbau. Der Auftrag steht in [`docs/MASTER_PROMPT.md`](docs/MASTER_PROMPT.md), der Stand in [`PROGRESS.md`](PROGRESS.md), die Entscheide in [`DECISIONS.md`](DECISIONS.md).

## Befehle

Node 24 (`.nvmrc`), Python 3 für die Referenz.

| Befehl                                   | Was                                                                                                               |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `npm ci`                                 | Abhängigkeiten installieren                                                                                       |
| `npm run dev`                            | Entwicklungsserver                                                                                                |
| `npm run check`                          | `astro check`, ESLint, Prettier, Vitest mit Coverage (≥ 90 % Zeilen in `src/lib`), Content-Lint, Link-Check       |
| `npm run build`                          | Statische Seite nach `dist/` (Basis-Pfad `/Private-Equity-Learning-Tool/`), danach Link-Check der gebauten Seiten |
| `npm run preview`                        | Gebaute Seite lokal ansehen                                                                                       |
| `npm run e2e`                            | Playwright mit axe gegen die gebaute Seite                                                                        |
| `npm run backtest`                       | Rechenkern gegen die Python-Referenz mit Zufallsparametern                                                        |
| `npm run screenshots`                    | Screenshots aller Seiten in 390, 820, 1180 und 1440 px                                                            |
| `python3 docs/reference/pm_reference.py` | Referenzwerte der Python-Spezifikation                                                                            |

## Lizenz

Code: MIT (`LICENSE`). Texte und Daten: CC BY 4.0 (`LICENSE-DATA.md`).

Nur zu Bildungszwecken. Keine Anlageberatung. Beispielwerte, keine Marktdaten.

Konzept und Produktentscheide: Dario Moffa · Gebaut mit Claude Code
