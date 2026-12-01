# Dry Powder: Master-Prompt für Claude Code

Version 1.0 · 1. Dezember 2026 · Konzept und Produktentscheide: Dario Moffa

Du baust **Dry Powder**, ein interaktives Lerntool für Private Markets: von der Fondsstruktur über Capital Calls, J-Kurve, Buyout und Waterfall bis zu Private Credit, Secondaries, Evergreen-Fonds und Portfolio-Bau. Dazu ein **GP-Atlas** mit den grössten Häusern. Es ist das dritte Tool einer Reihe: Forward First (FX und Derivate) und Börsen-Atlas (kotierte Firmen) existieren schon und sind Vorbild für Stack, Tooling und Design.

**Leitidee: Lernen zuerst, Wow durch interaktive Grafiken mit Sinn.** Der Auftraggeber ist ausdrücklich Fan von aufwendigen, interaktiven Grafiken. Investiere dort Zeit. Storytelling bleibt ein durchgehendes Rechenbeispiel im Hintergrund, keine Handlung (D-04).

Lies dieses Dokument vollständig, danach in dieser Reihenfolge: `docs/TASKS.md`, `docs/design/README.md`, `docs/CONTENT_GUIDE.md`, `docs/input/README.md`, `docs/reference/REFERENCE_VALUES.md`, `DECISIONS.md`, `PROGRESS.md`. Erst dann beginnst du.

---

## 0. Nachtmodus: So arbeitest du in dieser Session

Diese Session läuft unbeaufsichtigt über Nacht. Der Auftraggeber schläft und will am Morgen ein fertiges, schönes, durchdachtes und fehlerfreies Tool sehen.

1. **Zeitfenster bis 04:00 Uhr Schweizer Zeit (Mittwoch, 2. Dezember 2026).** Prüfe die Uhrzeit beim Start und nach jedem Task mit `TZ=Europe/Zurich date`. Ab 03:40 beginnst du nichts Grosses mehr; bis 03:55 sind Abschlussprüfung, `PROGRESS.md` mit Morgenbericht und der letzte Push erledigt.
2. **Budget voll nutzen.** Der Auftraggeber will das verbleibende Opus-Kontingent dieser Woche vollständig in dieses Tool stecken. Hör nicht früh auf. Bist du vor 04:00 mit allen Phasen fertig, gehst du in den QA-Loop (Abschnitt 14) und wiederholst ihn, bis 04:00 ist oder das Limit erreicht ist.
3. **Keine Rückfragen.** Niemand antwortet heute Nacht. Entscheide selbst, halte jede Wahl änderbar (in `src/config.ts` oder einem klar benannten Konfigurationsobjekt) und trage sie in `DECISIONS.md` ein (Herkunft «Claude»). Offene Fragen kommen in `PROGRESS.md`.
4. **Sichern, sichern, sichern.** Die Session kann jederzeit enden, wenn das Limit erreicht ist. Deshalb: nach jedem abgeschlossenen Task committen und pushen, mindestens alle 30 Minuten. Push nur grüne Stände (`npm run check` mit Exit-Code 0). Bekommst du einen Task nicht grün, stell die Änderungen zurück (`git stash` oder eigener Branch), notiere das Problem in `PROGRESS.md` und mach mit dem nächsten Task weiter.
5. **Branch.** Arbeite auf dem Branch, den die Session vorgibt (z. B. `claude/…`). CI läuft auf `main` und `claude/**`. Das Pages-Deployment läuft nur von `main`; der Auftraggeber merged am Morgen. In `PROGRESS.md` steht, wie man das Ergebnis vorher ansieht.
6. **Unabhängige Prüfung.** Wenn du Subagents starten kannst, nutze sie für Reviews, die nicht von dir selbst stammen dürfen: Fakten-Check der Inhalte, Rechen-Check gegen die Python-Referenz, UI-Review anhand von Screenshots, Barrierefreiheit. Ein Agent prüft nie seine eigene Arbeit. Parallel Inhalte entwerfen lassen ist erlaubt; du integrierst und prüfst.
7. **Gedächtnis im Repo.** `CLAUDE.md` (Regeln), `DECISIONS.md` (Entscheide), `PROGRESS.md` (Stand) sind angelegt. Halte sie aktuell, damit eine neue Session nahtlos weitermachen kann.
8. **Exit-Codes, nicht Zusammenfassungen.** Ein Task ist fertig, wenn die Befehle mit 0 enden, nicht wenn es fertig aussieht.
9. **Commits:** klein, sprechend, Conventional Commits auf Englisch (`feat:`, `fix:`, `test:`, `docs:`, `data:`, `chore:`, `ci:`).

## 1. Produkt

**In einem Satz:** Ein helles, interaktives Lerntool für Private Markets, das vom Capital Call bis zum Carry jede Zahl live rechnet und mit einem GP-Atlas zeigt, wer in der Branche was kann.

**Zielgruppe:** Einsteigerinnen und Einsteiger in Banking und Wealth Management, Studierende, der Auftraggeber selbst. Portfolio-Projekt für Bewerbungen.

**Ziele V1**
- 10 Module in 4 Familien, je 4 Abschnitte plus Quiz (Abschnitt 10).
- Fund-Zeitraffer auf der Startseite und 9 Labore (Abschnitt 8), alle auf einem geprüften Rechenkern.
- GP-Atlas mit Galerie, Profil, Matrix, Heatmap, Vergleich und Pattern-Quiz (Abschnitt 9).
- Glossar mit rund 120 Begriffen, Popovers im Text, Suche.
- Fortschritt lokal im Browser.
- Deutsch, alle UI-Strings übersetzbar vorbereitet.
- Deployment als statische Seite auf GitHub Pages, nutzbar auf iPhone, iPad und Desktop.
- Ein Repo, das als Beleg taugt: Tests, Entscheide mit Herkunft, saubere Doku.

**Nicht-Ziele V1:** Login, Backend, Dark Mode, Live-Marktdaten, Anlageempfehlungen, Produktvergleiche oder -bewertungen, Tracking, Analytics, CMS, Kommentare.

## 2. Leitplanken (nicht verhandelbar)

