# DECISIONS – Dry Powder

Format: `D-xx · Datum · Herkunft`, dann Frage, Entscheid, Grund. Herkunft: «Auftrag» (aus `docs/MASTER_PROMPT.md`), «Auftraggeber» (Anweisung des Auftraggebers), «Claude», «Claude, bestätigt» (vom Auftraggeber bestätigt).

## D-01 · 01.12.2026 · Claude, bestätigt

**Frage:** Was ist das Produkt? **Entscheid:** Interaktives Lerntool für Private Markets mit GP-Atlas als Unterrubrik, drittes Tool nach Forward First und Börsen-Atlas. Arbeitstitel und Name «Dry Powder». **Grund:** Konzept vom Auftraggeber abgenommen; beim Namen hat er freie Hand gegeben. «Dry Powder» ist ein echter Branchenbegriff, kurz und einprägsam.

## D-02 · 01.12.2026 · Auftraggeber

**Frage:** Bezug zum Arbeitgeber? **Entscheid:** Rein privat, öffentliches Repo. Kein Arbeitgeber, keine internen Produkte, keine Produktpalette einer Bank, keine Personennamen. **Grund:** Ausdrücklicher Wunsch; wie bei Forward First und Börsen-Atlas.

## D-03 · 01.12.2026 · Auftraggeber

**Frage:** Struktur des Lernpfads? **Entscheid:** 10 Module in 4 Familien: Mechanik (01 Landkarte, 02 Fondsstruktur, 03 J-Kurve), Rendite (04 Buyout & LBO, 05 Waterfall, 06 Kennzahlen), Strategien (07 Spektrum, 08 Private Credit, 09 Secondaries, Co-Invest & Evergreen), Praxis (10 Portfolio). **Grund:** Vom Auftraggeber so bestätigt.

## D-04 · 01.12.2026 · Auftraggeber

**Frage:** Wie viel Storytelling? **Entscheid:** Nur ein durchgehendes Rechenbeispiel (Beispielfonds, Beispielfirma) im Hintergrund, ohne Handlung und ohne Personen. Fokus auf Lernen, Wow-Effekt, schönes Design und Interaktivität (Regler, Aufklappen, Popovers). **Grund:** Feedback des Auftraggebers zum Konzept.

## D-05 · 01.12.2026 · Auftraggeber

**Frage:** Welche Designrichtung? **Entscheid:** Richtung A «Zeitstrahl» als Basis, dezent ergänzt um kreative, farbige Elemente aus C «Nachtflug» (dunkle Labor-Bühne, Lernpfad als J-Kurve, Labor-Band, Farbakzent im H1). Aus B nur die Interaktion des GP-Atlas. **Grund:** Auftraggeber fand A und C am ansprechendsten, will aber nicht übertreiben. Details in `docs/design/README.md`.

## D-06 · 01.12.2026 · Auftraggeber

**Frage:** Woher kommen die GP-Inhalte? **Entscheid:** Aus dem früheren Schulungsprojekt «Wer kann was» (11 Häuser, Matrix, Heatmap, Glossar, Pattern-Quiz), bereinigt in `docs/input/`. Neu pro Haus: Flaggschiff-Serie, Produkte für Privatanleger, Vorzeige-Deals, Börse und Ticker. **Grund:** Wunsch des Auftraggebers, die GP-Teile als Unterrubrik zu übernehmen und mit interaktiven Grafiken zu zeigen.

## D-07 · 01.12.2026 · Claude

**Frage:** Welcher Stack? **Entscheid:** Wie Forward First und Börsen-Atlas: Astro 7, TypeScript strict, Preact, MDX, handgeschriebenes SVG, Vitest, Playwright + axe, Node 24. Bausteine aus den Geschwister-Repos übernehmen. **Grund:** Bewährt, testbar, schnell in einer Nacht aufzusetzen.

## D-08 · 01.12.2026 · Claude

**Frage:** Auslieferung? **Entscheid:** Primär GitHub Pages (Basis-Pfad `/Private-Equity-Learning-Tool/`). Offline-Einzeldatei nach Forward First nur als Stretch-Ziel. **Grund:** Pages deckt iPhone, iPad und Desktop ab; die Offline-Pipeline ist aufwendig und lohnt sich erst, wenn alles andere steht.

## D-09 · 01.12.2026 · Claude

**Frage:** Sprachen? **Entscheid:** V1 Deutsch, alle UI-Strings über `defineDict` vorbereitet. Englisch komplett als Stretch-Ziel. **Grund:** Qualität vor Breite; Englisch ist später reine Übersetzung.

## D-10 · 01.12.2026 · Claude

**Frage:** Mehr Häuser im Atlas? **Entscheid:** V1 mit den 11 vorhandenen Häusern. Fünf zusätzliche Kurzprofile (Apollo, Ares, Thoma Bravo, Ardian, Hg) als Stretch-Ziel, nur vollständig belegt. **Grund:** Jedes Profil braucht dieselbe Belegqualität; lieber 11 sehr gute als 16 halbe.

## D-11 · 01.12.2026 · Claude

**Frage:** Welches Rechenmodell für den Fonds? **Entscheid:** Takahashi-Alexander (Yale) in Jahresschritten mit Management Fee (2 % der Zusage in der Investitionsperiode, danach 1.5 % des NAV), zeitbasierter European Waterfall (8 % Hurdle, 100 % Catch-up, 20 % Carry), Netto-NAV per hypothetischer Liquidation. Spezifikation und Referenzwerte in `docs/reference/`. **Grund:** Anerkanntes, erklärbares Modell; erzeugt eine realistische J-Kurve und eine plausible Brutto-Netto-Spanne (2.17× / 15.5 % brutto → 1.67× / 10.9 % netto).

## D-12 · 01.12.2026 · Auftraggeber

