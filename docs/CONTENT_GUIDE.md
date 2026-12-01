# Content Guide: So wird ein Abschnitt geschrieben

Hausstil für alle Module. Zuerst `CLAUDE.md` lesen. Vorbild ist der Content Guide von Forward First (`Hnd7k02/FX-and-ETD-Learning-File/docs/CONTENT_GUIDE.md`); die Bausteine dort (Num, Fact, Formula, Derivation, Takeaway, Figure, Callout) werden übernommen und angepasst.

## Haltung

- **Lernen zuerst.** Jeder Abschnitt beantwortet eine Frage, die man nach dem Lesen beantworten kann. Kein Storytelling um seiner selbst willen. Das Beispiel (Beispielfonds, Beispielfirma) liefert die Zahlen, keine Handlung, keine Personen.
- **Zeigen statt behaupten.** Wo es geht, kommt die Einsicht aus einer Interaktion: «Zieh den Exit-Multiple auf 8×: Was passiert mit der IRR?»
- **Kurz.** Deutsch, Schweizer Schreibweise (ss, nie ß), Du-Form, kurze Sätze, aktive Verben. Pro Abschnitt 250–450 Wörter ohne aufklappbare Teile.
- **Fachbegriffe bleiben englisch**, wo die Branche sie englisch nutzt (Capital Call, Carried Interest, Hurdle, Catch-up, Dry Powder, Unitranche, Continuation Fund). Beim ersten Auftreten pro Abschnitt als Glossar-Begriff verlinkt (Popover).

## Dateien pro Modul

```
src/content/modules/{slug}/de/1.mdx … 4.mdx   Abschnitte
src/content/quiz/{slug}.ts                    4 Quizfragen + 1 Check-Frage pro Abschnitt
src/lib/nums/m{NN}.ts                         Zahlen des Moduls (Schlüssel "m{NN}.…"), aus dem Rechenkern
src/content/facts/m{NN}.ts                    belegte Fakten des Moduls (optional), Quelle in sources.md
src/components/islands/{Name}.tsx             Preact-Inseln (Labore, interaktive Figuren)
src/components/figures/{Name}.astro           Astro-Wrapper, der die Insel hydriert
```

Englisch (Stretch, D-09): `src/content/modules/{slug}/en/…` mit gleicher Struktur. Alle UI-Strings von Anfang an in `src/i18n/dict/*.ts`, damit Englisch später nur Übersetzung ist.

## Aufbau eines Abschnitts

Die vier Abschnitte jedes Moduls folgen dem Muster:

1. **Intuition**: Was ist das, warum gibt es das? Ein Bild oder Vergleich aus dem Alltag, eine einfache Grafik.
2. **Mechanik**: Wie funktioniert es genau? Schema zum Aufklappen, Begriffe, Ablauf.
3. **Rechnen / Labor**: Das Labor des Moduls auf der dunklen Bühne, ein durchgerechnetes Beispiel mit `<Num>`, Formel und Herleitung zum Aufklappen.
4. **In der Praxis**: Wie es in echten Fonds aussieht, typische Klauseln und Zahlen mit Quelle, Risiken, Querverweis in den GP-Atlas.

Innerhalb eines Abschnitts, in dieser Reihenfolge:

| Baustein | Pflicht | Inhalt |
|---|---|---|
| Einstieg | ja | 2–4 Sätze: Frage des Abschnitts und warum sie zählt |
| Kern | ja | Text plus mindestens eine Grafik oder Interaktion |
| `<Formula>` | wo es rechnet | Formel in STIX, Variablen kursiv |
| `<Derivation>` | wo es rechnet | Herleitung, standardmässig zugeklappt |
| `<Callout variant="warn" title="Denkfehler">` | mindestens 1× pro Modul | häufiges Missverständnis und die Korrektur |
| `<Praxis title="…">` | Abschnitt 4, sonst optional | dunkler Callout: wie es in der Praxis läuft, generisch |
| `<Takeaway>` | ja, immer zuletzt | Merksatz, ein bis zwei Sätze |
| Check-Frage | ja | kommt aus `src/content/quiz/{slug}.ts`, die Seite rendert sie unter dem Abschnitt |

## Zahlen

- Jede Zahl im Text kommt aus `<Num of="…" />` (Registry in `src/lib/nums/`), gerechnet vom Rechenkern `src/lib/pm`. Nie abtippen, auch nicht «ungefähr».
- Ausnahme: belegte Fakten (Marktgrösse, Jahreszahlen, Klauseln, regulatorische Schwellen) über `<Fact id="…" />` mit Quelle in `src/content/sources.md`.
- Formate de-CH über `src/lib/format.ts`: USD 1’000’000, USD 2.4 Mio., USD 1’346 Mrd., 8 % (geschütztes Leerzeichen), 1.67×, 10.9 %. Typografisches Minus (−). Jahre als «Jahr 4» oder «J4» in Grafiken.
- Jede Beispielzahl ist als Beispiel erkennbar («im Beispielfonds»). Der Footer sagt: «Beispielwerte, keine Marktdaten».

## Fakten und Quellen

- Lehrbuchwissen ist erlaubt (Definitionen, Mechaniken, Standardkonditionen wie «2 und 20» als übliche Grössenordnung). Konkrete Statistiken, Marktgrössen, Fondsgrössen, Daten und Ereignisse nur mit Quelle und Datum.
- Eintrag in `src/content/sources.md`: `## {id}` · Titel · Herausgeber · Datum · URL · was genau belegt ist.
- Unsicher? Weglassen und als offene Frage in `PROGRESS.md` notieren.
- Keine Personennamen. Keine Namen von Banken als Akteure im Text, ausser als historische Herkunft eines GP im Atlas. Kein Bezug zu einem Arbeitgeber.

## Interaktionen im Text

- Labore und Figuren werden mit einem Auftrag eingeleitet: «Stell die Haltedauer auf 3 Jahre.» Danach ein Satz, was man sehen sollte.
- Aufklappen (`<details>`-Semantik) für: Herleitungen, «Werte als Tabelle», Vertiefungen, Profile. Zugeklappt muss der Text trotzdem vollständig verständlich sein.
- Glossar-Popover öffnen per Klick/Tap, schliessen mit Esc, Klick daneben oder Schliessen-Button; Fokus kehrt zurück.

## Quiz

- Pro Modul 4 bewertete Fragen (bestanden ab 3 von 4) und pro Abschnitt eine Check-Frage.
- Typen: Single Choice mit 3–4 Optionen, Zahlenfrage (Antwort aus dem Rechenkern, Toleranz angeben), «Was passiert, wenn …?» mit Bezug zum Labor.
- Jede Antwort hat eine Erklärung, auch die falschen Optionen («Warum nicht»). Distraktoren sind plausible Denkfehler, keine Scherzantworten.

## Barrierefreiheit von Figuren

Jede Grafik hat `aria-label` mit den Kernzahlen und eine Textalternative (Tabelle zum Aufklappen). Regler haben sichtbare Labels mit Wert und Einheit. Tastatur: Pfeiltasten bewegen Regler, Szenario-Knöpfe sind echte Buttons.

## Beispiel für den Ton

Gut: «Der Fonds ruft dein Geld nicht auf einmal ab. Er holt es, wenn er eine Firma kauft. Deshalb liegt ein Teil deiner Zusage jahrelang auf deinem Konto: das Dry Powder.»

Schlecht: «Im Rahmen der Investitionsphase erfolgt die sukzessive Inanspruchnahme der zugesagten Mittel durch den Fondsmanager.»