- **Privat und öffentlich.** Kein Bezug zum Arbeitgeber des Auftraggebers, keine internen Begriffe, Systeme, Prozesse, Produktpaletten oder Kundenbezüge irgendeiner Bank. Keine Personennamen im Tool, in Daten, Doku, Commits oder Screenshots. Einzige Ausnahme: Autorenzeile in Footer und README «Konzept und Produktentscheide: Dario Moffa · Gebaut mit Claude Code».
- **Content-Lint im Build.** `npm run lint:content` (Teil von `npm run check`, prüft alles unter `src/`) scheitert bei: Wörtern aus der Sperrliste `docs/input/blocklist-sha256.json` (die Wörter stehen dort nur als SHA-256-Hash, damit sie selbst nicht im öffentlichen Repo auftauchen: Text in Kleinbuchstaben in Wörter aus Buchstaben, Ziffern und Bindestrich zerlegen, jedes Wort hashen, vergleichen), «ß», «\d%» ohne geschütztes Leerzeichen und abgetippten Zahlen in MDX ausserhalb von `<Num>`/`<Fact>` (Muster aus Forward First übernehmen). Personennamen prüft das unabhängige Review (T-604).
- **Disclaimer** im Footer jeder Seite und auf der Über-Seite: «Nur zu Bildungszwecken. Keine Anlageberatung. Beispielwerte, keine Marktdaten.»
- **Produkte nur beschreibend.** Produkte von GPs (z. B. Evergreen-Fonds für Privatanleger) erscheinen nur als Beispiele: Name, Anlageklasse, Struktur, Lancierungsjahr, Quelle. Keine Performance, keine Gebührenvergleiche, keine Zeichnungslinks, Hinweis «Beispiele zur Veranschaulichung, keine Empfehlung».
- **Zahlen-Integrität.** Jede Zahl in UI und Text kommt aus dem Rechenkern (`src/lib/pm`) oder aus Daten (`src/data`). In MDX nur `<Num of="…" />`. Ausnahme: belegte Fakten über `<Fact id="…" />` mit Quelle.
- **Fakten-Integrität.** Marktgrössen, Statistiken, Fondsgrössen, Regulierung, Ereignisse nur mit Quelle und Datum in `src/content/sources.md`. Lehrbuchwissen ist erlaubt, Erfundenes nicht. Unsicher: weglassen, offene Frage in `PROGRESS.md`. Recherchiere mit Web-Suche, wo nötig, und bevorzuge Primärquellen (Geschäftsberichte, Regulatoren, grosse Branchenstudien).
- **Eigene Einschätzungen kennzeichnen.** Positionen in der GP-Matrix, Heatmap-Stufen und Watch-outs sind Einschätzungen. Das UI sagt das dort, wo sie erscheinen.
- **Schweizer Formate** über `src/lib/format.ts`: de-CH, ’ als Tausendertrenner, Punkt als Dezimalzeichen, typografisches Minus, «USD 1’000’000», «USD 2.4 Mio.», «USD 1’346 Mrd.», «8 %» mit geschütztem Leerzeichen, Multiples «1.67×». Nie von Hand formatieren.
- **Sprache:** Deutsch, Schweizer Schreibweise, Du-Form, kurze Sätze. Branchenbegriffe bleiben englisch (Capital Call, Carried Interest, Hurdle, Catch-up, Dry Powder, Continuation Fund); das Glossar erklärt sie.
- **Barrierefreiheit:** WCAG 2.2 AA. Echte `<button>`, `<a>`, `<input>` mit Labels, sichtbare Fokusringe, Touch-Ziele ≥ 44 px, `prefers-reduced-motion` überall, kein horizontaler Seiten-Scroll ab 390 px. Jede Grafik mit `aria-label` und Textalternative.
- **Keine schweren Libraries.** Grafiken als handgeschriebenes SVG, Gesten mit Pointer Events, Animationen mit CSS und kleiner eigener Logik. Keine Netzaufrufe zur Laufzeit (Schriften selbst gehostet).

## 3. Tech-Stack und Struktur

- **Astro 7** (statisch) + **TypeScript strict** + **Preact**-Inseln + **MDX**. CSS mit Custom Properties aus `docs/design/tokens.css`, kein Tailwind, keine UI-Bibliothek.
- **Tests:** Vitest (Unit, Coverage ≥ 90 % Zeilen in `src/lib`), Playwright (E2E) mit `@axe-core/playwright`, ESLint, Prettier, `astro check`. Node 24 (`.nvmrc`).
- **Vorlagen wiederverwenden.** Klone die öffentlichen Geschwister-Repos flach nach `/tmp` und übernimm, was passt, statt neu zu erfinden: `Hnd7k02/FX-and-ETD-Learning-File` (Forward First: Content-Bausteine Num/Fact/Formula/Derivation/Takeaway/Callout/Figure, Glossar-Popover, Quiz, Fortschrittsmodell, `defineDict`, Format-Helfer, Lints, Offline-Build) und `Hnd7k02/Aktien-Lernkarten` (Börsen-Atlas: Pages-Workflow mit Basis-Pfad, Federn, Glas, Playwright-Projekte, Datenprüfung). Herkunft in `DECISIONS.md` vermerken.
- **Auslieferung:** GitHub Pages über GitHub Actions, Basis-Pfad `/Private-Equity-Learning-Tool/`. Offline-Einzeldatei nach dem Vorbild Forward First ist Stretch-Ziel (D-08).

```
src/
  lib/pm/          Rechenkern: reine Funktionen, kein DOM (Abschnitt 7)
  lib/format.ts    Zahlen- und Datumsformate de-CH
  lib/progress.ts  Fortschrittsmodell
  lib/nums/        Zahlen-Registry für <Num> pro Modul
  data/            Module-Registry, GP-Daten (aus docs/input), Glossar
  content/         Module (MDX), Quiz, Fakten, sources.md
  components/      Astro-Komponenten, content/ (MDX-Bausteine), islands/ (Preact), figures/ (Wrapper)
  i18n/            UI-Strings (de; en vorbereitet)
  pages/           Routen
  styles/          tokens.css, base.css
scripts/           lint-content.ts, check-links.ts, screenshots.ts, backtest.ts
tests/             unit/, e2e/
docs/              MASTER_PROMPT.md, TASKS.md, CONTENT_GUIDE.md, design/, input/, reference/, screenshots/
```

