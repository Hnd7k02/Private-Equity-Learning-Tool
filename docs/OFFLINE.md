# Phase O: Dry Powder als eine Offline-HTML-Datei

Auftrag für eine frische Claude-Code-Session. Lies vorher `CLAUDE.md`, `PROGRESS.md` und `DECISIONS.md` (D-08, D-46, D-47). Aufgaben in `docs/TASKS.md`, Abschnitt «Phase O». Für diese Phase ersetzt dieses Dokument den Nachtmodus aus `docs/MASTER_PROMPT.md` §0 und §14; alle anderen Regeln aus `CLAUDE.md` gelten weiter.

## 1. Ziel

- Eine einzige Datei `release/dry-powder.html`. Doppelklick auf dem Arbeits-PC öffnet sie über `file://` in Chrome und Edge; auf dem iPad öffnet sie die Dateien-App (WebKit). Kein Server, kein Netz, kein Login.
- Gleicher Inhalt und gleiche Interaktivität wie die Website: alle 95 Seiten, alle 24 Inseln, Glossar mit Suche und «G»-Overlay, GP-Atlas, Quiz, Fortschritt.
- Die Datei reist per Mail auf den Arbeits-PC. Sie muss den Mailversand überstehen (Transport-Regel, §4).
- Die Website auf GitHub Pages bleibt unverändert und primär (iPhone, privat). `npm run build`, die Web-E2E-Tests und das Pages-Deployment laufen weiter wie heute.

## 2. Vorbild: Forward First (gleicher Stack, erprobter Weg)

Forward First ist ein Geschwister-Tool mit Astro, Preact und MDX, das genau so ausgeliefert wird. Übernimm die Architektur, erfinde sie nicht neu.

```bash
git clone --depth 1 https://github.com/Hnd7k02/FX-and-ETD-Learning-File /tmp/ff
```

Lies dort zuerst:

- `DECISIONS.md`: D-13 (eine Datei, Arbeits-PC und iPad), D-40 (Build-Pipeline, Router, Inseln, Schriften, CSP), D-41 (Transport-Regel, Startdiagnose, Version), D-42 (Tween-Regel; in Dry Powder grösstenteils schon umgesetzt).
- `scripts/build-offline.ts` und `scripts/lib/` (`transport.ts`, `semantics.ts`, `filecheck.ts`, `version.ts`, `cli.ts`).
- `src/offline/` (`main.tsx` Router und Insel-Mount, `diagnose.ts`, `virtual.d.ts`) und `src/lib/url.ts`.
- `playwright.offline.config.ts`, `tests/offline/` (`fixtures.ts`, `frames.ts`, `links.spec.ts`, `offline.spec.ts`, `sliders.spec.ts`, `smooth.spec.ts`, `transport.spec.ts`).
- `.github/workflows/release.yml`.

Übernimm Code mit Quellenhinweis im Dateikopf, passe ihn an Dry Powder an und halte Präfixe konsistent (`DP_` statt `FF_`, `data-dp-island`).

## 3. Architektur (verbindlich)

