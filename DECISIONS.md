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