**Befehle (in P0 einrichten):** `npm run check` (astro check, ESLint, Prettier, Vitest mit Coverage, Content-Lint), `npm run build`, `npm run preview`, `npm run e2e`, `npm run backtest` (TypeScript-Kern gegen Python-Referenz mit Zufallsparametern), `npm run screenshots`.

**Sandbox-Hinweise** (aus den Geschwister-Repos): Node 24 liegt je nach Umgebung in `/opt/node24/bin` oder `~/.local/bin` und muss vor Node 22 in den `PATH`. Playwright-Chromium liegt in `/opt/pw-browsers`; die Version von `@playwright/test` muss dazu passen. In der Sandbox gibt es kein WebKit; WebKit läuft in CI. Astro-Telemetrie aus, kein Netz im Build.

## 4. Design (verbindlich)

Vollständig in `docs/design/README.md`. Kurz:

- **Richtung A «Zeitstrahl»** als Grundgerüst (nah an Forward First): hell, weisse Karten auf `#f4f5f7`, schwarze Pill-Buttons, Glas-Kopfzeile, Plus Jakarta Sans plus JetBrains Mono für Zahlen.
- **Dezente Akzente aus C «Nachtflug»:** dunkle Labor-Bühne mit Raster und weichem Glow in der Familienfarbe für jedes Labor; Lernpfad als J-Kurve auf der Startseite; Labor-Kacheln mit Mini-Grafiken als ein dunkles Band; zweite H1-Zeile in Blau. Höchstens eine dunkle Fläche pro Seite.
- **GP-Atlas-Interaktion aus B:** Matrix mit umschaltbaren Achsen, Klick öffnet Profil.
- **Farbsemantik fix:** Abrufe orange, Ausschüttungen blau, J-Kurve schwarz, NAV blaue Fläche, LP blau, GP orange. Familien: Mechanik blau, Rendite violett, Strategien orange, Praxis teal.
- **Einen Tick futuristischer als der Börsen-Atlas:** Ticker-Zahlen, die beim Wechsel rollen, Blueprint-Raster hinter Charts, Glasflächen, Federn. Kein Neon, keine Effekte ohne Lerninhalt.

**Startseite (Reihenfolge):** Kopfzeile · Hero (Chip, H1 «Private Markets / zum Anfassen.», Lead, zwei Buttons) · Fund-Zeitraffer-Karte (8.1) · Lernpfad als J-Kurve mit Vorschaukarte (8.11) · dunkles Labor-Band mit Kacheln · Karten «Weiter, wo du warst» und «GP-Atlas» · Footer.

**Modulseite:** Kopfband (Breadcrumb, Familien-Chip, Titel, Lead, Abschnitts-Stepper mit Status) · Lesespalte 680 px · Figures und Labore in voller Breite 1080 px · Callouts · Check-Frage · Zurück/Weiter.

**Übergänge:** Station im Lernpfad wächst in den Modulkopf (View Transitions API mit Fallback). Regler ohne Verzögerung. Zustandswechsel mit Feder.

## 5. Seiten, Navigation, Fortschritt

**Routen:**
- `/` Startseite
- `/module/{slug}/1/` bis `/4/` und `/module/{slug}/quiz/`; `/module/{slug}/` leitet auf Abschnitt 1 um
- `/labore/` Übersicht aller Labore und `/labore/{lab}/` jedes Labor in voller Breite (dieselbe Insel wie im Modul, gut zum Vorführen)
- `/gp-atlas/` (Galerie), `/gp-atlas/matrix/`, `/gp-atlas/heatmap/`, `/gp-atlas/vergleich/`, `/gp-atlas/quiz/`, `/gp-atlas/{id}/` (Profil)
- `/glossar/` mit Suche (`?q=`), A–Z und Kategorien
- `/ueber/` Über, Methodik (Rechenmodelle, Annahmen, Einschätzungen im Atlas), Quellen, Fortschritt zurücksetzen
- 404-Seite im selben Design

**Modul-Slugs:** `01-landkarte`, `02-fondsstruktur`, `03-j-kurve`, `04-buyout-lbo`, `05-waterfall`, `06-kennzahlen`, `07-spektrum`, `08-private-credit`, `09-secondaries-evergreen`, `10-portfolio`.

**Fortschritt** in `localStorage` (Schlüssel `dp-progress-v1`), nur im Browser, ohne Tracking, mit Fallback, wenn der Speicher gesperrt ist:
- Abschnitt erledigt, wenn sein Ende sichtbar war (IntersectionObserver).
- Modul erledigt, wenn sein Quiz mit mindestens 3 von 4 bestanden ist.
- Fortschritt in Prozent = (erledigte Abschnitte + bestandene Quiz) / 50.
- Startseite zeigt Prozent, Status jeder Station und «Weiter, wo du warst». «Weiterlernen» führt zum ersten offenen Abschnitt.

**Tastatur:** `G` öffnet die Glossar-Suche als Overlay, `Esc` schliesst. Pfeiltasten bewegen Regler. Alles ist ohne Maus bedienbar.

## 6. Durchgehendes Rechenbeispiel (Single Source of Truth)

Definiert in `src/lib/pm/example.ts`, im UI immer als «Beispielfonds» bzw. «Beispielfirma» gekennzeichnet, «Beispielwerte, keine Marktdaten». Keine Personen, keine Handlung.

**Beispielfonds** (Buyout, fiktiv): Fondsgrösse USD 1 Mrd., Vintage 2026, Laufzeit 10 + 2 Jahre, Investitionsperiode 5 Jahre. Zusage der Beispiel-LP: **USD 1’000’000**. Management Fee 2 % der Zusage in den Jahren 1–5, danach 1.5 % des NAV. European Waterfall mit 8 % Hurdle, 100 % Catch-up, 20 % Carry. Cashflows nach Takahashi-Alexander: Abrufraten 25 %, 33.3 %, danach 50 % der offenen Zusage; Bow 2.5; Brutto-Wertzuwachs 15.5 % p.a.