1. **Build:** `npm run build:offline` = Astro-Build nach `dist/` (wie heute), danach `scripts/build-offline.ts`. Das Skript liest alle vorgerenderten Seiten aus `dist/`, behält pro Seite den Inhalt von `#main`, Kopf und Footer und packt alle Seiten als JSON, gzip und Base64 in einen `<script type="application/octet-stream">`-Block. Weiterleitungsseiten (`/module/<slug>/` → Abschnitt 1) werden Routen-Aliasse.
2. **Basis-Pfad:** Alle Links tragen `/Private-Equity-Learning-Tool/` (`withBase`). Der Build und der Router schreiben interne Links auf Hash-Routen um: `/Private-Equity-Learning-Tool/module/04-buyout-lbo/2/` → `#/module/04-buyout-lbo/2/`. Links, die Inseln zur Laufzeit bauen (z. B. `AtlasQuiz`), laufen über einen URL-Helfer, der für Hash-Routen und normale URLs funktioniert (Vorbild `src/lib/url.ts`). Das betrifft auch Code, der Query oder Anker liest (`AtlasCompare`, `src/lib/atlas/compare.ts`, `src/client/glossary-page.ts`, `src/client/about-page.ts`).
3. **Inseln:** Astros Server-Markup der Inseln fällt weg; `component-url` wird `data-dp-island="Name"` mit denselben Props. Ein esbuild-Bundle (IIFE, kein ES-Modul) enthält Preact, alle 24 Inseln (`AssetClassMap`, `AtlasCompare`, `AtlasDna`, `AtlasGallery`, `AtlasHeatmap`, `AtlasMatrix`, `AtlasQuiz`, `CapitalStackLab`, `EvergreenLab`, `FundZeitraffer`, `HeroMonitor`, `JCurveLab`, `KennzahlenLab`, `LboLab`, `LearningPath`, `MarketTreemap`, `PacingLab`, `ProgressMeter`, `PublicPrivateToggle`, `Quiz`, `ResetProgress`, `RiskReturnMap`, `StructureLab`, `WaterfallLab`), die Seitenskripte und `fflate` zum Entpacken.
4. **Seitenskripte:** Die sechs Skripte in `src/client/` (`about-page`, `glossary-page`, `glossary`, `module`, `resume`, `topnav`) laufen heute einmal pro Seitenaufruf. Mach daraus idempotente `init()`-Funktionen mit Aufräumen. Die Website ruft sie beim Laden auf (keine Verhaltensänderung), der Offline-Router nach jedem Routenwechsel. Das Web-Verhalten bleibt durch die bestehenden E2E-Tests abgesichert.
5. **Router** (`src/offline/main.tsx`): `#/pfad/?query#anker`, Aliasse, 404-Seite, Scroll-Gedächtnis für Zurück und Vor, Fokus auf `#main` plus Ansage bei jedem Wechsel. Klicks nutzen `history.pushState`, ein Hash-Wechsel ist der Fallback. Anker (`#term-…`, `#src-…`, `#methodik`) markieren das Ziel (`data-target` statt `:target`) und setzen den Fokus. Reine Logik (Routen parsen, Links umschreiben, Aliasse) als reine Funktionen in `src/lib/offline/` mit Vitest, damit die Coverage von `src/lib` bei ≥ 90 % bleibt.
6. **View Transitions:** Die Website nutzt seitenübergreifende Übergänge (`@view-transition` in `dp.css`). In der Datei: `document.startViewTransition`, wenn vorhanden, sonst ohne; bei reduzierter Bewegung immer ohne.
7. **Schriften:** Die 9 selbst gehosteten woff2 (Plus Jakarta Sans, JetBrains Mono, STIX Two Text inkl. Griechisch, rund 150 KB) als Data-URIs, nur die Teilmengen, die die Seiten brauchen. Favicon als Data-URI; `og.png` entfällt.
8. **CSP** wie Forward First D-41: `default-src 'none'`, `script-src 'unsafe-inline'`, `style-src 'unsafe-inline'`, `img-src data:`, `font-src data:`, `connect-src 'none'`. Kein einziger Netzaufruf; der Build bricht ab, wenn noch etwas aus der Datei zeigt.
9. **Speicher:** Fortschritt in `localStorage` (`dp-progress-v1`) wie im Web, mit dem bestehenden Fallback, wenn Speicher gesperrt ist. Ebenso die Einstellung für das «G»-Kürzel.
10. **Grösse:** Ziel ≤ 3 MB, Maximum 5 MB (der Build bricht darüber ab). Schätzung aus dem heutigen `dist/`: rund 5 MB HTML (gzip und Base64 etwa 1–1.5 MB), 0.9 MB JS (minifiziert weniger), 0.46 MB CSS, 0.15 MB Schriften.

## 4. Transport-Regel und Startdiagnose (Forward First D-41, vollständig)

- Jedes Byte der Datei ist 0x0A oder 0x20–0x7E; nur die Escapes, die den Mailtest überstanden haben. esbuild mit `charset: 'ascii'`, Nicht-ASCII in Regex-Literalen als `\uXXXX` im Quelltext.
- Bedeutungsbeweis mit acorn und `@eslint-community/regexpp` (exakte Versionen wie Forward First), Mailsimulation, alle Prüfungen auf den zurückgelesenen Bytes, temporäre Datei erst am Ende umbenennen.
- HTML-Text als `&#N;`, Sonderzeichen in CSS nur über die erlaubten Escapes oder `content: attr(data-…)`.
- Startdiagnose: `window.__DP_OFFLINE__` als erste Anweisung, `window.__DP_READY__`, sobald die erste Seite steht; nach 4 s ohne Ready eine gelbe Box mit Version, Flags, Längen, «lokal» oder «Netzlaufwerk», Browser, CSP-Verstössen und JS-Fehlern (nur Text, kein Pfad).
- Version nur in `OFFLINE_VERSION` (`scripts/lib/version.ts`); `release/dry-powder.html` und `release/dry-powder-v1.html` sind byteidentisch (SHA-256 im Build und in den Tests geprüft). Die Version steht in der Datei sichtbar auf der Über-Seite.

## 5. Tests