**Frage:** Wie lange arbeitet Claude Code in der Nacht? **Entscheid:** Durcharbeiten bis Mittwoch, 2. Dezember 2026, 04:00 Europe/Zurich oder bis das Opus-Kontingent aufgebraucht ist. Ist das Tool früher fertig: Rerun, Tests, Backtests, Korrekturen im QA-Loop. **Grund:** Ausdrücklicher Wunsch, das verbleibende Kontingent vollständig für Qualität zu nutzen.

## D-13 · 01.12.2026 · Auftraggeber

**Frage:** Wo liegt der Schwerpunkt bei Grafiken? **Entscheid:** Aufwendige, interaktive Grafiken mit Zeit investieren: Zeitraffer, Labore mit Szenarien, Matrix mit Achsenwahl, animierte Kaskaden und Brücken. Jede Animation mit Lerninhalt. **Grund:** Der Auftraggeber ist ausdrücklich Fan davon.

## D-14 · 01.12.2026 · Claude

**Frage:** Produkte der Häuser zeigen? **Entscheid:** Ja, aber nur beschreibend (Name, Anlageklasse, Struktur, Lancierungsjahr, Quelle), ohne Performance, Gebührenvergleich oder Zeichnungslink, mit Hinweis «Beispiele zur Veranschaulichung, keine Empfehlung». **Grund:** Lernwert ohne Werbe- oder Beratungscharakter.

## D-15 · 01.12.2026 · Claude

**Frage:** Wie werden Logos der Häuser dargestellt? **Entscheid:** Gar nicht. Ticker-Kachel (kotierte Häuser) oder Monogramm (partnergehaltene) in Mono-Schrift. **Grund:** Keine fremden Marken im öffentlichen Repo; einheitlicher Look.

## D-16 · 01.12.2026 · Claude

**Frage:** Woher kommt das Gerüst? **Entscheid:** Aus den Geschwister-Repos übernommen und angepasst: von Forward First Format-Helfer (`src/lib/format.ts`), `defineDict`, Fortschrittsmodell, Glossar-Suche, Quellen-Parser, Content-Bausteine (Num, Fact, Formula, Derivation, Takeaway, Callout, Figure, Table; «Am Desk» wird zu «In der Praxis»), Basis-CSS, ESLint/Prettier/Vitest-Konfiguration und Unit-Tests; vom Börsen-Atlas Pages-Workflow mit Basis-Pfad, Playwright-Projekte (Chromium 390 mit Touch und 1440, WebKit iPhone und iPad nur in CI), Telemetrie aus in `astro.config.mjs`, `@playwright/test` 1.63.0 passend zum vorinstallierten Chromium. **Grund:** Bewährt, testbar, in einer Nacht aufsetzbar (§3).

## D-17 · 01.12.2026 · Claude

**Frage:** Wie viel Englisch in V1? **Entscheid:** UI-Strings in `src/i18n/dict/*.ts` vollständig zweisprachig (`defineDict` erzwingt gleiche Schlüssel). Inhaltsdaten (Module, Quiz, Glossar, Fakten) haben `en` als optionales Feld; `tr()` fällt auf Deutsch zurück. Routen-Helfer kennen `/en/…`, gebaut wird V1 nur auf Deutsch; der EN-Schalter im Kopf ist deaktiviert mit Tooltip «Englisch folgt bald». **Grund:** D-09, Qualität vor Breite.

## D-18 · 01.12.2026 · Claude

**Frage:** Darf die Typografie der Eingabedaten angepasst werden? **Entscheid:** Ja, nur das: Beim Übernehmen von `docs/input/*.json` nach `src/data/` wird «8%» zu «8 %» (geschütztes Leerzeichen), damit der Content-Lint greift. Inhalte bleiben unverändert. **Grund:** §2 verlangt das Prozentformat überall in `src/`; `docs/input/README.md` erlaubt Änderungen mit Grund.

## D-19 · 01.12.2026 · Claude

**Frage:** Wie werden Seitenübergänge umgesetzt? **Entscheid:** Native Cross-Document View Transitions (`@view-transition { navigation: auto; }`) statt Astros ClientRouter; Elemente mit gleichem `view-transition-name` (Station im Lernpfad → Modulkopf) morphen. Browser ohne Unterstützung laden die Seite normal (Fallback), bei `prefers-reduced-motion` aus. **Grund:** Kein Client-Router nötig, Inseln und Skripte bleiben einfach, natürlicher Fallback.

## D-20 · 01.12.2026 · Claude

**Frage:** Wie prüft der Content-Lint «abgetippte Zahlen» in MDX? **Entscheid:** Im Fliesstext (ohne Frontmatter, Code, Formeln, Tags und JSX-Ausdrücke) sind Beträge mit Währung, Prozentwerte, Multiples, Zahlen mit Tausendertrenner, Dezimalzahlen und «Mio./Mrd.» verboten; sie kommen aus `<Num>` oder `<Fact>`. Kleine ganze Zahlen (Anzahl Stufen, Modulnummern) sind erlaubt. Prozent-Regel: In Texten (MDX, Daten, Wörterbücher, Inhalte) muss vor «%» ein geschütztes Leerzeichen stehen; in Code- und Style-Dateien wird nur «Ziffer + normales Leerzeichen + %» beanstandet, weil CSS «50%» braucht. Sperrwörter: jedes Wort und jeder Bindestrich-Teil wird gehasht. **Grund:** §2; Muster aus Forward First, auf Dry Powder zugeschnitten.

## D-21 · 01.12.2026 · Claude

**Frage:** Wo stehen die Quellen? **Entscheid:** `src/content/sources.md` ist die Hauptliste; thematische Ergänzungen dürfen in `src/content/sources/*.md` stehen (gleiches Format). Parser, Über-Seite und Tests lesen beide. **Grund:** Mehrere Module werden parallel geschrieben; getrennte Dateien vermeiden Konflikte, die Über-Seite zeigt trotzdem eine Liste.

## D-22 · 01.12.2026 · Claude

**Frage:** Link-Check im `npm run check`? **Entscheid:** `scripts/check-links.ts` prüft immer die Links in MDX gegen die bekannten Routen und, wenn `dist/` existiert, alle internen Links und Anker der gebauten Seiten. `npm run build` ruft den Check nach dem Build auf, damit kaputte Links den Build scheitern lassen. **Grund:** `check` läuft in CI vor dem Build; der vollständige Check braucht die gebauten Seiten.