**Beispielfirma** (LBO, fiktiv): EBITDA USD 20 Mio., Kauf zum 10-fachen EBITDA, Leverage 5× EBITDA, EBITDA-Wachstum 8 % p.a., Exit nach 5 Jahren zum 10-fachen, Schuldenabbau 8 % der Anfangsschuld pro Jahr.

**Kernergebnisse** (vollständig in `docs/reference/REFERENCE_VALUES.md`): Tiefpunkt der J-Kurve in Jahr 4 bei −USD 796’324 · Break-even in Jahr 8 · Brutto-MOIC 2.173× und Brutto-IRR 15.50 % · Netto-TVPI 1.674× und Netto-IRR 10.87 % · Gebühren USD 160’206 · Carry USD 168’435 · KS-PME gegen 7 %-Beispielindex 1.192 · LBO: Equity 100 → 233.87, MOIC 2.339×, IRR 18.52 %.

## 7. Rechenkern `src/lib/pm`

Reine, getestete Funktionen ohne DOM. Die Python-Referenz `docs/reference/pm_reference.py` ist die Spezifikation; die TypeScript-Implementierung muss dieselben Zahlen liefern.

| Datei | Inhalt |
|---|---|
| `irr.ts` | `npv`, `irr` (Bisektion, robust, gibt `null` ohne Vorzeichenwechsel), Annualisierung |
| `fund.ts` | `simulateFund(params)`: Takahashi-Alexander mit Gebühren, zeitbasierter European Waterfall, Netto-NAV per hypothetischer Liquidation; Zeilen pro Jahr und Zusammenfassung (Brutto/Netto, Gebühren, Carry) |
| `waterfall.ts` | `distribute(state, cash, terms)` mit den vier Stufen, `singleDealWaterfall(...)`, `americanVsEuropean(...)` mit Clawback |
| `lbo.ts` | `lbo(params)`: EV, Schulden, Equity rein/raus, Bridge (Wachstum, Multiple, Entschuldung), MOIC, IRR |
| `metrics.ts` | DPI, RVPI, TVPI, MOIC, KS-PME, optional Direct Alpha, Timing-Beispiele, Effekt einer Subscription Line |
| `credit.ts` | Verlustverteilung im Kapitalstruktur-Stack, Kupon (Basiszins + Spread), erwarteter Verlust (PD × LGD) |
| `secondaries.ts` | Rendite beim Kauf mit Abschlag auf den NAV |
| `evergreen.ts` | Gate über mehrere Quartale: Anträge, Auszahlung, Quote, Warteschlange, Liquiditätsreserve |
| `pacing.ts` | NAV-Aufbau aus jährlichen Zusagen (Superposition von Jahrgängen), Löser für die Zusage, die eine Zielquote erreicht, Denominator-Effekt |
| `example.ts` | Parameter des Beispielfonds und der Beispielfirma |

**Tests:**
- `tests/unit/reference.test.ts`: alle Werte aus `REFERENCE_VALUES.md` mit den dort genannten Toleranzen.
- Eigenschaften: LP + GP = verteilter Betrag; bei vollem Catch-up GP-Anteil am Gewinn = Carry; höherer Exit-Multiple → höherer MOIC; Abrufe ≤ Zusage; NAV am Laufzeitende ≈ 0; IRR einer Zahlungsreihe mit NPV 0.
- `npm run backtest`: vergleicht den TypeScript-Kern für mindestens 200 zufällige Parametersätze je Modell mit der Python-Referenz (Python per `python3` aufrufen und JSON austauschen). Abweichungen über Toleranz lassen den Befehl scheitern.

## 8. Signature-Interaktionen

Alle Labore: dunkle Bühne (Ausnahme 8.1 und 8.11, die hell bleiben), Regler mit Label, Wert und Einheit, Szenario-Knöpfe, KPI-Kacheln mit Ticker-Zahlen, Text darunter mit «Was du siehst» zum Aufklappen, «Werte als Tabelle» zum Aufklappen, Link «Im Labor öffnen» zur Vollbild-Seite. Regler folgen ohne Verzögerung, Szenario-Wechsel animiert mit Feder. Auf dem Handy: Regler unter der Grafik, Grafik zuerst.

### 8.1 Fund-Zeitraffer (Startseite, Modul 03 Abschnitt 1)
Gespeist von `simulateFund(example)`. Phasen-Schalter Abrufe (J1–3) · Tiefpunkt (J4–5) · Exits (J6–8) · Bilanz (J9–12), KPI-Kacheln Fondsjahr, DPI, TVPI, Netto-IRR, kumulierter Netto-Cashflow. Chart: Abrufe als Balken nach unten, Ausschüttungen nach oben, NAV als Fläche, J-Kurve als Linie; Zukunft gedimmt; Scrubber-Linie mit Punkt und Jahres-Pill; Markierungen Tiefpunkt und Break-even. **Play** zeichnet die 12 Jahre in 10 Sekunden (Linie wächst, Zahlen rollen mit), Pause und Weiter. Jahresregler, Pfeiltasten, Tippen auf ein Jahr. «Formeln aufklappen». Reduzierte Bewegung: keine Animation, direkter Sprung.

### 8.2 J-Kurven-Labor (Modul 03)
Regler: Abruftempo (erste Rate 10–50 %, danach 30–70 %), Ausschüttungsprofil (Bow 1.5–4), Wertzuwachs (0–25 %), Laufzeit (8–15 Jahre), Management Fee (0–2.5 %), Ansicht Brutto/Netto. Szenarien: Basis · Schnelle Abrufe · Späte Exits · Ohne Gebühren · Krise (Wertzuwachs 3 %). Das Basisszenario bleibt als feine graue Geisterlinie sichtbar. KPIs: Tiefpunkt (Jahr, Betrag), Break-even-Jahr, Netto-TVPI, Netto-IRR, Gebühren, Carry. Dazu eine Brutto-zu-Netto-Brücke (Brutto-MOIC → Gebühren → Carry → Netto-TVPI) als kleine Bridge.

