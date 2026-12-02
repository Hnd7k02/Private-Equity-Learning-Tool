# CLAUDE.md – Dry Powder

Lies zuerst diese Datei, dann `PROGRESS.md` (wo wir stehen) und `DECISIONS.md` (warum etwas so ist). Der ganze Auftrag steht in `docs/MASTER_PROMPT.md`, die Aufgabenliste in `docs/TASKS.md`. Vorbild für Stack, Tooling und Design sind die öffentlichen Repos «Forward First» (`Hnd7k02/FX-and-ETD-Learning-File`) und «Börsen-Atlas» (`Hnd7k02/Aktien-Lernkarten`).

## Produkt in einem Satz

Ein helles, interaktives Lerntool für Private Markets: zehn Module vom Capital Call bis zum Carry, neun Labore auf einem getesteten Rechenkern und ein GP-Atlas mit den grössten Häusern. Lernen zuerst, Wow durch interaktive Grafiken mit Sinn.

## Aktueller Auftrag: Phase O (Offline-HTML)

Die Website ist live (GitHub Pages). Jetzt entsteht zusätzlich eine einzige Offline-Datei `release/dry-powder.html` für den Arbeits-PC und das iPad, nach dem Vorbild von Forward First. Auftrag: `docs/OFFLINE.md`, Aufgaben: `docs/TASKS.md` («Phase O»), Entscheid D-47.

- Durcharbeiten ohne Rückfragen; Entscheide in `DECISIONS.md`, Stand in `PROGRESS.md`.
- Nach jedem abgeschlossenen Task committen und pushen, mindestens alle 30 Minuten. Nur grüne Stände pushen.
- Meilensteine so, dass jederzeit eine brauchbare Datei im Branch liegt (`docs/OFFLINE.md` §7). Die Website und ihre Tests bleiben unverändert grün.
- Am Ende Pull Request auf `main` öffnen, nicht mergen.

## Regeln, die immer gelten

- **Privat und öffentlich.** Kein Bezug zum Arbeitgeber des Auftraggebers, keine internen Begriffe oder Produktpaletten einer Bank, keine Personennamen (Ausnahmen: Autorenzeile in Footer und README; Autorinnen und Autoren wissenschaftlicher Quellen in Quellenangaben und Modellnamen, z. B. «Takahashi und Alexander (2002)», D-46). Content-Lint erzwingt das.
- **Lernhilfe, keine Anlageberatung.** Footer und Über-Seite: «Nur zu Bildungszwecken. Keine Anlageberatung. Beispielwerte, keine Marktdaten.» Produkte von GPs nur beschreibend, ohne Performance, ohne Zeichnungslinks.
- **Zahlen-Integrität.** Jede Zahl aus `src/lib/pm` oder `src/data`; in MDX nur `<Num>` bzw. `<Fact>`. Die Python-Referenz `docs/reference/pm_reference.py` ist die Spezifikation des Rechenkerns.
- **Fakten-Integrität.** Statistiken, Marktgrössen, Fondsgrössen, Regulierung nur mit Quelle und Datum in `src/content/sources.md`. Unsicher: weglassen, offene Frage in `PROGRESS.md`.
- **GP-Daten sind Eingabe** (`docs/input/`). Positionen und Heatmap sind eigene Einschätzungen und im UI so gekennzeichnet.
- **Formate de-CH** über `src/lib/format.ts`: USD 1’000’000, 8 % mit geschütztem Leerzeichen, 1.67×, typografisches Minus.
- **Sprache:** Deutsch, Schweizer Schreibweise (ss statt ß), Du-Form, kurze Sätze. Branchenbegriffe bleiben englisch.
- **Design:** Richtung A «Zeitstrahl» mit dezenten Akzenten aus C «Nachtflug» (`docs/design/README.md`, Tokens in `src/styles/tokens.css`). Hell, weisse Karten, schwarze Pills; Labore auf dunkler Bühne; höchstens eine dunkle Fläche pro Seite; kein Neon, kein Dark Mode.
- **Grafiken:** handgeschriebenes SVG, interaktiv und aufwendig, mit `aria-label` und Textalternative. Werte, die einem Regler folgen, ohne Verzögerung.
- **Barrierefreiheit:** WCAG 2.2 AA, echte Buttons, Links und Inputs mit Labels, Fokus sichtbar, Touch-Ziele ≥ 44 px, `prefers-reduced-motion`, kein horizontaler Scroll ab 390 px.
- **Keine schweren Libraries, keine Netzaufrufe zur Laufzeit.** Fortschritt in `localStorage` mit Fallback.