## D-23 · 01.12.2026 · Claude

**Frage:** Wie wird der Rechenkern dort ausgelegt, wo die Python-Referenz schweigt? **Entscheid:** `src/lib/pm` bildet `pm_reference.py` 1:1 nach (Referenztests mit den Toleranzen aus `REFERENCE_VALUES.md`, Backtest mit 250 Zufallssätzen je Modell, Abweichung höchstens 4e-9 USD). Ergänzungen und Schutzfälle: (1) DPI/RVPI/TVPI und Brutto-MOIC sind 0, wenn nichts eingezahlt ist; `gate()` ohne Anträge hat Quote 1; leere Tranchen verlieren 0; `rc` kürzer als die Laufzeit wirft einen Fehler. (2) `americanVsEuropean` nimmt Austrittsjahre und Catch-up als Parameter, Standard wie Python. (3) Subscription Line in geschlossener Form `(M/(1+c)^d)^(1/(T−d)) − 1`, damit auch Verzögerungen in Monaten gehen; für d = 1 identisch mit der Bisektion. (4) Gate-Simulator über mehrere Quartale: Vermögen wächst zuerst, neue Anträge = Quote × NAV, Warteschlange in absoluten Beträgen, Auszahlung = min(beantragt, Gate × NAV), zuerst aus der Liquiditätsreserve, die nicht wieder aufgefüllt wird; mit einem Quartal ohne Reserve gleich `gate()`. (5) Pacing-Planer mit selbstfinanzierendem Portfolio: übriges Portfolio wächst, zahlt Abrufe und erhält Ausschüttungen; Quote = NAV / (übriges + NAV); der Börsenschock trifft nur das übrige Portfolio. Der Löser sucht die jährliche Zusage, deren **höchste** Quote über den Horizont die Zielquote trifft (Bisektion). (6) Denominator-Effekt `s / (s + (1−s)(1−d))`. (7) Netto-Rendite im Credit-Rechner als einfache Näherung Kupon + Upfront Fee / Laufzeit − PD × LGD. (8) Direct Alpha = ln(1 + IRR) der mit dem Index aufgezinsten Cashflows (Direct-Alpha-Methode, 2014). **Grund:** Die Labore brauchen diese Funktionen; jede Annahme ist dokumentiert und getestet, die Methodik-Seite erklärt sie.

## D-24 · 01.12.2026 · Claude

**Frage:** Gelten Modellnamen nach Personen als Personennamen? **Entscheid:** Fachbegriffe, die nach ihren Urhebern benannt sind (Takahashi-Alexander-Modell, Kaplan-Schoar-PME), bleiben als Fachbegriffe erlaubt, wie «Black-Scholes». Im UI heisst das Fondsmodell bevorzugt «Yale-Modell». Vornamen und Autorenlisten stehen nirgends, auch nicht in den Quellen (dort Titel, Zeitschrift, Jahr, DOI). **Grund:** §2 verbietet Personennamen; Eponyme sind Fachsprache und im Auftrag selbst so verwendet.

## D-25 · 01.12.2026 · Claude

**Frage:** Wie werden negative Beträge geschrieben? **Entscheid:** Minus vor der Währung: «−USD 796’324», «−USD 58.8 Mio.» (in `fmtMoney`, `fmtMio`, `fmtMrd`), Plus ebenso «+USD 40 Mio.». **Grund:** So steht es im Auftrag (§6) und in der Designreferenz; einheitlich über `src/lib/format.ts`.

## D-26 · 01.12.2026 · Claude

**Frage:** Wie wird Inselstil auf Modulseiten geladen? **Entscheid:** CSS, das eine Preact-Insel importiert, wird nicht mitgeladen, wenn die Insel in MDX einer Content Collection steckt. Darum importiert jeder Figure-Wrapper (`src/components/figures/**/*.astro`) das CSS seiner Insel selbst; `tests/unit/lab-css.test.ts` prüft das. **Grund:** Verifiziert im Build; Wrapper-Imports werden korrekt propagiert.

## D-27 · 01.12.2026 · Claude

**Frage:** Annahmen im J-Kurven-Labor und Fund-Zeitraffer? **Entscheid:** (1) Abruftempo mit zwei Reglern: Rate im Jahr 1 und ab Jahr 3; Jahr 2 ruft denselben Betrag ab wie Jahr 1 (r₂ = r₁/(1−r₁)), im Basisfall exakt 1/3. (2) Der Gebührenregler skaliert die Gebühr nach der Investitionsperiode im Verhältnis 2.0 : 1.5 mit. (3) Die Brutto-zu-Netto-Brücke geht exakt auf; der Rest heisst «Gebührengeld ohne Rendite» (aus Abrufen bezahlte Gebühren werden nie investiert). (4) Der Zeitraffer startet bei Jahr 7 wie im Entwurf, «Abspielen» beginnt bei Jahr 0; Phasengrenzen kommen aus Tiefpunkt und Break-even des Kerns. **Grund:** Lernwert und exakte Referenzwerte im Basisfall; Details in `src/lib/labs/jcurve.ts` und `zeitraffer.ts`.

## D-28 · 01.12.2026 · Claude

**Frage:** Beispielwerte im Kapitalstruktur-Stack und im Kennzahlen-Labor? **Entscheid:** Mezzanine-Kupon = Senior-Kupon + 4 Pp. (`MEZZ_PREMIUM`, Beispielwert), Unitranche als grössengewichteter Mischkupon; PME-Tacho mit Skala 0.3–1.7 und 1.0 oben. **Grund:** Lehrbuchnahe Grössenordnung ohne Marktdaten-Anspruch; im UI als Beispielwerte gekennzeichnet.

## D-29 · 01.12.2026 · Claude