### 8.3 LBO-Labor (Modul 04)
Wie `docs/design/C-Labor.dc.html`: Einstiegs-Multiple, Leverage, EBITDA-Wachstum, Exit-Multiple, Schuldenabbau, Haltedauer. Szenarien: Basisfall · Multiple −2× · Nullwachstum · Mehr Hebel. Value-Creation-Bridge (Equity rein → Wachstum → Multiple → Entschuldung → Equity raus) mit wachsenden Balken; negative Beiträge orange nach unten. KPIs MOIC, IRR, EV beim Exit, Schulden beim Exit. Ab Leverage > 6× ein Warnchip «hoher Hebel: kleiner Puffer». Umschalter «absolut / Anteil an der Wertsteigerung».

### 8.4 Waterfall-Rechner (Modul 05)
Wie `docs/design/A-Modul.dc.html`, auf der dunklen Bühne: Brutto-Multiple, Haltedauer, Hurdle, Carry, Catch-up (0 / 50 / 100 %). Die vier Stufen als Kaskade, die sich beim Wechsel Stufe für Stufe füllt («das Wasser fliesst»), LP blau, GP orange, Beträge und Prozent. Ergebniskacheln LP total mit Multiple und IRR, GP-Carry mit Anteil am Gewinn, Status «Hurdle erreicht / verfehlt». Umschalter **European / American** mit dem Zwei-Deal-Beispiel aus der Referenz: Zeitstrahl Jahr 0–5, Carry American in Jahr 2, Clawback am Ende, Carry European in Jahr 5.

### 8.5 Kennzahlen-Labor (Modul 06)
Vier Tabs: **Timing** (gleicher Multiple 2.0×, Haltedauer 1–10 Jahre → IRR-Kurve), **DPI · RVPI · TVPI** (gestapelte Balken pro Jahr aus dem Beispielfonds, Jahresregler), **PME** (Beispielindex mit Rendite 0–15 % p.a., KS-PME als Tacho mit Zone unter/über 1, Erklärung), **Subscription Line** (Verzögerung 0–24 Monate, Kosten 0–8 % → IRR steigt, Multiple sinkt). Sparklines in den KPI-Kacheln.

### 8.6 Kapitalstruktur-Stack (Modul 08)
Vertikaler Stack des Unternehmenswerts: Senior, Mezzanine, Equity (Grössen verstellbar). Regler «Rückgang des Unternehmenswerts» 0–90 %: Der Verlust frisst sich von oben (Equity) nach unten, schraffiert, Verlustquote pro Tranche. Daneben Kupon-Rechner (Basiszins + Spread) und erwarteter Verlust (PD × LGD), Umschalter Unitranche (Senior und Mezzanine verschmelzen, Mischkupon).

### 8.7 Gate-Simulator und Secondary-Rechner (Modul 09)
Evergreen-Fonds mit NAV 100: Rücknahmeanträge pro Quartal (0–25 %), Gate (2–10 % pro Quartal), Liquiditätsreserve (0–20 %), 4–8 Quartale, Szenario «Rücknahmewelle». Grafik: beantragt vs. ausbezahlt pro Quartal, Warteschlange, die sich überträgt, Quote. Zweiter Tab Secondary: Kaufpreis in % des NAV (60–110 %), NAV-Wachstum, Haltedauer → MOIC und IRR, Vergleich «zum NAV gekauft».

### 8.8 Pacing-Planer (Modul 10)
Portfoliogrösse, Zielquote Private Markets (5–30 %), Wachstum des übrigen Portfolios, jährliche Zusage (oder Knopf «Zusage für Zielquote berechnen»). Grafik: NAV des Programms als gestapelte Flächen nach Jahrgang, Linie der Zielquote, Linie der offenen Zusagen. Schalter «Börsenkorrektur −20 % in Jahr X» zeigt den Denominator-Effekt (Quote springt, obwohl nichts gekauft wurde).

### 8.9 Risiko-Rendite-Karte (Modul 07)
Strategien als Felder auf zwei Achsen: Illiquidität/Laufzeit und typisches Renditeziel. Nur mit Quelle quantitativ; ohne belastbare Quelle qualitative Achsen (niedrig, mittel, hoch). Antippen öffnet eine Karte mit Steckbrief (Venture, Growth, Buyout, Private Credit Senior und Mezzanine, Infrastruktur Core bis Value-add, Real Estate Core bis Opportunistic, Secondaries) und Querverweis auf Häuser im GP-Atlas.

### 8.10 Struktur-Schema (Modul 02)
Interaktives Schema: LPs → Fonds (LP/GP) → Management Company → Portfoliofirmen. Knöpfe zeigen nacheinander die Geldflüsse an (Zusage, Abruf, Investition, Gebühr, Exit, Ausschüttung, Carry), jeder mit kurzer Erklärung. Knoten antippen öffnet die Rolle. Darunter die wichtigsten Klauseln des Fondsvertrags als Aufklapp-Karten (Laufzeit, Investitionsperiode, Management Fee, Carry und Hurdle, GP Commitment, Key Person, No-Fault Divorce, Side Letter und MFN). Als Diagramm aus HTML-Elementen plus SVG-Linien, nicht als ein grosses Bild.

### 8.11 Lernpfad als J-Kurve (Startseite)
Wie `docs/design/C-Start.dc.html`: Linie in Familienfarben, Stationen als Buttons mit Status (offen, angefangen, erledigt), gestrichelte Lote zur Beschriftungszeile, darunter die Vorschaukarte der gewählten Station. Unter 900 px eine vertikale Liste mit Aufklapp-Vorschau.

### 8.12 Landkarte (Modul 01)
Karte der Anlageklassen (Equity/Debt × Unternehmen/Sachwerte) zum Antippen, Umschaltkarte Public vs. Private (Liquidität, Bewertung, Information, Gebühren, Zugang, Kontrolle) und Marktgrösse als Treemap nur mit belegter Quelle und Stand.

## 9. GP-Atlas

**Daten:** `docs/input/gp-atlas.json`, `gp-quiz.json`, `glossary-seed.json` nach `src/data/` übernehmen, typisieren, mit Schema-Prüfung (Vitest). Regeln in `docs/input/README.md`.

