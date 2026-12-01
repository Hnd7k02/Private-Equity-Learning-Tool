# Design: Richtung A «Zeitstrahl» mit dezenten Akzenten aus C «Nachtflug»

Entscheid D-05. Basis ist Richtung A, die nah an Forward First bleibt: hell, ruhig, Finance. Aus Richtung C kommen wenige, gezielt gesetzte kreative und farbige Elemente. Aus Richtung B nur das Interaktionsmuster des GP-Atlas. Ziel: Man erkennt sofort die Geschwister Forward First und Börsen-Atlas, aber Dry Powder hat einen eigenen Wow-Moment.

Tokens: `tokens.css` in diesem Ordner (Forward First 1:1 plus Block «Dry Powder»). In den Code kopieren nach `src/styles/tokens.css`.

## Referenzdateien

Die `.dc.html`-Dateien sind Entwürfe aus dem Design-Canvas. Sie laufen nicht eigenständig (sie laden die Canvas-Laufzeit `support.js`), sind aber gut lesbares HTML mit Inline-Styles: Abstände, Grössen, Farben und Aufbau direkt ablesen. **Zahlen darin sind Platzhalter** aus einem vereinfachten Modell; massgebend ist `docs/reference/REFERENCE_VALUES.md`.

| Datei | Zeigt | Übernehmen |
|---|---|---|
| `A-Start.dc.html` | Startseite Richtung A | Kopf, Hero, Fund-Zeitraffer mit KPI-Kacheln, Phasen-Schalter, Jahresregler, Formeln zum Aufklappen, Karten «Hier beginnen» und «GP-Atlas» |
| `A-Modul.dc.html` | Modulseite 05 Waterfall | Kopfband mit Breadcrumb, Familien-Chip, Abschnitts-Stepper; Lesespalte; Glossar-Popover; Waterfall-Rechner; Herleitung zum Aufklappen; Denkfehler, «In der Praxis», kurzer Check |
| `C-Start.dc.html` | Startseite Richtung C | **Nur** Lernpfad als J-Kurve mit Stationen und Vorschaukarte, Labor-Kacheln mit Mini-Grafiken, GP-Karten mit Sektor-DNA-Leiste. Den dunklen Hero **nicht** übernehmen |
| `C-Labor.dc.html` | LBO-Labor Richtung C | Dunkle Labor-Bühne (Raster, weicher Glow in Familienfarbe, Glas-Chips), Regler links, Grafik rechts, Szenario-Knöpfe, KPI-Kacheln; darunter helle Erklärkarten zum Aufklappen |
| `B-Atlas.dc.html` | GP-Atlas Richtung B | Interaktion: Matrix mit umschaltbaren Achsen, Punkt anklicken öffnet Profil, Chips als Legende und Auswahl, Profil mit Sektor-DNA und Ankerdeals. Optik an A/C anpassen (keine Seitenleiste) |

## Was aus A kommt (Grundgerüst)

- Fläche `#f4f5f7`, weisse Karten mit 1 px Rand `#e7e9ed`, Radius 24 px (Hero 28 px), schwarze Pill-Buttons, Sekundär-Button weiss mit Rand.
- Kopfzeile aus Glas (`--dp-glass-light`, Blur), Logo-Kachel schwarz mit J-Kurven-Glyphe, Navigation als Pills: Lernpfad · Labore · GP-Atlas · Glossar, rechts DE/EN-Schalter (V1: EN deaktiviert mit Tooltip «bald») und «Weiterlernen».
- Hero: Chip mit Punkt, H1 800, Laufweite −0.045em, zweizeilig «Private Markets / zum Anfassen.», Lead 19 px, zwei Buttons.
- Fund-Zeitraffer-Karte: Phasen-Schalter (Abrufe · Tiefpunkt · Exits · Bilanz), Beschriftung in Mono, 5 KPI-Kacheln (erste schwarz), Legende, Chart auf Blueprint-Raster, Jahresregler, Phasentext, «Formeln aufklappen».
- Modulseite: weisses Kopfband, Stepper als Chips (erledigt mit grünem Haken, aktiv schwarz), Lesespalte 680 px, Figures in voller Breite 1080 px.
- Callouts: «Denkfehler» amber (`--ff-warn-soft`), «In der Praxis» dunkel (`--ff-ink`), «Merksatz» weiss mit Familienpunkt, «Kurzer Check» mit sofortigem Feedback (grün/rot plus Text).

## Was aus C kommt (dezent, gezielt)