**Frage:** Glossar-Umfang und Seed-Regex? **Entscheid:** 128 Begriffe (28 aus dem Seed, 100 neu) in neun Kategorien, später auf 155 erweitert (Begriffe, die in den Modultexten vorkommen). Wortlaut der Seed-Einträge unverändert (Test vergleicht mit `docs/input/glossary-seed.json`); bei neun Seed-Einträgen nur die Verlinkungs-Regex korrigiert, weil sie den eigenen Begriff verfehlten oder Wortteile verlinkten (z. B. «börsenkotierte»). Zusammengelegt: Maintenance/Incurrence in «Covenant», European/American in einem Eintrag, KS-PME in «PME», First/Final Close, Brownfield/Greenfield, MFN in «Side Letter». **Grund:** §11 «rund 120 Begriffe»; Seed-Regex stammte aus einer anderen Umgebung (docs/input/README.md).

## D-30 · 01.12.2026 · Claude

**Frage:** Darstellungsentscheide im GP-Atlas? **Entscheid:** (1) Deal-Status «CLOSED» heisst im UI kurz «im Portfolio». (2) AuM überall aus dem zusammengeführten `aum` (Eingabe plus Recherche), aus `usdBn` formatiert, mit Zusatz «rund/über» und «Stand»; das Eingabefeld `facts` mit älterer AuM wird nicht angezeigt. (3) Die KPI-Box zeigt `note`, sonst `metricDetail`. (4) Der Vergleich markiert Unterschiede ab 2 Heatmap-Stufen oder 30 Positionspunkten. (5) In der Matrix sind die Punkte 28 px gross (44 px passen in einer dichten Streuung nicht); zu nahe Punkte werden leicht auseinandergeschoben, damit sich Tippflächen nie überlappen; Beschriftungen sind ebenfalls klickbar, die Tabelle zeigt die exakten Positionen. **Grund:** Lesbarkeit und Barrierefreiheit; Positionen bleiben als Einschätzung gekennzeichnet.

## D-31 · 01.12.2026 · Claude

**Frage:** Dürfen Seed-Texte des Glossars geändert werden? **Entscheid:** Ja, wo das unabhängige Review Fehler fand: Beispiele mit Zahlen echter Häuser ohne Quelle und mit veraltetem Stand (AuM, FPAUM, Grössensegmente) verweisen jetzt auf den GP-Atlas; Beispiele im Format «12x» stehen in de-CH («12-fachen», «USD 2.4 Mrd.»); die Carry-Definition berücksichtigt den vollen Catch-up (wie Modul 05); die Kapitalstruktur sagt «im Rang vorne» statt «oben», weil das Labor Equity oben zeigt; die Grössensegmente haben keine festen Schwellen mehr (vier Segmente wie im Atlas). `tests/unit/glossary-data.test.ts` listet die geänderten Einträge. **Grund:** Fakten-Integrität (§2) und Widerspruchsfreiheit zwischen Glossar, Modulen und Laboren.

## D-32 · 01.12.2026 · Claude

**Frage:** Wie heisst das Pacing-Szenario mit doppelter Zusage? **Entscheid:** «Zu viel zugesagt» statt «Overcommitment». **Grund:** Modul 10 und das Glossar verwenden Overcommitment für die nötige, bewusste Mehrzusage; das Szenario zeigt dagegen ein Übermass.

## D-33 · 01.12.2026 · Claude

**Frage:** Welche Eingabedaten des GP-Atlas wurden geändert? **Entscheid:** Nach dem unabhängigen Compliance-Review vier Stellen in `src/data/gp/gp-atlas.json` (die Eingabe in `docs/input/` bleibt unverändert): Partners Group, zwei Watch-outs und Playbook ohne Rendite- und Performancezahlen (Zielrendite, Belastung der Performance, EBITDA-Wachstum p.a.), jetzt qualitativ; EQT, Watch-out ohne erwartetes Closing-Datum (lag in der Vergangenheit), jetzt zeitlos. Anzeige-Korrekturen ohne Datenänderung: «(Skala 0–100)» statt des internen Feldnamens, «EZB» statt «ECB» (`src/lib/atlas/notes.ts`); Sektor-DNA mit deutschem Screenreader-Text und sichtbarer Skala (Selective = vereinzelt … Core Edge = Kernkompetenz). **Grund:** §2 «Produkte nur beschreibend, keine Performance» und Fakten mit Stand; `docs/input/README.md` erlaubt Änderungen mit Grund.

## D-34 · 01.12.2026 · Claude

**Frage:** Wie wird das Tastenkürzel «G» barrierefrei? **Entscheid:** Es bleibt standardmässig an (§5), lässt sich aber auf der Über-Seite unter «Tastenkürzel» ausschalten; die Einstellung liegt in `localStorage` (`dp-prefs-v1`), ohne Speicher bleibt das Kürzel aktiv. In Eingabefeldern und mit Ctrl/Cmd/Alt greift es nie. **Grund:** WCAG 2.1.4 (Character Key Shortcuts, Stufe A) verlangt eine Möglichkeit zum Abschalten.

## D-35 · 01.12.2026 · Claude

**Frage:** Die Designreferenz verlangt im Lernpfad eine dunkle Labor-Box, die Regel erlaubt aber höchstens eine dunkle Fläche pro Seite (das Labor-Band). **Entscheid:** Die Labor-Box in der Vorschaukarte ist hell (Fläche `--ff-surface-2`, Rand, schwarzer Knopf, Kicker in Familienfarbe). **Grund:** Die Regel aus `CLAUDE.md` und §4 hat Vorrang; der UI-Review fand sonst zwei dunkle Flächen auf der Startseite.

## D-36 · 02.12.2026 · Claude (Phase D)