**Ansichten:**
- **Galerie** (`/gp-atlas/`): Karten mit Ticker-Kachel oder Monogramm (keine Logos), Name, Region, AuM mit Stand, Recognition Cue, Sektor-DNA-Leiste, Chip kotiert/partnergehalten. Filter-Chips (Region, Grösse, Generalist/Spezialist/Thematisch, kotiert) und Sortierung (AuM, Gründung, Name). Oben ein AuM-Grössenvergleich als horizontale Balken mit Stand.
- **Profil** (`/gp-atlas/{id}/`): Kopf mit Chips (Börse und Ticker, Region, Segment, Spezialisierung), KPI-Box (AuM, Kennzahl, Stand, Quelle), Recognition Cue dunkel, Felder als Aufklapp-Sektionen (DNA offen, Rest zu), Sektor-DNA mit Beleg beim Antippen, Ankerdeals als kleiner Zeitstrahl mit Status-Chips, «Flaggschiff und Produkte» (nach Recherche, mit Quelle und Hinweis), Watch-outs, Link «Mehr im Börsen-Atlas» bei kotierten Häusern (`https://hnd7k02.github.io/Aktien-Lernkarten/`), Vor/Zurück.
- **Matrix**: 2D-Streudiagramm mit 6 umschaltbaren Achsen, Klick auf ein Haus öffnet das Profil als Seitenblatt, Achsen-Erklärung, Label-Kollisionsvermeidung, Tastaturbedienung (Punkte als Buttons in sinnvoller Reihenfolge).
- **Heatmap**: 11 × 6, Dichte nach Stufe, Beleg beim Antippen, Sortierung nach Sektor.
- **Vergleich**: 2–3 Häuser nebeneinander, gleiche Feldreihenfolge, Unterschiede hervorgehoben.
- **«Wer war's?»**: Pattern-Quiz aus `gp-quiz.json`: pro Runde 6 Fragen (je 2 pro Schwierigkeit, möglichst verschiedene Häuser und Kategorien), 4 Optionen inklusive des Verwechslungs-Hauses, danach Ankerdeal, Merkmale, Begründung und «Warum nicht X»; Punktestand; neue Runde.

**Recherche (mit Quelle und Datum, sonst weglassen):** AuM auf die neueste publizierte Zahl aktualisieren; pro Haus die Flaggschiff-Fondsserie (letzter Fonds, Grösse, Vintage) und Produkte für Privatanleger. Die Hinweise in `research.*HintUnverified` sind nur Suchhilfen.

**Stretch (D-10):** fünf zusätzliche Kurzprofile (Apollo, Ares, Thoma Bravo, Ardian, Hg) mit identischem Schema und derselben Belegpflicht inklusive Positionen, Heatmap mit Belegen, Ankerdeals und Quiz-Fragen.

**Querverweise:** Module verlinken auf passende Häuser (z. B. Modul 08 auf Credit-starke Häuser, Modul 09 auf Häuser mit Evergreen-Programmen), der Atlas verlinkt zurück auf die Module, die eine Deal-Art erklären (Carve-out, Take-private, Buy-and-Build → Modul 04; Continuation Fund → Modul 09).

## 10. Inhalte

Muster pro Abschnitt im `docs/CONTENT_GUIDE.md`. Je Modul vier Abschnitte (Intuition · Mechanik · Rechnen/Labor · In der Praxis), mindestens ein «Denkfehler», ein «Merksatz» pro Abschnitt, eine Check-Frage pro Abschnitt, vier Quizfragen.

**01 · Landkarte** (Mechanik, ca. 10 Min.) – «Was ist privat?»
1. Public vs. Private: Firma an der Börse vs. in privater Hand; was zu Private Markets gehört; warum Investoren das wollen (Illiquiditätsprämie, Zugang, Kontrolle) und was sie dafür aufgeben.
2. Anlageklassen: Karte Equity/Debt × Unternehmen/Sachwerte; je ein Steckbrief-Satz; Verweise auf 07 und 08.
3. Vergleich zum Umschalten: Liquidität, Bewertung (Bewertungsglättung), Information, Gebühren, Zugang, Mindestbeträge, Kontrolle.
4. Markt heute: Grösse, Wachstum, Dry Powder als Marktgrösse, Trend zu Privatanlegern (mit Quellen); Verweis auf 09.
Denkfehler: «Private Equity ist wie Aktien, nur exklusiver.»

**02 · Fondsstruktur** (Mechanik, ca. 15 Min.) – Labor 8.10
1. GP und LP: Rollen, Limited Partnership, Management Company, Investment Committee.
2. Der Fondsvertrag: Laufzeit, Investitionsperiode, Fee, Carry, Hurdle, GP Commitment, Key Person, No-Fault Divorce, Side Letter, MFN.
3. Zusage, Abruf, Dry Powder: Zusage vs. abgerufen vs. investiert; Capital Call Notice; was bei Zahlungsausfall droht; Rechnung mit `<Num>`.
4. Vehikel und Fundraising: Closed-End, Evergreen (Verweis 09), Feeder, Fund-of-Funds, Co-Invest, Mandat; First/Final Close, Hard Cap.
Denkfehler: «Die Zusage wird sofort investiert.»

**03 · J-Kurve** (Mechanik, ca. 15 Min.) – Fund-Zeitraffer und Labor 8.2
1. Intuition mit dem Zeitraffer: warum erst Minus (Abrufe, Gebühren, Bewertung zu Kosten), dann Plus (Exits).
2. Calls, Distributions, NAV: Cashflow-Profil, kumulierter Netto-Cashflow, Tiefpunkt und Break-even aus dem Beispielfonds.
3. Das Yale-Modell im Labor: Formeln (Abruf, Ausschüttung mit Bow, NAV), Herleitung zum Aufklappen.
4. Vintage-Jahre: warum Jahrgänge nicht vergleichbar sind, Vintage-Diversifikation, frühe Interim-IRR ist wenig aussagekräftig, Subscription Lines verschieben die Kurve (Verweis 06).
Denkfehler: «Negative IRR in Jahr 2 heisst schlechter Fonds.»