- Bestehend und unverändert grün: `npm run check`, `npm run build`, Web-E2E auf allen vier Geräten.
- Neu `playwright.offline.config.ts` und `tests/offline/`: Die gebaute Datei öffnet über `file://` mit gesperrtem Netz (jede Anfrage lässt den Test scheitern). Projekte: Chromium 1440 × 900 (Arbeits-PC) und 390 × 844; WebKit iPad 820 × 1180 und 1180 × 820 nur in der CI.
- Abdecken: alle Routen per Klick erreichbar (Crawl über die Links in der Datei), keine Konsolenfehler; alle 24 Inseln hydratisiert; in jedem der 9 Labore folgt ein Regler sofort (Tween-Regel, von Forward First `sliders.spec.ts` übernehmen und anpassen); Glossar-Suche mit `?q=`, Umlauten und Leerzeichen; Anker; Zurück und Vor; Fortschritt bleibt nach Neuladen; 404; Startdiagnose (kaputter Datenblock zeigt die gelbe Box); Transport (Mailsimulation, Zeichen auf dem Bildschirm: Umlaute, «», ’, Δ, σ, ×, ·); Dateigrösse; byteidentische Kopien; axe auf je einer Seite pro Seitentyp.

## 6. CI und Release

- `ci.yml`: zusätzliche parallele Jobs «Offline Chromium» und «Offline WebKit iPad» (gleiches Muster wie die E2E-Jobs aus D-46).
- `release.yml` (nur von Hand, `workflow_dispatch`): Build, alle Tests, dann ein GitHub Release `vYYYY.MM.DD-<run>` mit `dry-powder.html` als Anhang. Jeder Fehler stoppt vor dem Release.
- `release/dry-powder.html` wird committet, damit der Auftraggeber die Datei sofort vom Branch laden kann (wie Forward First).

## 7. Ablauf und Arbeitsweise

- Arbeite ohne Rückfragen. Entscheide, halte die Wahl änderbar (Build-Konstanten oben in `scripts/build-offline.ts` oder `src/config.ts`) und trage sie als D-48 ff. in `DECISIONS.md` ein.
- Nach jedem abgeschlossenen Task committen und pushen, mindestens alle 30 Minuten, nur grüne Stände (Exit-Codes prüfen).
- **Meilensteine, damit jederzeit eine brauchbare Datei existiert** (die Session kann am Nutzungslimit enden):
  1. M1 Durchstich: alle Seiten, Router, alle Inseln, Schriften, CSP; die Datei läuft in Chromium über `file://`. Sofort als `release/dry-powder.html` pushen.
  2. M2 Transport-Regel und Startdiagnose. Pushen.
  3. M3 Offline-Tests, CI-Jobs (WebKit nur in der CI), `release.yml`. Pushen.
  4. M4 Härtung: unabhängige Reviews per Subagent (PC-Browser über `file://`, iPad WebKit, Router-Zustand); jeder Befund wird von einem Skeptiker gegengeprüft, dann behoben. Ein Agent prüft nie seine eigene Arbeit.
- Danach QA-Runden bis das Limit erreicht ist: Screenshots der Datei auf 1440 und 820 ansehen, Befunde beheben.
- Am Ende: CI grün, Pull Request auf `main` offen (nicht mergen, das macht der Auftraggeber), Bericht oben in `PROGRESS.md`: Version, Dateigrösse, Testresultate, wie man die Datei lädt, offene Punkte.

## 8. Definition of Done

- [ ] `release/dry-powder.html` ≤ 5 MB (Ziel ≤ 3 MB), läuft per Doppelklick über `file://` in Chromium ohne Netz; WebKit-iPad-Tests in der CI grün.
- [ ] Alle 95 Routen, alle 24 Inseln, Glossar, Atlas, Quiz und Fortschritt funktionieren wie im Web.
- [ ] Transport-Regel und Startdiagnose im Build und in den Tests geprüft.
- [ ] `npm run check`, `npm run build`, Web-E2E und Offline-E2E grün; Coverage in `src/lib` ≥ 90 %.
- [ ] Footer und Über-Seite mit «Nur zu Bildungszwecken. Keine Anlageberatung. Beispielwerte, keine Marktdaten.» auch in der Datei.
- [ ] `DECISIONS.md` und `PROGRESS.md` aktuell, Pull Request offen.

## 9. Startprompt für Claude Code

> Lies CLAUDE.md, PROGRESS.md und DECISIONS.md, dann docs/OFFLINE.md. Setze Phase O aus docs/TASKS.md vollständig um: Dry Powder als eine Offline-HTML-Datei nach dem Vorbild von Forward First. Arbeite ohne Rückfragen durch, halte die Meilensteine aus §7 ein, committe und pushe nach jedem Task, nur grüne Stände. Am Ende CI grün, Pull Request auf main offen und Bericht in PROGRESS.md.