**Frage:** Wie wird die leere rechte Hälfte des Hero gefüllt: animierter Kapitalfluss oder «Fonds-Monitor» aus Glas-Karten? **Entscheid:** Beides in einer Karte: ein heller Glas-«Fonds-Monitor» mit dem Kapitalfluss Du → Fonds → Firmen → zurück für das Beispiel-Fondsjahr, Beträgen an den Bögen, drei Zählwerk-KPIs (Abgerufen, Zurück an dich, Netto-Cashflow) und einem J-Kurven-Streifen. Alle Werte aus `exampleFund()` über `src/lib/home/monitor.ts`; Autoplay nur im Sichtbereich, mit Pause-Knopf; bei reduzierter Bewegung statisch auf Jahr 12. Der Fonds-Knoten ist eine kleine dunkle Marke, keine Fläche: das Labor-Band bleibt die einzige dunkle Fläche (D-35). **Grund:** Der Hero erzählt so in einem Blick die Geschichte des ganzen Tools (Kapitalfluss, J-Kurve) mit echten Zahlen aus dem Rechenkern, statt Dekoration zu sein.

## D-37 · 02.12.2026 · Claude (Phase D)

**Frage:** Wie wird der Design-Uplift organisiert, damit er gross wird, ohne die Qualität zu gefährden? **Entscheid:** Fünf Design-Kritiker ohne eigene Bauerfahrung (Start, Labore, GP-Atlas, Module, Mobile 390) liefern priorisierte Listen mit Massen, Tokens, Bewegung und Abnahmekriterien. Die Umsetzung läuft parallel in sieben Bereichen mit getrennten Dateien und eigenen Git-Worktrees (Startseite, Lab-System, einzelne Labore, GP-Atlas, Modulseiten, neue Abschnittsgrafiken, Global/Mobile). Die Hauptsitzung führt die Zweige zusammen und pusht nur nach `npm run check`, Build und E2E im sauberen Worktree. **Grund:** Getrennte Dateien verhindern Konflikte, Worktrees halten jeden Bereich stabil, und die Prüfung vor jedem Push sichert «keine Regressionen».

## D-38 · 02.12.2026 · Claude (Phase D)

**Frage:** WebKit (CI) meldete auf der 404-Seite Konsolenfehler und Kontrastfehler auf Karten mitten im Farbübergang. **Entscheid:** Der Test-Fixture erkennt 404-Dokumente über die Antwort statt über die Konsolen-URL, und axe läuft erst, wenn endliche Übergänge fertig sind (höchstens 1.5 s). Die Lernpfad-Tests wählen Kurve oder Liste nach Viewport-Breite statt nach Projektnamen. **Grund:** Die Fehler waren Messfehler der Tests (WebKit meldet ohne Ort; axe las Zwischenfarben), nicht der Seiten.

## D-39 · 02.12.2026 · Claude (P8 Stretch)

**Frage:** Wie kommen die fünf Stretch-Häuser aus D-10 (Apollo, Ares, Thoma Bravo, Ardian, Hg) in den Atlas? **Entscheid:** Als Kurzprofile mit dem Schema der übrigen Kurzprofile am Ende von `src/data/gp/gp-atlas.json` (die Eingabe in `docs/input/` bleibt bei elf Häusern), AuM mit Quelle zusätzlich in `research.json`, jede Zahl und jeder Ankerdeal mit Quelle in `src/content/sources/gp.md`, je zwei Quiz-Fragen (q32 bis q41). Was sich nicht belegen liess, fehlt (Grösse von Hg Saturn 4, mehrere Deal-Werte); offene Punkte in `docs/research/RESEARCH_NOTES.md`. Positionen sind eigene Einschätzungen im Massstab der elf Häuser, so gewählt, dass die Matrix-Beschriftungen frei bleiben. Mit 16 Häusern schiebt `dodge` am Phone Punkte so weit, dass sich ihre Links-rechts-Reihenfolge ändern kann; die Tab-Reihenfolge folgt darum den gezeichneten Positionen (`visualOrder`). Texte mit fixer Anzahl («elf Häuser») lesen die Zahl aus den Daten. **Grund:** D-10 verlangt dieselbe Belegqualität wie bei den elf Häusern; WCAG 2.4.3 (Fokus-Reihenfolge folgt der Darstellung).

**Nachtrag 02.12.2026 (Faktencheck):** Ein Prüfer und ein unabhängiger Gegenprüfer fanden 23 Korrekturen; alle sind eingearbeitet, mit Belegen in `src/content/sources/gp.md`. Status gelten per 02.12.2026 (ADT, Intel Fab 34, Floor & Decor und SolarWinds verkauft). Neuer Deal-Status `ACQUIRED` («Zukauf durch den GP») für Übernahmen durch den GP selbst (Landmark, GCP International), weil «im Portfolio» dort ein Fondsinvestment vortäuschen würde. Vintage bei Thoma Bravo Fund XVI und ASF IX ist das Jahr des ersten Close laut SEC Form D. Verkaufs- und Rückkaufpreise bleiben weg, weil sie zusammen mit dem Einstieg eine Renditeangabe ergäben; unsichere Beträge (Energia) und überzogene Formulierungen sind entfernt oder abgeschwächt.

## D-40 · 02.12.2026 · Claude (Phase D, Modulseiten)

**Frage:** Wie werden die Modulseiten ab 1180 px hochwertiger, ohne die Lesespalte zu verlieren? **Entscheid:** Eine mitlaufende Seitenleiste («Rail») mit drei Karten: Abschnitte mit Status und einer Leselinie über eine CSS-Scroll-Timeline, Kernzahlen nur aus `src/lib/nums` (Kachel-Labels ohne Ziffern, per Test erzwungen; ein Klick markiert die Zahl im Text) und Begriffe des Abschnitts, zur Build-Zeit aus dem MDX berechnet. Abschnitte ohne Zahlen im Text bekommen keine Kernzahlen-Karte. Unter 1180 px folgt derselbe Block als «Auf einen Blick» nach dem Artikel. Labore und breite Grafiken behalten 1016 px und gleiten über die Rail (nur CSS). Merksatz als weisse Karte mit Familienstreifen, der «Abschnitt erledigt»-Chip sitzt mit reservierter Höhe in ihrem Kopf. Nummerierte Listen werden zu Schritt-Karten (Semantik bleibt `ol/li`). Quiz: «Nicht ganz. Nein.» entfällt (`stripVerdict()`), Ergebnis mit Score-Ring und den vier Merksätzen. View Transitions: ein Name pro Abschnitt plus `view-transition-class`, die Root-Transition bleibt. Auf dem Handy liegt die erste Abschnitts-Überschrift bei rund 330 px (Abschnitt 1 mit Lead etwas tiefer). **Grund:** Kritik «Module» (P1-A bis P2-D); Zahlen-Integrität und kein Layout-Sprung.