## Stack und Befehle

Astro 7 (static) · TypeScript strict · Preact-Inseln · MDX · Vitest · Playwright + axe · ESLint · Prettier · Node 24. GitHub Pages mit Basis-Pfad `/Private-Equity-Learning-Tool/`.

Sandbox: `export PATH=/opt/node24/bin:$PATH` (Node 24 vor Node 22). `@playwright/test` 1.63.0 passt zum vorinstallierten Chromium in `/opt/pw-browsers`; WebKit läuft nur in CI.

- `npm run check` = `astro check` + ESLint + Prettier-Check + Vitest mit Coverage (≥ 90 % Zeilen in `src/lib`) + `lint:content` (`scripts/lint-content.ts`: Sperrwörter, ß, Prozent-Leerzeichen, abgetippte Zahlen in MDX) + `lint:links` (`scripts/check-links.ts`). Der Exit-Code entscheidet.
- `npm run build` = Astro-Build nach `dist/` (Basis-Pfad `/Private-Equity-Learning-Tool/`), danach Link-Check der gebauten Seiten.
- `npm run e2e` = Playwright gegen `astro preview` (braucht vorher `npm run build`): Chromium 390 × 844 mit Touch und 1440 × 900, in CI zusätzlich WebKit iPhone und iPad; axe in jedem Test. Lokal: `npm run e2e -- --project=chromium-390 --project=chromium-1440`.
- `npm run backtest` = TypeScript-Kern gegen `docs/reference/pm_reference.py` mit ≥ 200 Zufallssätzen je Modell (`scripts/backtest.ts`, Seed als Argument).
- `npm run screenshots` = Screenshots aller Seiten (390, 820, 1180, 1440) nach `docs/screenshots/`.
- Referenz: `python3 docs/reference/pm_reference.py`.

## Wo was liegt

- `docs/MASTER_PROMPT.md` Auftrag · `docs/OFFLINE.md` Auftrag Phase O · `docs/TASKS.md` Aufgaben · `docs/CONTENT_GUIDE.md` Schreibregeln · `docs/design/` Designreferenz und Tokens · `docs/input/` GP-Daten, Quiz, Glossar-Seed · `docs/reference/` Python-Referenz und Referenzwerte.
- `src/lib/pm/` Rechenkern (reine Funktionen) · `src/lib/format.ts` Formate · `src/lib/progress.ts` Fortschritt (`dp-progress-v1`) · `src/lib/nums/` Zahlen-Registry für `<Num>`.
- `src/data/modules.ts` Module · `src/data/labs.ts` Labore · `src/data/gp/` GP-Atlas (JSON aus `docs/input`, Typen, Zugriff) · `src/data/glossary.ts` Glossar.
- `src/content/modules/{slug}/de/{1..4}.mdx` Abschnitte · `src/content/quiz/{slug}.ts` Quiz und Check-Fragen · `src/content/facts/` belegte Fakten · `src/content/sources.md` (+ `sources/*.md`) Quellen.
- `src/components/content/` MDX-Bausteine (Num, Fact, Formula, Derivation, Takeaway, Callout, Praxis, Figure, Gloss) · `islands/` Preact-Inseln · `figures/` Astro-Wrapper · `lab/` Labor-Bühne · `atlas/` GP-Atlas · `layout/` Kopf, Footer.
- `src/i18n/` UI-Strings (`defineDict`) und Routen-Helfer (`withBase`) · `src/styles/` Tokens, Basis-CSS, `dp.css`.
- `scripts/` Lints, Backtest, Screenshots · `tests/unit` Vitest · `tests/e2e` Playwright + axe.

## Arbeitsweise

- Kleine Conventional Commits auf Englisch.
- Jede Entscheidung in `DECISIONS.md`: `D-xx · Datum · Herkunft`, dann Frage, Entscheid, Grund. `PROGRESS.md` aktuell halten.
- Exit-Codes prüfen, nicht Zusammenfassungen. Screenshots wirklich ansehen.
- Unsicher? Entscheiden, die Wahl in `src/config.ts` änderbar halten und in `DECISIONS.md` notieren.
