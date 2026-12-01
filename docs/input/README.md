# Eingaben für den GP-Atlas und das Glossar

Diese Dateien stammen aus einem früheren, privaten Schulungsprojekt des Auftraggebers («Wer kann was»: elf General Partners, Glossar, Pattern-Übung) und wurden für dieses öffentliche Repo bereinigt. Entfernt wurden jeder Bezug zu einem Arbeitgeber oder dessen Produktpalette, Allokationsbegründungen («Eine X-Allokation ist …») und Personennamen.

| Datei | Inhalt | Verwendung |
|---|---|---|
| `gp-atlas.json` | `meta`, 6 Achsen der Positioning-Matrix, 6 Sektoren, 11 Häuser (5 Voll-, 6 Kurzprofile) mit Kennzahlen, Quelle und Stand, Positionen, Feldern (DNA, Strategien, Sektor-Edge, Sweet Spot, Deal-Archetypen, Geografie, Value-Creation-Playbook), Recognition Cue, Watch-outs, Ankerdeals, Heatmap mit Belegen, Rechercheaufträgen | GP-Atlas (alle Ansichten), Querverweise in den Modulen |
| `gp-quiz.json` | 31 Fragen der Pattern-Übung «Wer war's?» mit Schwierigkeit, Kategorie, Lösung, Merkmalen, Begründung und dem typischen Verwechslungs-Haus (`notThis`) | Quiz-Modus im GP-Atlas |
| `glossary-seed.json` | 28 Fachbegriffe mit Definition, Beispiel und Regex für die automatische Verlinkung im Text (`re`, `cs` = case-sensitive, `prio`) | Startpunkt fürs Glossar (Ziel: ca. 120 Begriffe) |
| `blocklist-sha256.json` | Sperrwörter als SHA-256-Hashes | Content-Lint (`docs/MASTER_PROMPT.md` §2) |

## Regeln

- **Daten sind Eingabe.** In Code übernehmen (z. B. nach `src/data/gp/*.ts` mit Typen und Schema-Prüfung), nicht frei umschreiben. Kürzen für die Darstellung ist erlaubt, Inhalte verändern nur mit Grund und Eintrag in `DECISIONS.md`.
- **Stand und Quelle.** Alle AuM-Zahlen haben Stand 30.06.2026 (Advent: Dez. 2024) und eine Quelle in `aum.source`. Beim Aktualisieren gilt: neueste publizierte Zahl, Quelle mit Datum in `src/content/sources.md`, alte Zahl ersetzen, Stand im UI anzeigen.
- **Positionen und Heatmap** sind eigene Einschätzungen. Das UI sagt das an jeder Stelle, wo sie erscheinen (kurzer Hinweis plus Methodik-Seite).
- **`research.*HintUnverified`** sind Suchhinweise, keine Fakten. Erst nach Prüfung mit Quelle übernehmen; was sich nicht belegen lässt, bleibt weg und kommt als offene Frage in `PROGRESS.md`.
- **Produkte für Privatanleger** nur beschreibend (Name, Anlageklasse, Struktur, Lancierungsjahr), ohne Performance, ohne Gebührenvergleich, ohne Link zum Zeichnen. Hinweis: «Beispiele zur Veranschaulichung, keine Empfehlung».
- **Deal-Status** (`EXITED`, `CLOSED`, `IPO`, `ANNOUNCED`) wird im UI übersetzt: verkauft, im Portfolio, Börsengang, angekündigt.
- **Keine Personennamen** im UI, auch nicht in neuen Recherchen (Gründer, CEOs). Firmennamen in Deals und Herkunft sind erlaubt.
- Der Glossar-Regex stammt aus einer anderen Laufzeitumgebung. Vor Übernahme prüfen (Lookbehind wird in aktuellen Browsern unterstützt; trotzdem mit Tests absichern).