## D-41 · 02.12.2026 · Claude (Phase D, Global)

**Frage:** Kopf, Glossar und Über-Seite wirkten auf dem Handy schwer. **Entscheid:** Kopf einzeilig ab 768 px, darunter Ein- und Ausblenden beim Scrollen (nie bei Fokus im Kopf); das Scroll-Padding behält die volle Kopfhöhe (WCAG 2.4.11). Die 75 KB Glossardaten stehen nicht mehr in jeder Seite, sondern in einem gecachten JS-Modul (statischer Import, kein Netzaufruf zu anderen Hosts, Links vor dem ersten Paint). Glossar-Einträge sind zugeklappte Karten mit zwei Definitionszeilen und «Kommt vor in» (zur Build-Zeit). Ein Icon-Set mit 25 Strich-Icons (`src/components/ui/icons.ts`), ein Fokusring-Token `--dp-focus` (hellblau auf dunklen Flächen), Hover nur unter `(hover: hover)`, Mindestschrift 11 px. Die 404 zeigt «Tiefpunkt erreicht.» mit einer J-Kurve ohne Zahlen. Die Über-Seite nennt keine Modell-Autoren mehr und hat keinen eigenen Autorenabschnitt: die Autorenzeile steht im Footer jeder Seite und im README. **Grund:** Kritiken «Mobile» und «Start» (P2-4 bis P2-6), Regel «keine Personennamen».

## D-42 · 02.12.2026 · Claude (Phase D, Labore)

**Frage:** Wie werden die neun Labore spürbar besser bedienbar und erklärender? **Entscheid:** Gemeinsames Lab-Kit 2: Regler mit 44 px Trefferfläche über dem nativen Range-Input (bleibt das zugängliche Element), Füllung in Familienfarbe bis zur Daumenmitte, Ticks und Marken aus dem Rechenkern, Basis-Kerbe, Wertblase beim Ziehen, Doppelklick oder sichtbarer Knopf setzt zurück. KPI-Kacheln zeigen das Delta zur Basis (Prozentpunkte bei Raten) in ruhigen Tönen. Segment-Controls mit gleitender Pille, eine Feder für alle Szenariowechsel, Zahlen ohne Überschwingen. Auf dem Handy eine feste Leiste mit KPIs und «Regler»-Knopf, die Regler öffnen als Bottom Sheet über dem Diagramm. Ein weisser Fokusring auf der dunklen Bühne. In den Diagrammen: Tooltips mit Herleitung und echten Werten (eine Tab-Stelle, Pfeiltasten mit Live-Region, Tippen pinnt, verdeckt nie die Marke), das Basisszenario als Geisterlinie, Anmerkungen mit Führungslinie. **Grund:** Kritik «Labore» P1-1 bis P1-9; die Regler lagen auf dem Handy bis 2000 px unter dem Diagramm.

## D-43 · 02.12.2026 · Claude (Phase D, GP-Atlas)

**Frage:** Wie wird der GP-Atlas mit 16 Häusern lesbar und lebendig? **Entscheid:** Matrix mit Blasen, deren Fläche dem AuM entspricht (Häuser ohne vergleichbaren AuM als gestrichelter Ring), Farbe kotiert oder partnergehalten, Quadranten mit Anzahl, Gleiten per FLIP mit der Feder (die Punkte werden nicht mehr umsortiert), Hover- und Fokus-Karte mit Cue und AuM samt Stichtag, Klick öffnet das Profil als Seitenblatt, Beschriftungen ohne Überlappung auf allen 30 Achsenpaaren. Tab-Reihenfolge folgt den gezeichneten Punkten. Galerie-Karten mit AuM-Lineal, Rang und Ankerdeal-Spanne; Profil mit einem Kopf aus Fakten-Leiste, AuM-Lineal und Cue; Ankerdeals als SVG-Zeitstrahl mit Haltedauer (Status auch über die Form). Neuer Deal-Status `ACQUIRED` für Firmen, die ein GP selbst gekauft hat (aus dem Faktencheck der fünf neuen Häuser, D-39). Heatmap mit Belegkarte bei Hover und Fokus und fliegender Sortierung. **Grund:** Kritik «GP-Atlas»; die Feder war gemessen kaputt.

## D-44 · 02.12.2026 · Claude (Phase D, Abschnittsgrafiken)

**Frage:** 24 von 40 Abschnitten hatten keine Grafik. **Entscheid:** Jeder Abschnitt hat mindestens ein visuelles Element. Die neuen Grafiken sind hell (die Labor-Bühne bleibt die einzige dunkle Fläche), handgeschriebenes SVG mit `aria-label` und Textalternative, Werte aus dem Rechenkern oder `src/lib/nums`, meist statisch ohne JavaScript; Füllungen (z. B. 05/2 «Vier Becken» mit Zustand «Catch-up läuft») laufen über die CSS-Scroll-Timeline und sind bei reduzierter Bewegung aus. **Grund:** Auftrag «Jeder Abschnitt hat mindestens ein visuelles Element».

## D-45 · 02.12.2026 · Claude (Phase D, Ablauf)

**Frage:** Um etwa 02:00 erreichten alle Agents das Nutzungslimit, danach wurde der Worker neu gestartet; die Sitzung lief erst um 06:25 weiter, nach der Frist 04:00. **Entscheid:** Nach der Frist keine neuen Features. Nur Arbeit, die vor dem Limit grün committet war, wurde zusammengeführt (Batch 2 und das Lab-System), mit `npm run check`, Build, Backtest und allen E2E-Tests auf Chromium 390 und 1440 vor dem Push. Unfertige, nicht committete Änderungen der Agents sind nicht im Branch. **Grund:** Regel «nur grüne Stände pushen» und «ab 03:40 keine neuen Features».