**04 · Buyout & LBO** (Rendite, ca. 20 Min.) – Labor 8.3
1. Kaufpreis: Enterprise Value, EBITDA, Multiple, vom EV zum Eigenkapital.
2. Leverage: Schulden/EBITDA, Zinsdeckung, warum Hebel die Eigenkapitalrendite hebt und den Puffer senkt; Verweis 08.
3. Value-Creation-Bridge im Labor: drei Werttreiber, Szenarien, Herleitung.
4. Deal-Arten und Exits: Carve-out, Take-private, Buy-and-Build, Nachfolge; Trade Sale, Secondary Buyout, IPO, Dividend Recap, Continuation Fund; Querverweise in den GP-Atlas.
Denkfehler: «Hebel ist Gratisrendite.»

**05 · Waterfall** (Rendite, ca. 15 Min.) – Labor 8.4
1. Wer bekommt was: Gebühren vs. Carry, «2 und 20» als verbreitete Grössenordnung.
2. Die vier Stufen: Kapital, Hurdle, Catch-up, Split; GP Commitment.
3. Rechnen im Labor.
4. European vs. American mit dem Zwei-Deal-Beispiel, Clawback, Wechsel der Fee-Basis nach der Investitionsperiode, Fee Offsets, Brücke Brutto → Netto (Verweis 06).
Denkfehler: «8 % Hurdle heisst 8 % garantiert.»

**06 · Kennzahlen** (Rendite, ca. 20 Min.) – Labor 8.5
1. IRR vs. Multiple: Definitionen, Timing-Beispiel (2.0× in 3 vs. 7 Jahren), geldgewichtete Rendite.
2. DPI, RVPI, TVPI: realisiert vs. unrealisiert, brutto vs. netto, Verlauf im Beispielfonds.
3. PME: KS-PME im Labor, Direct Alpha zum Aufklappen, Interpretation.
4. Praxis: Quartile pro Vintage, Streuung zwischen Managern (mit Quelle), Persistenz, IRR-Kosmetik mit Subscription Lines.
Denkfehler: «Höhere IRR heisst besserer Fonds.»

**07 · Spektrum** (Strategien, ca. 15 Min.) – Labor 8.9
1. Venture und Growth: Finanzierungsrunden, Potenzgesetz der Renditen, Minderheiten.
2. Buyout im Vergleich: Kontrolle, Hebel, Grössensegmente; Verweis Matrix im GP-Atlas.
3. Infrastruktur: Core bis Opportunistic, regulierte Assets, Konzessionen, Inflationsbezug, Brownfield/Greenfield.
4. Real Estate: Core, Core+, Value-add, Opportunistic; Risiko-Rendite-Karte im Labor.
Denkfehler: «Infrastruktur ist risikolos.»

**08 · Private Credit** (Strategien, ca. 15 Min.) – Labor 8.6
1. Kredite ohne Bank: Direct Lending, warum der Markt gewachsen ist (mit Quelle).
2. Kapitalstruktur: Senior Secured, Unitranche, Second Lien, Mezzanine, Preferred Equity, Equity; Rangfolge im Labor.
3. Rendite rechnen: Basiszins + Spread, Upfront Fee/OID, erwarteter Verlust, Netto-Rendite.
4. Covenants und Ausfälle: Maintenance vs. Incurrence, Cov-lite, PIK, Amend & Extend, Distressed; Verweis auf Credit-starke Häuser.
Denkfehler: «Senior heisst sicher.»

**09 · Secondaries, Co-Invest & Evergreen** (Strategien, ca. 15 Min.) – Labor 8.7
1. LP-led Secondaries: Verkauf von Fondsanteilen, Preis in % des NAV, Effekt des Abschlags (Secondary-Rechner), mildere J-Kurve.
2. GP-led und Continuation Funds, Interessenkonflikte und Fairness Opinion; Co-Investments.
3. Evergreen und semi-liquide Fonds: Zeichnung zum NAV, begrenzte Rücknahmen, Gates, Liquiditätsreserve (Gate-Simulator).
4. Regulierung und Praxis: ELTIF, LTAF, US-Vehikel, Schweizer L-QIF (alles mit Quelle); Risiken (Liquiditätsversprechen, Bewertung); Produkte der Häuser beschreibend im GP-Atlas.
Denkfehler: «Evergreen heisst jederzeit liquide.»

**10 · Portfolio** (Praxis, ca. 15 Min.) – Labor 8.8
1. Allokation: Rolle im Portfolio, Illiquiditätsbudget, typische Quoten nach Anlegertyp (mit Quelle oder qualitativ).
2. Commitment Pacing im Labor: Overcommitment, Jahrgangsstreuung.
3. Risiken: Illiquidität, Bewertungsverzögerung, Denominator-Effekt, Manager-Streuung, Hebel, Konzentration, Währung (Verweis Forward First: USD-Zusage absichern).
4. Due Diligence: Checkliste zum Abhaken (Team, Track Record, Strategie, Terms, Operations, ESG), Red Flags, «Ein Fonds in 10 Fragen».
Denkfehler: «Ich sage nur zu, was ich investieren will.»

**Querverweise auf die Geschwister:** Börsen-Atlas für kotierte Häuser; Forward First für Währungsabsicherung (URL der Pages-Seite von `Hnd7k02/FX-and-ETD-Learning-File` vor Verwendung prüfen).

## 11. Glossar und Quiz

- **Glossar** (`src/data/glossary.ts`): rund 120 Begriffe; Startbestand in `docs/input/glossary-seed.json` (Beispiele und Regex prüfen). Felder: `id`, `term` (wie im Text), `en` (englischer Begriff), `def` (1–2 Sätze), `ex` (Beispiel), `see` (verwandte Begriffe), `cat` (Struktur, Cashflows, Rendite, Deals, Credit, Real Assets, Zugang, Portfolio, Regulierung), `re` (Regex für die automatische Verlinkung, erste Erwähnung pro Abschnitt). Seite mit Suche, A–Z, Kategorien; Popover im Text; Overlay mit `G`.
- **Quiz** pro Modul in `src/content/quiz/{slug}.ts`: 4 bewertete Fragen (bestanden ab 3 von 4) und 1 Check-Frage pro Abschnitt. Zahlenfragen nehmen die Lösung aus dem Rechenkern. Jede Option hat eine Erklärung.