1. **Labor-Bühne.** Jedes Labor (J-Kurve, LBO, Waterfall, Kennzahlen, Kapitalstruktur, Gates, Pacing) sitzt auf einer dunklen Bühne: `--dp-night`, Raster `--dp-night-grid` 40 px, ein grosser weicher Radialverlauf in der Glow-Farbe der Modulfamilie hinter der Grafik, Glas-Chips für Szenarien. Erklärtext und Callouts bleiben hell. Höchstens **eine** dunkle Fläche pro Seite.
2. **Lernpfad als J-Kurve** auf der Startseite (ab 900 px Breite): die Linie in Familienfarben, gestrichelte Lote zur Beschriftungszeile, Stationen als Buttons, ausgewählte Station gross und gefüllt, darunter eine Vorschaukarte (Familie, Titel, Kurztext, 4 Abschnitte, Labor-Box dunkel mit «Modul starten»). Unter 900 px: vertikale Liste mit derselben Vorschau als Aufklapp-Element.
3. **Labor-Kacheln** mit Mini-Grafik (Sparkline, Mini-Bridge, Mini-Waterfall) als dunkles Band auf der Startseite. Das ist die eine dunkle Fläche der Startseite.
4. **Farbakzent im H1:** zweite Zeile in `--dp-mechanik` (blau). Sonst keine farbigen Headlines.
5. **GP-Karten** mit Ticker-Kachel und Sektor-DNA-Leiste (6 Segmente in Heat-Dichte).

## Was aus B kommt

Nur die Interaktion des GP-Atlas (siehe `B-Atlas.dc.html`) und die Sparklines in KPI-Kacheln, wo sie helfen (z. B. Kennzahlen-Labor). Keine Seitenleiste, kein Ticker-Band über der Seite.

## Farbsemantik (überall gleich)

| Bedeutung | Token | Hell | Auf der Bühne |
|---|---|---|---|
| Abrufe / Geld raus | `--dp-call` | `#ea580c` | `--dp-night-orange` |
| Ausschüttungen / Geld zurück | `--dp-dist` | `#2563eb` | `--dp-night-blue` |
| J-Kurve (kumulierter Netto-Cashflow) | `--dp-jcurve` | `#0e1116` | Weiss mit weichem Glow |
| NAV | `--dp-nav` | Blau 9 % | Blau 8 % |
| LP / GP | `--dp-lp` / `--dp-gp` | Blau / Orange | hell Blau / hell Orange |
| Gewinn / Verlust | `--dp-gain` / `--dp-loss` | Grün / Rot | hell Grün / Orange |
| Familien | `--dp-mechanik` … `--dp-praxis` | Blau, Violett, Orange, Teal | Glow 18–22 % |

Farbe ist nie die einzige Information: Legenden, Labels, Muster (gestrichelt) und Text gehören dazu.

## Typografie

Plus Jakarta Sans 400–800 (UI und Text), JetBrains Mono 500–600 (Zahlen, Ticker, Achsen, Labels in Versalien mit 0.08em Laufweite), STIX Two Text (Formeln, Variablen kursiv). Selbst gehostet über Fontsource als woff2-Subset, `font-display: swap`. Zahlen immer `font-variant-numeric: tabular-nums`.

## Grafiken

- Handgeschriebenes SVG, keine Chart-Bibliothek. `viewBox`, skaliert mit der Breite, Linien 1 px Raster, Nulllinie dunkler.
- Jede Grafik: `role="img"`, `aria-label` mit den Kernzahlen und eine Textalternative (aufklappbare Tabelle «Werte als Tabelle»).
- Werte, die einem Regler folgen, folgen ohne Verzögerung (kein Tween, keine CSS-Transition auf der bewegten Eigenschaft). Animationen nur bei Zustandswechseln (Szenario-Knopf, Phase), mit Feder `--dp-spring`.
- Punkte sitzen exakt auf ihrer Linie. Labels kollidieren nicht (einfache Kollisionsvermeidung: Label-Seite wechseln, Mindestabstand).
- «Wow» entsteht durch Bewegung mit Sinn: Zeitraffer zeichnet die J-Kurve, Waterfall füllt Stufe für Stufe, Bridge-Balken wachsen beim Szenariowechsel. Kein Effekt ohne Lerninhalt.

## Responsive

390 (iPhone), 820 (iPad hoch), 1180 (iPad quer), 1440 (Desktop). Kein horizontaler Seiten-Scroll. Unter 760 px rutschen Labor-Regler unter die Grafik, KPI-Kacheln in 2 Spalten, Tabellen in einen scrollbaren Rahmen. Touch-Ziele ≥ 44 px. Regler mit grossen Griffen.

## Nicht machen

Kein Neon, keine Leuchtkonturen, keine Farbverläufe über Text, keine Emojis, kein Dark Mode, keine zweite dunkle Fläche pro Seite, keine Logos oder Markenfarben von GPs (Ticker-Kachel statt Logo), keine Farben oder Schriften irgendeiner Bank (insbesondere kein Rot als Signalfarbe für Marken).