## D-46 · 02.12.2026 · Auftraggeber

**Frage:** Die CI für den Endstand der Nacht war rot (877 grün, 13 rot, 2 wackelig) und lief mit 34 Minuten fast ins Zeitlimit. **Entscheid:** (1) Die E2E-Tests laufen als vier parallele Jobs, einer pro Gerät, mit eigenem Artefakt. (2) Tests erkennen Telefone über `tests/e2e/device.ts` (`390` oder `iphone` im Projektnamen); bisher liefen auf dem iPhone die Desktop-Tests. (3) Bei reduzierter Bewegung gilt global `transition-property: none` statt einer Mini-Dauer, weil WebKit die registrierte Eigenschaft `--p` unter `transition: all` animiert und die Reglerfüllung hinter dem Daumen herlief. (4) Die Fokusmarke der Becken-Optionen hängt an `:focus`, weil WebKit nach Pfeiltasten in einer Radiogruppe `:focus-visible` nicht setzt. (5) Namen von Autorinnen und Autoren wissenschaftlicher Quellen sind in Quellenangaben und Modellnamen erlaubt (Zeitraffer: «Yale-Modell nach Takahashi und Alexander (2002)»); die Regel «keine Personennamen» gilt weiter für Personen aus der Branche. (6) Ein deaktivierter Regler zeigt keine Wertblase, auch nicht die letzte nach einem Tastendruck (axe fand im Pacing-Labor eine halb sichtbare Blase auf der verblassten Schiene). (7) Läuft beim axe-Lauf gerade das Intro des Zeitraffers, warten die Tests, bis es fertig ist, und springen dann wieder nach oben; sonst misst axe Phasenknöpfe mitten im Farbwechsel (in der CI einmal wackelig). (8) Der Wisch-Schutz des Regler-Docks startet bei −∞ statt 0: Ein Tipp auf «Regler» in den ersten 400 ms nach dem Laden wurde sonst verschluckt (auf schnellen Geräten und in der CI reproduzierbar). **Grund:** Freigabe des Auftraggebers für die Nach-Runde; die Regel aus D-02 und Master-Prompt §2 war für Quellenangaben zu streng.

## D-47 · 02.12.2026 · Auftraggeber

**Frage:** Der Arbeits-PC öffnet die Pages-Adresse nicht. Wie kommt Dry Powder dorthin? **Entscheid:** Zusätzlich zur Website eine einzige Offline-Datei `release/dry-powder.html` nach dem Vorbild von Forward First (dort D-13, D-40, D-41): Doppelklick über `file://` in Chrome und Edge, iPad-Dateien-App, alles in einer Datei, kein Netz, Transport per Mail. Die Website bleibt primär und unverändert. Umsetzung als eigener Auftrag `docs/OFFLINE.md` (Phase O) in einer frischen Claude-Code-Session. Ändert D-08: Die Offline-Datei ist kein Stretch-Ziel mehr. **Grund:** Nur eine Datei läuft auf dem Arbeits-PC; Forward First hat den Weg mit demselben Stack erprobt. Eine frische Session mit klarem Auftrag liefert für eine mehrstündige Portierung mehr Qualität als die Fortsetzung der langen Nach-Runde.

## D-48 · 02.12.2026 · Claude (Phase O, Plan)

**Frage:** Wie wird Dry Powder zur Offline-Datei, mit der kleinsten Änderung am Web-Code? **Entscheid:** Die Pipeline von Forward First (dort D-13, D-40, D-41, D-42; Stand des Repos vom 02.12.2026) wird übernommen und angepasst, jede übernommene Datei mit Quellenhinweis im Kopf, Präfix `DP_` bzw. `dp-` statt `FF_`/`ff-`:

- `npm run build:offline` = Astro-Build nach `dist/` wie heute, danach `scripts/build-offline.ts`. Pro Seite bleibt der Inhalt von `<main id="main">`; Kopf (Skip-Link, Navigation), Footer und der kleine Glossar-Konfigurationsblock kommen einmal als «Chrome» in die Datei. Alle 95 Seiten als JSON, gzip und Base64 in einem `<script type="application/octet-stream">`-Block. Die fünf Weiterleitungsseiten `/module/<slug>/` werden Aliasse.
- **Basis-Pfad:** Der Build schreibt `href="/Private-Equity-Learning-Tool/…"` zu `href="#/…"` um; der Router macht dasselbe mit Links, die Inseln oder Skripte zur Laufzeit setzen. `src/lib/url.ts` (aus Forward First) liest und schreibt Query und Anker für Hash-Routen und normale URLs; `withBase` liefert in der Datei Hash-Routen.
- **Inseln:** `component-url` wird `data-dp-island="Name"`, Astros Server-Markup fällt weg; ein esbuild-Bundle (IIFE) enthält Preact, alle 24 Inseln, die sechs Seitenskripte und `fflate`.
- **Seitenskripte:** `initTopNav`, `initGlossary`, `initModulePage`, `initResume`, `initGlossaryPage` und `initAboutPage` werden idempotent: Jeder Aufruf räumt Listener, Observer und Abonnements des vorigen Aufrufs ab (`src/client/lifecycle.ts`, ein `AbortController` pro Skript). Die Website ruft sie wie bisher einmal beim Laden auf, der Offline-Router nach jedem Routenwechsel. Die zwei kleinen Inline-Skripte der Modulseite (Stepper-Scroll, Richtung der View Transition) und das `js`-Klassen-Skript des Zeitraffers übernimmt der Router.
- **Router** (`src/offline/main.tsx`, aus Forward First): `#/pfad/?query#anker`, Aliasse, 404, Scroll-Gedächtnis, Fokus auf `#main` und Ansage, `history.pushState` mit Hash-Fallback, Anker mit `data-target`. Die reine Logik (Route parsen, Links umschreiben, Aliasse auflösen) liegt in `src/lib/offline/` mit Vitest.
- **View Transitions:** `document.startViewTransition`, wenn vorhanden und keine reduzierte Bewegung, sonst direkter Wechsel.
- **Schriften:** die neun woff2, die auch die Website lädt (Plus Jakarta Sans latin 400–800, JetBrains Mono latin 500/600, STIX Two Text latin 400 normal und kursiv), als Data-URIs; Favicon als Data-URI, `og.png` entfällt.
- **CSP, Transport-Regel, Startdiagnose, Version und byteidentische Kopie** wie Forward First D-41 (`scripts/lib/transport.ts`, `semantics.ts`, `filecheck.ts`, `version.ts`, `src/offline/diagnose.ts`); `window.__DP_OFFLINE__`, `window.__DP_READY__`, `release/dry-powder.html` und `release/dry-powder-v1.html`.
- **Grenzen** als Konstanten oben in `scripts/build-offline.ts`: Ziel 3 MB, Abbruch über 5 MB.
- **Tests:** `playwright.offline.config.ts` und `tests/offline/` öffnen die Datei über `file://` mit gesperrtem Netz; Chromium 1440 × 900 und 390 × 844 lokal, WebKit iPad 820 × 1180 und 1180 × 820 nur in der CI.