## 12. Qualität und Definition of Done

Eine Phase, ein Modul oder ein Labor ist fertig, wenn:
- `npm run check` mit 0 endet (inklusive Content-Lint und Coverage ≥ 90 % in `src/lib`);
- `npm run e2e` mit 0 endet (mindestens Chromium 390 × 844 und 1440 × 900; axe ohne Verstösse; keine Konsolenfehler);
- `npm run backtest` mit 0 endet (ab P1);
- jede Zahl aus Kern oder Daten kommt, jede Quelle in `sources.md` steht;
- es mit Tastatur, Touch, `prefers-reduced-motion` und gesperrtem Speicher funktioniert;
- du die Screenshots (390, 820, 1440) **angesehen** hast: nichts überläuft, nichts überlappt, Kontraste stimmen, die Seite sieht aus wie in `docs/design/`.

Leistung: Inseln mit `client:visible`, Schriften als Subset, JavaScript pro Seite so klein wie möglich (Ziel < 120 KB gzip), keine Layout-Sprünge.

## 13. Repo-Doku

- `README.md`: was das Tool ist, Screenshots (aus `docs/screenshots/`), Link zur Pages-Seite, Bedienung, Rechenmodelle in drei Sätzen, Struktur, Befehle, Disclaimer, Autorenzeile.
- `DECISIONS.md`: `D-xx · Datum · Herkunft`, dann Frage, Entscheid, Grund. Herkunft: «Auftrag» (aus diesem Dokument), «Auftraggeber», «Claude», «Claude, bestätigt».
- `PROGRESS.md`: Morgenbericht oben (höchstens 10 Zeilen: was fertig ist, was offen ist, was gebraucht wird, wie man es ansieht), darunter Phasenstand, Log, offene Fragen.
- `src/content/sources.md`: alle Quellen mit ID, Titel, Herausgeber, Datum, URL, was belegt ist.
- `LICENSE` (MIT für Code) und `LICENSE-DATA.md` (Inhalte und Daten) nach dem Muster der Geschwister-Repos.

## 14. Phasenplan und Nacht-Loop

Die Zeitangaben sind Richtwerte. Reihenfolge einhalten, nach jedem Task pushen. Details und Häkchen in `docs/TASKS.md`.

| Phase | Inhalt | Richtwert |
|---|---|---|
| P0 | Gerüst aus den Geschwister-Repos, Tokens, Schriften, Layouts, Content-Bausteine, Daten aus `docs/input` nach `src/data`, CI und Pages-Workflow, erster grüner Build | 35 Min. |
| P1 | Rechenkern `src/lib/pm`, Referenz- und Eigenschaftstests, `npm run backtest` | 50 Min. |
| P2 | Design-System und Hülle: Kopf, Footer, Startseite (Hero, Zeitraffer, Lernpfad als J-Kurve, Labor-Band, GP-Teaser), Modulvorlage, Labor-Bühne, Callouts, Quiz-Komponente | 45 Min. |
| P3 | Labore in dieser Reihenfolge: 8.1, 8.4, 8.3, 8.2, 8.5, 8.6, 8.7, 8.8, 8.10, 8.9, 8.12 | 90 Min. |
| P4 | Inhalte 01–10 mit Quiz und Check-Fragen, Fakten mit Quellen, Glossar auf rund 120 Begriffe | 90 Min. |
| P5 | GP-Atlas: Daten, Galerie, Profil, Matrix, Heatmap, Vergleich, Quiz; Recherche AuM, Flaggschiffe, Produkte | 60 Min. |
| P6 | Qualität: E2E komplett, axe, Content-Lint, Link-Check, Screenshots ansehen und korrigieren, README mit Screenshots, Morgenbericht | 40 Min. |

**QA-Loop (nach P6, bis 03:40 wiederholen).** Jede Runde endet mit Commit, Push und einem Eintrag im Log von `PROGRESS.md`:
1. Alle Befehle neu: `check`, `build`, `e2e`, `backtest`.
2. **Backtests:** Rechenkern gegen Python mit neuen Zufallsparametern, Grenzfälle (Leverage 0, Hurdle 0, Multiple < 1, Laufzeit 8 und 15, Gate 100 %), Konsistenz derselben Zahl über alle Seiten (eine Zahl, eine Quelle).
3. **Visuelle Prüfung:** jede Seite in 390, 820, 1180, 1440 ansehen, Fehler beheben, Abstände und Rhythmus angleichen.
4. **Inhaltliche Prüfung** durch einen unabhängigen Subagent: Fakten und Quellen, Verständlichkeit, Ton, Widersprüche zwischen Modulen.
5. **Fehlerjagd:** Tastatur, Touch, reduzierte Bewegung, gesperrter Speicher, Deep Links, 404, Zurück-Button, Regler an den Grenzen.
6. **Feinschliff:** Mikrointeraktionen, Leer- und Fehlerzustände, Texte der Labore, Ladeverhalten.

**Stretch-Ziele (P8),** erst wenn zwei Loop-Runden ohne neue Fehler durch sind: Offline-Einzeldatei nach Forward First (D-08) · Englisch komplett (D-09) · fünf zusätzliche GP-Kurzprofile (D-10). Danach weiter mit dem Loop.

**03:40–04:00 Abschluss:** keine neuen Features. Letzter Durchlauf aller Befehle, Morgenbericht oben in `PROGRESS.md`, letzter Push.

## 15. Erste Aktion

1. `TZ=Europe/Zurich date`; Startzeit und Branch in `PROGRESS.md` eintragen.
2. Alle Dokumente in der Reihenfolge oben lesen.
3. `Hnd7k02/FX-and-ETD-Learning-File` und `Hnd7k02/Aktien-Lernkarten` flach nach `/tmp` klonen und deren `CLAUDE.md`, `DECISIONS.md` und Struktur lesen.
4. `python3 docs/reference/pm_reference.py` laufen lassen und mit `REFERENCE_VALUES.md` vergleichen.
5. Mit P0 beginnen.