**Grund:** Forward First hat denselben Stack und den Weg auf beiden Geräten erprobt; die ganze Astro-Pipeline (MDX, `<Num>`, Inseln) bleibt die einzige Quelle, neu ist nur der Router und das Einhängen der Inseln.

## D-49 · 02.12.2026 · Claude (Phase O, M4 Härtung)

**Frage:** Was ändern die unabhängigen Reviews (PC-Browser über `file://`, iPad WebKit, Router-Zustand) an der Offline-Datei? **Entscheid:** Drei Reviewer ohne eigene Bauerfahrung, jeder Befund von einem separaten Skeptiker nachgestellt (Router 10, iPad 8 und PC 7 Befunde, einer davon doppelt: keiner widerlegt, einige mit anderem Umfang oder anderer Ursache). Umgesetzt:

- **Kopf und Footer:** `#dp-top` und `#dp-bottom` sind `display: contents`, damit der Kopf wie auf der Website an der Seite klebt (vorher scrollte er weg). Jede Seite startet mit sichtbarem, hellem Kopf.
- **Router:** Scrollposition pro Verlaufseintrag in `history.state` (beim Verlassen, bei `pagehide` und 400 ms nach dem Scrollen, nie bei jedem Scroll-Ereignis wegen der WebKit-Drosselung); Zurück, Vor und Neu laden stellen sie her, eine getippte Adresse beginnt oben. Seiteninterne Anker werden volle Hash-Routen mit eigenem Verlaufseintrag; ein blosses `#id` bleibt auf der offenen Seite; Anker mit Umlauten werden dekodiert; eine geänderte Query (getippt oder per `writeQuery`) baut die Seite neu auf.
- **Glossar:** Das «G»-Overlay schliesst bei der Wahl eines Treffers; das Popover öffnet über dem Begriff, wenn darunter kein Platz ist (`src/lib/popover.ts`); auf Touch-Geräten 44 px für Buchstaben und Chips, auf Tablets bricht die A–Z-Leiste um; ein Muster, das eine alte Engine nicht kompiliert, bleibt unverlinkt, die Listener kommen trotzdem; der Hinweis auf «G» sagt «mit Tastatur»; Ankerziele sind auch mit `[data-target]` hervorgehoben.
- **Regler:** Der native Daumen ist 44 px breit (Touch-Ziel und Wert-Abbildung, `--hit`), der gezeichnete bleibt 22 px; ein Tipp auf die Schiene ausserhalb des Daumens setzt den Wert (iOS WebKit zieht nur am Daumen).
- **CSS-Ziel:** `vite.build.cssTarget` Safari 15, iOS 15, Chrome 100, Edge 100: `-webkit-backdrop-filter` bleibt (Glas in Safari 17), Media Queries bleiben `max-width` statt Bereichssyntax. Die tatsächliche Untergrenze ist wegen `color-mix`, Container Queries und Lookbehind im Glossar Safari bzw. iPadOS 16.4 und Chrome 111.
- **Datei:** Externe Quellen öffnen in einem neuen Tab (die Datei bleibt offen); der Ladetext sagt «am Computer» und nennt für das iPad die Website als normalen Link, weil iPadOS lokale HTML-Dateien nicht im Browser öffnet.

- **PC-Browser:** Das «G»-Overlay beginnt auf jeder neuen Seite leer (wie die Website). Eine mit Ctrl+S gespeicherte Kopie räumt ihre Reste (zweiter Glossar-Block, Overlay, Popover) beim Start und bei `DOMContentLoaded` weg. Die Startdiagnose wartet auf einem langsamen Netzlaufwerk bis `DOMContentLoaded`, statt nach 4 s einen falschen Alarm zu zeigen. Zwei CSS-Regeln, die nur durch die Ladereihenfolge wirkten, sind korrigiert: das Ghost-Key-Feld der Waterfall-Legende (auf der Website ein Kasten von 148 × 67 px) und die tote Schriftgrösse des Hero-Chips; die CSS-Reihenfolge im Build bleibt, weil sich die Seiten in 61 Paaren widersprechen. Die dunkle Labor-Bühne druckt mit ihren Farben (`print-color-adjust: exact`).
- **Bekannter Unterschied:** Das Atlas-Quiz beginnt nach «Profil ansehen» und Zurück eine neue Runde (jede Montage zieht neue Fragen); die Website behält sie nur, wenn der Browser die Seite aus dem Back-Forward-Cache holt. Später möglich: Runde in `history.state`.

**Grund:** Auftrag `docs/OFFLINE.md` §7 (M4); Gleichverhalten mit der Website und die Geräte des Auftraggebers (Arbeits-PC, iPad). Jede Korrektur hat einen Regressionstest in `tests/offline/review.spec.ts` oder einen Unit-Test.
