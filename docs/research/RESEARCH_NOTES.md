# Research Notes (T-508 / P4)

Stand: 1. Dezember 2026. Recherche für den GP-Atlas (`src/data/gp/research.json`), das Fakten-Register (`src/content/facts/research.ts`) und die Treemap in Modul 01 (`src/data/market.ts`). Quellen stehen in `src/content/sources/gp.md` und `src/content/sources/markt.md`.

## Wie geprüft wurde

- **Netzwerk.** In dieser Session waren nur `www.sec.gov` direkt abrufbar (EUR-Lex lieferte eine Bot-Sperre). Alle SEC-Dokumente (Form 8-K, 10-Q, 10-K, N-2, N-CSR, Form 10) wurden heruntergeladen und im Volltext geprüft. Alle anderen Quellen (Pressemitteilungen der Häuser, Preqin, McKinsey, IWF, FCA, Bundesrat, FINMA, Jefferies, NACUBO) sind über die Websuche geprüft: Titel, URL, Datum und die zitierten Zahlen stimmen in mehreren Treffern überein, das Dokument selbst konnte aber nicht geöffnet werden. Vor der Veröffentlichung lohnt sich ein Klick auf diese URLs.
- **Umrechnung.** EUR-Beträge sind zum Atlas-Kurs vom 30.06.2026 umgerechnet (1 EUR = 1.1394 USD, `meta.fxNote`), damit alle Häuser vergleichbar bleiben. Ein ECB-Kurs für den 30.09.2026 liess sich nicht verlässlich belegen.
- **Keine Performance.** Wo Quellen Renditen nennen (Investment Records, Fondsberichte), wurden sie bewusst nicht übernommen. Produkte nur mit Name, Anlageklasse, Struktur, Lancierungsjahr und Quelle.

## Fakten-Register `src/content/facts/research.ts`

| Fact-ID | Text (`de`) | Quelle | Stand | Passt zu | Vorbehalte |
|---|---|---|---|---|---|
| `m01.pmAum` | über USD 18’000 Mrd. | `cfa-rpc-2026-private-markets` | 2025-09 | 01 · Abschnitt 4 «Markt heute» | Summe aus PE, Private Credit, Real Estate, Infrastruktur und VC, Daten Preqin. Andere Anbieter (PitchBook, McKinsey) grenzen anders ab. |
| `m01.pmAum2003` | rund USD 1’000 Mrd. | `cfa-rpc-2026-private-markets` | 2003 | 01 · 4 (Wachstum) | Aus einer Grafik des Berichts, gerundet. |
| `m01.pmShare2003` | 3.4 % | `cfa-rpc-2026-private-markets` | 2003 | 01 · 4 | Anteil Private Capital am gesamten verwalteten Vermögen (public plus private). |
| `m01.pmShare2024` | 14.8 % | `cfa-rpc-2026-private-markets` | 2024 | 01 · 4 | wie oben |
| `m01.pmPrognose2031` | über USD 34’000 Mrd. | `preqin-pm-2031` | 2026-10 | 01 · 4 | **Prognose** für Ende 2031; im Text als Erwartung formulieren. |
| `m01.peAum2023` | rund USD 5’800 Mrd. | `preqin-foa-2029` | 2023-12 | 01 · 4, Treemap | PE ohne VC. Gleiche Quelle wie die Treemap. |
| `m01.vcAum2023` | rund USD 1’850 Mrd. | `preqin-foa-2029` | 2023-12 | 01 · 4, 07 · 1 | wie oben |
| `m01.debtAum2023` | rund USD 1’500 Mrd. | `preqin-foa-2029` | 2023-12 | 01 · 4, 08 · 1 | Preqin-Abgrenzung «Private Debt»; IWF kommt mit anderer Definition auf USD 2’100 Mrd. (`m08.creditAum`). Nicht mischen. |
| `m01.reAum2023` | rund USD 1’610 Mrd. | `preqin-foa-2029` | 2023-12 | 01 · 4, 07 · 4 | Private (unkotierte) Immobilienfonds. |
| `m01.infraAum2023` | rund USD 1’270 Mrd. | `preqin-foa-2029` | 2023-12 | 01 · 4, 07 · 3 | Unkotierte Infrastruktur. |
| `m01.altsAum2023` | rund USD 16’800 Mrd. | `preqin-foa-2029` | 2023-12 | 01 · 4 | Alternative Anlagen **inkl. Hedge Funds**, also mehr als Private Markets. |
| `m01.dryPowder` | USD 2’184 Mrd. | `spgmi-dry-powder-2025-12` | 2025-03-31 | 01 · 4, 02 · 3 | Private Equity (Auswertung von Preqin-Daten); Artikel vom Dezember 2025, Datenstand März 2025. Andere Anbieter melden andere Werte (PitchBook: Dry Powder aller Private-Capital-Fonds deutlich höher). |
| `m01.dryPowderPeak` | USD 2’305 Mrd. | `spgmi-dry-powder-2025-12` | 2023-12 | 01 · 4 | Rekord-Jahresendwert. |
| `m01.wealthShareGlobal` | rund die Hälfte | `bain-gper-2023-individuals` | 2023 | 01 · 4, Verweis 09 | Anteil der Privatanleger am weltweit verwalteten Vermögen. Älter als der Rest; neuere Zahl siehe offene Fragen. |
| `m01.wealthShareAlts` | 16 % | `bain-gper-2023-individuals` | 2023 | 01 · 4 | Anteil der Privatanleger an den AuM alternativer Fonds. |
| `m04.peMultiple2024` | 11.3× | `mckinsey-gpmr-2026-pe` | 2024 | 04 · 1 «Kaufpreis» | Median, EV/EBITDA, global, alle PE-Deals in der McKinsey-Stichprobe. |
| `m04.peMultiple2025` | 11.8× | `mckinsey-gpmr-2026-pe` | 2025 | 04 · 1 | wie oben |
| `m04.peDealValue2025` | USD 2’600 Mrd. | `mckinsey-gpmr-2026-pe` | 2025 | 04 · 4 oder 01 · 4 | Globaler PE-Dealwert, plus 19 % gegenüber 2024. |
| `m08.creditAum` | rund USD 2’100 Mrd. | `imf-blog-2024-private-credit` | 2023-12 | 08 · 1 «Kredite ohne Bank» | Vermögen **und** zugesagtes Kapital; IWF-Abgrenzung ohne Distressed, Infrastruktur und Real Estate. |
| `m08.creditPeManagers` | mehr als drei Viertel | `imf-gfsr-2024-04-ch2` | 2024-04 | 08 · 1 | Anteil der Private-Credit-Vermögen bei Managern mit PE-Geschäft. |
| `m08.creditPeSponsored` | rund 70 % | `imf-gfsr-2024-04-ch2` | 2024-04 | 08 · 1 | Anteil der Deals mit PE-Sponsor. |
| `m08.creditPrognose2030` | USD 4’500 Mrd. | `preqin-pm-2030` | 2025-10 | 08 · 1 | **Prognose** für 2030 (Preqin). |
| `m08.directLendingRaised2025` | rund USD 91 Mrd. | `spgmi-pc-fundraising-2025` | 2025 | 08 · 1 | Fundraising, nicht AuM; rund doppelt so viel wie die nächste Strategie. Ein belastbarer Direct-Lending-**Anteil** an den AuM fehlt (siehe offene Fragen). |
| `m09.secVolume2025` | USD 240 Mrd. | `jefferies-gsmr-fy2025` | 2025 | 09 · 1 | Rekordjahr, plus 48 %. Lazard, Evercore und Campbell Lutyens liegen in ähnlicher Grössenordnung, aber nicht identisch. |
| `m09.secLpLed2025` | rund USD 125 Mrd. | `jefferies-gsmr-fy2025` | 2025 | 09 · 1 | Aus Sekundärberichten über den Jefferies-Report; Summe mit GP-led ergibt die USD 240 Mrd. |
| `m09.secGpLed2025` | USD 115 Mrd. | `jefferies-gsmr-fy2025` | 2025 | 09 · 2 | |
| `m09.secGpLedShare2025` | 48 % | `jefferies-gsmr-fy2025` | 2025 | 09 · 2 | |
| `m09.secCapital2025` | USD 327 Mrd. | `jefferies-gsmr-fy2025` | 2025-12 | 09 · 1 | Dediziertes Secondary-Kapital (Dry Powder der Käufer). |
| `m09.secVolumeH1_2026` | USD 118 Mrd. | `jefferies-gsmr-2026-07` | 2026-06 | 09 · 1 | Evercore meldet für H1 2026 rund USD 121 Mrd., Lazard eine andere LP/GP-Aufteilung. Eine Quelle pro Satz verwenden. |
| `m09.secGpLedH1_2026` | USD 62 Mrd. | `jefferies-gsmr-2026-07` | 2026-06 | 09 · 2 | |
| `m09.secGpLedShareH1_2026` | 53 % | `jefferies-gsmr-2026-07` | 2026-06 | 09 · 2 | Erstmals seit 2021 GP-led in der Mehrheit (laut Report). |
| `m09.secLpLedH1_2026` | USD 56 Mrd. | `jefferies-gsmr-2026-07` | 2026-06 | 09 · 1 | |
| `m09.eltifReg` | Verordnung (EU) 2015/760 | `eu-reg-2015-760` | 2015-04-29 | 09 · 4 «Regulierung» | |
| `m09.eltifStart` | 9. Dezember 2015 | `eu-reg-2015-760` | 2015-12-09 | 09 · 4 | Anwendbar ab diesem Datum. |
| `m09.eltif2Reg` | Verordnung (EU) 2023/606 | `eu-reg-2023-606` | 2023-03-15 | 09 · 4 | «ELTIF 2.0»; ABl. L 80 vom 20.03.2023. |
| `m09.eltif2Start` | 10. Januar 2024 | `eu-reg-2023-606` | 2024-01-10 | 09 · 4 | In Kraft seit 9.4.2023, anwendbar ab 10.1.2024. |
| `m09.ltafYear` | 2021 | `fca-ps21-14` | 2021-10-25 | 09 · 4 | Policy Statement vom 25.10.2021. |
| `m09.ltafDealing` | höchstens monatlich und mit mindestens 90 Tagen Kündigungsfrist | `fca-ps21-14` | 2021-10-25 | 09 · 3 und 4 | Stand 2021; die FCA hat den Zugang später erweitert (PS23/7). Im Text «bei der Einführung» schreiben. |
| `m09.lqifStart` | 1. März 2024 | `admin-ch-lqif-2024` | 2024-03-01 | 09 · 4 | Bundesratsbeschluss vom 31.01.2024. |
| `m09.lqifSupervision` | weder bewilligt noch beaufsichtigt | `finma-lqif-2024` | 2024-02-23 | 09 · 4 | Satzbau: «Ein L-QIF wird von der FINMA weder bewilligt noch beaufsichtigt»; nur für qualifizierte Anleger. |
| `m09.intervalRepurchase` | 5 % bis 25 % | `sec-ib-interval-funds` | – | 09 · 4 (US-Vehikel) | Anteil der ausstehenden Anteile pro Rückkaufangebot. Bulletin undatiert. |
| `m09.intervalFrequency` | alle drei, sechs oder zwölf Monate | `sec-ib-interval-funds` | – | 09 · 4 | «in der Regel». |
| `m09.gateExampleCap` | 5 % des NAV pro Quartal | `swissinfo-pg-gate-2026` | 2026-06 | 09 · 3 «Gates» (Denkfehler) | Reales Gate einer Evergreen-Strategie (Partners Group Global Value SICAV). Nur als Liquiditätsbeispiel verwenden, ohne Wertung des Produkts. Optional. |
| `m09.gateExampleRequests` | rund 9.8 % | `swissinfo-pg-gate-2026` | 2026-06 | 09 · 3 | Geschätzte Rücknahmeanträge im Q2 2026 (Pressebericht, nicht Firmenangabe). |
| `m09.bdcExit` | nur, wenn die BDC einen Rückkauf anbietet | `sec-ib-nontraded-bdcs` | – | 09 · 4 | Nicht kotierte BDCs; Bulletin undatiert. |
| `m09.reitRedemption` | stark begrenzt und ohne Ankündigung aussetzbar | `sec-ib-nontraded-reits` | 2015-08-31 | 09 · 4 | Nicht kotierte REITs. |
| `m10.endowPe` | 16.8 % | `nacubo-ncse-2025` | 2025-06 | 10 · 1 «Allokation» | US-Hochschul-Stiftungen, dollar-gewichtet, Geschäftsjahr per 30.06.2025. |
| `m10.endowVc` | 12.2 % | `nacubo-ncse-2025` | 2025-06 | 10 · 1 | wie oben |
| `m10.endowCount` | 657 | `nacubo-ncse-2025` | 2025-06 | 10 · 1 | Anzahl Institutionen in der Studie. |
| `m10.largeEndowPeVc` | 29 % | `cambridge-endowments-fy2025` | 2025-06 | 10 · 1 | PE und VC zusammen bei den grössten Stiftungen; Grössengrenze der Gruppe nicht geprüft. |

## Treemap Modul 01 (`src/data/market.ts`)

Eine Quelle, ein Stichtag: Preqin, Future of Alternatives 2029 (`preqin-foa-2029`), AuM Ende 2023. Segmente: Private Equity 5’800, Venture Capital 1’850, Real Estate 1’610, Private Debt 1’500, Infrastruktur 1’270 (USD Mrd.). Summe rund USD 12’030 Mrd. Nicht enthalten: Hedge Funds und Natural Resources (daher die Differenz zu den USD 16’800 Mrd. «Alternatives»). Neuere Gesamtzahlen (über USD 18’000 Mrd. per September 2025, `m01.pmAum`) gibt es, aber keine öffentliche Aufteilung nach Anlageklasse aus derselben Quelle und mit demselben Datum. Im UI deshalb Stand «Ende 2023» zeigen und die neuere Gesamtzahl separat nennen.

Vorbehalt: Die Werte für VC, Real Estate und Infrastruktur stehen im Preqin-Blog zur Studie; die Pressemitteilung (`preqin-foa-2029-pr`) nennt PE und Private Debt mit denselben Werten.

## GP-Atlas: Änderungen in `research.json`

| Haus | AuM | Flaggschiff | Produkte für Privatanleger |
|---|---|---|---|
| Blackstone | USD 1’368 Mrd. per 30.09.2026 (vorher 1’346 per 30.06.) | BCP IX, USD 21.8 Mrd. Committed Capital, Investitionsperiode ab 2024 | BREIT (2017, Non-Traded REIT), BCRED (2021, Non-Traded BDC), BXPE (2024), BXINFRA (2025, in Europa als ELTIF) |
| KKR | USD 804 Mrd. per 30.09.2026 (vorher 796) | North America Fund XIV, USD 21.9 Mrd., ab 2025 | K-PEC, K-INFRA (K-Series; Lancierungsjahr offen) |
| CVC | unverändert (Q3-Update nennt nur FPAUM EUR 177 Mrd.) | CVC Capital Partners IX, EUR 26 Mrd. (~USD 29.6 Mrd.), 2023 | CVC-CRED (2024), CVC-PE (2025) |
| Partners Group | unverändert (nächste AuM-Meldung Januar 2027) | Direct Equity V, Programm über USD 15 Mrd., 2024 | Global Value SICAV (Evergreen; Jahr offen), Private Equity (Master Fund) LLC (2009, Tender-Offer-Fonds) |
| Brookfield | über USD 1’000 Mrd. per 30.09.2026; Fee-Bearing Capital USD 682 Mrd. | BIF V, USD 28 Mrd. (Strategie USD 30 Mrd.), 2023 | Brookfield Infrastructure Income Fund (BII), Brookfield Real Estate Income Trust (Jahre offen) |
| EQT | EUR 354 Mrd. / ~USD 403 Mrd. per 30.09.2026 (inkl. Coller Capital) | EQT X, EUR 22 Mrd. (~USD 25.1 Mrd.), 2024 | EQT Nexus ELTIF Private Equity (2025), EQT Nexus ELTIF Infrastructure (2026) |
| Carlyle | USD 479 Mrd. per 30.09.2026 (vorher 485) | Carlyle Partners VIII, USD 14.8 Mrd., ab 2021 | CTAC (2018, Interval-Fonds), CPEP (2025), CAPM (Tender-Offer-Fonds; Jahr offen) |
| Advent | über USD 109 Mrd. per 30.06.2026 (vorher rund 95 per Dez. 2024) | GPE XI, knapp USD 27 Mrd., Oktober 2026 | keine gefunden |
| Bain Capital | rund USD 225 Mrd. (Firmenangabe Mai 2026; vorher 185) | Bain Capital Fund XIV, USD 14 Mrd., 2025 | BCPC (2023, Non-Traded BDC) |
| Permira | unverändert (über EUR 90 Mrd. Committed Capital) | Permira VIII, EUR 16.7 Mrd. (~USD 19.0 Mrd.), 2023 | keine gefunden |
| Francisco Partners | unverändert (keine AuM-Zahl) | Francisco Partners VIII, mit Agility IV zusammen USD 21 Mrd., 2026; Einzelgrösse nicht publiziert | keine gefunden |

Hinweise zur Darstellung:

- Bei **Brookfield** ist die Flaggschiff-Serie die Infrastruktur-Serie BIF (laut 10-Q «flagship infrastructure fund series»), nicht eine Buyout-Serie.
- Bei **Partners Group** sind die USD 15 Mrd. ein Programm (Fonds, Mandate, Evergreen-Anteile), nicht ein einzelner Fonds. Der `sizeNote` sagt das.
- **Vintage** ist bei BCP IX, NA XIV und CP VIII der Beginn der Investitionsperiode, sonst das Jahr des Final Close. Ausnahme bei den fünf Zusatzhäusern: Thoma Bravo Fund XVI (2024) und ASF IX (2022) zeigen das Jahr des ersten Close laut SEC Form D, weil das Jahr des Final Close dort einen viel späteren Start vortäuschen würde (Faktencheck 02.12.2026).
- **Francisco Partners** nennt seit Juli 2026 «über USD 75 Mrd. eingeworbenes Kapital seit Gründung» (`fp-viii-2026`). Das ist keine AuM-Kennzahl; `research.json` lässt die AuM deshalb unverändert. Wer will, kann die Angabe in `aum.metricDetail` der Eingabe ergänzen (Entscheid in `DECISIONS.md`).

## GP-Atlas: fünf zusätzliche Kurzprofile (T-803, D-10)

Neu in `src/data/gp/gp-atlas.json` (gleiches Schema wie die Kurzprofile), `research.json` (AuM mit `sourceId`, Flaggschiff, Produkte, `sources` mit allen Deal-Belegen) und `src/content/sources/gp.md`. Geöffnet im Original wurden nur die Dokumente auf `www.sec.gov` (8-K, 10-K, 424B4); alle anderen Angaben sind über mehrere Suchtreffer gegengeprüft (Titel, Datum, Zahl).

| Haus | Gründung, Sitz, Börse | AuM | Flaggschiff | Produkte für Privatanleger | Ankerdeals |
|---|---|---|---|---|---|
| Apollo | 1990 (10-K), New York, NYSE: APO | USD 1’074 Mrd. per 30.09.2026 (8-K) | Apollo Investment Fund X, USD 19.9 Mrd. Committed Capital (10-K), Jahrgang 2023 | ADS (Non-Traded BDC, 2022) | ADT (424B4; vollständiger Ausstieg Mai 2026, 8-K), Yahoo, Univar, Intel Fab 34 (Rückkauf vollzogen, 10-Q) |
| Ares | 1997 (10-K), Los Angeles, NYSE: ARES | USD 691 Mrd. per 30.09.2026 (8-K) | Senior Direct Lending Fund III, USD 15.3 Mrd. Eigenkapital (2024), letzter Fonds mit Final Close | ASIF (Non-Traded BDC, Dezember 2022 laut 10-K) | Floor & Decor (424B4; verkauft bis August 2020, DEF 14A), American Capital (8-K, 10-K), Landmark, GCP International (beide Zukauf durch Ares Management selbst, Status `ACQUIRED`; 10-K, 10-Q) |
| Thoma Bravo | 2008 unter heutigem Namen, Wurzeln 1980, Chicago, partnergehalten | rund USD 170 Mrd. per 30.06.2026 (Firmenangabe 29.10.2026) | Fund XVI, USD 24.3 Mrd. (erster Close Mai 2024 laut Form D/A, Final Close Juni 2025) | keine gefunden | SolarWinds (10-K; 2025 an Turn/River Capital verkauft, 8-K), Proofpoint, Adenza, Dayforce (alle 8-K) |
| Ardian | 1996 als AXA Private Equity, seit 2013 unabhängig, Paris, nicht kotiert | rund USD 200 Mrd. verwaltet oder beraten (Firmenangabe 07.04.2026) | Secondaries-Plattform ASF IX, rund USD 30 Mrd. (erster Close Juli 2022 laut Form D, Final Close Januar 2025) | Ardian Access Solution FCPR (2023), Ardian Access SICAV-RAIF (2025) | Dedalus, Heathrow (Juli 2025 auf rund 32.6 % aufgestockt, 6-K), Energia Group (Kaufpreis nicht offengelegt) |
| Hg | 1990, seit 2000 unabhängig, London, zu 100 % im Besitz der Partner | rund USD 110 Mrd. (Firmenangabe ohne Stichtag) | Hg Saturn 4 (Grösse nicht belegt) | Hg Fusion (Ende 2023), HgCapital Trust (kotiert) | Visma, Ideagen, AuditBoard |

Positionen und Heatmap-Stufen sind eigene Einschätzungen im Massstab der elf Häuser (z. B. Fokus: Thoma Bravo 97 wie Francisco 95, Hg 93; Plattform: Apollo 98, Ares 90, Ardian 78). Die Werte sind so gewählt, dass die Matrix-Beschriftungen auf allen 30 Achsenpaaren am Desktop frei bleiben und die Tippflächen am Phone höchstens wenig verschoben werden (`tests/unit/atlas-labels.test.ts`, `atlas-lib.test.ts`).

Bewusst weggelassen, weil nicht belegt: Deal-Werte von SolarWinds, Landmark und GCP International; der Kaufpreis von Intels Rückkauf (wäre eine Renditeangabe); NextGen Healthcare als Beleg bei Thoma Bravo; Grösse und Final Close von Hg Saturn 4. Nach dem Faktencheck (02.12.2026) zusätzlich: Verkaufspreise der Ausstiege bei ADT und SolarWinds (wären Renditeangaben); der Kaufpreis der Energia Group (nicht offengelegt, Presse-Schätzungen widersprüchlich).

Faktencheck vom 02.12.2026: Ein Prüfer und ein unabhängiger Gegenprüfer fanden 23 Korrekturen, alle eingearbeitet. Status per 02.12.2026 (ADT, Intel Fab 34, Floor & Decor, SolarWinds verkauft; Landmark und GCP International als Zukauf des GP statt «im Portfolio»), Vintage von Thoma Bravo Fund XVI und ASF IX, Credit-AuM von Ares (USD 446.2 Mrd.), Heathrow-Anteil 2025, abgeschwächte Formulierungen («ausschliesslich Software», «seither Mehrheitsaktionär», USD-10-Mrd.-Schwelle, «ganze Sparten», «drei Säulen») und der Financial-Services-Beleg von Hg (Howden statt Visma und AuditBoard). Neue Belege überwiegend aus SEC-Filings (8-K, 10-Q, 6-K, Form D, DEF 14A, 424B4).

## Offene Fragen

1. **Treemap mit neuerem Stichtag.** Öffentliche Aufteilung der Private-Markets-AuM nach Anlageklasse für 2025 aus einer einzigen Quelle (Preqin Global Reports 2026 und McKinsey sind hinter Paywall).
2. **Dry Powder aller Private-Markets-Fonds** (nicht nur PE) aus einer öffentlichen Quelle mit klarem Stichtag; PitchBook-Werte nur aus Grafiken lesbar.
3. **Anteil Privatanleger** am Fundraising oder an den Alternative-AuM mit Stand 2025/26 (Bain-Wert von 2023 ist der neueste belegte).
4. **Leverage in LBOs** (Debt/EBITDA, USA und Europa) aus einer öffentlichen, zitierfähigen Quelle (LCD, Bain); gefunden nur Middle-Market-Werte (GF Data) und allgemeine M&A-Werte.
5. **Streuung Top- vs. Bottom-Quartil nach Strategie** (Modul 06): Zahlen in Grafiken von J.P. Morgan Asset Management und PitchBook/Morningstar waren nicht sauber lesbar. Bis dahin qualitativ formulieren und `kaplan-schoar-2005` für die Persistenz nutzen.
6. **Direct-Lending-Anteil** an den Private-Credit-AuM: Schätzungen von rund 30 % (PitchBook) bis über die Hälfte (andere Abgrenzungen) widersprechen sich.
7. **Typische Allokation von Pensionskassen** zu Private Markets aus einer öffentlichen Studie (Thinking Ahead Institute nennt nur «andere Anlageklassen»).
8. **Continuation Funds** als Anteil am GP-led-Volumen (Jefferies-PDF nicht direkt lesbar).
9. **Lancierungsjahre** von K-PEC, K-INFRA, BII, Brookfield REIT, CAPM und Partners Group Global Value SICAV (Hinweis: Partners Group spricht 2026 von «19 Jahren» Track Record, also etwa 2007; nicht bestätigt).
10. **Permira IX** im Fundraising (Zielgrösse nur aus Presse), **CVC Total AuM** nach dem 30.06.2026, **CVC-Fund X** und **EQT XI**: noch keine Final-Close-Meldung gefunden.
11. **Bain Capital AuM**: Die Firmenangabe (rund USD 225 Mrd.) trägt kein Stichtagsdatum; die Eingabe nannte USD 185 Mrd. (älterer Textbaustein).
12. **Bulletins der SEC** zu Interval-Fonds und Non-Traded BDCs sind undatiert; `Datum` in den Quellen ist das Abrufdatum.
13. **Bankennamen als Quelle.** Die Secondary-Zahlen stammen von Jefferies (Investmentbank) als Herausgeber. Laut Content Guide keine Banken als Akteure im Text; als Quellenangabe sollte es passen, bitte im Review bestätigen.
14. **Hg Saturn 4:** Grösse und Datum des Final Close nur aus Sekundärquellen (USD 12 bis 14.5 Mrd., Februar 2025, widersprüchlich); belegt ist nur die Zusage von HgCapital Trust über USD 1 Mrd. Hg-AuM (rund USD 110 Mrd.) ist eine Website-Angabe ohne Stichtag.
15. **Ardian-AuM** ist «verwaltet oder beraten» (inkl. Beratungsmandate) und damit nicht ganz vergleichbar mit Total AuM; im Grössenvergleich trotzdem gezeigt, mit Hinweis im Profil. ASF IX: Die USD 30 Mrd. sind eine «Plattform»-Zahl; ob Mandate eingeschlossen sind, ist offen.
16. **Thoma Bravo:** kein Produkt für Privatanleger gefunden (Stand Dezember 2026); Firmengeschichte (Wurzeln 1980, Name seit 2008) nur über Website und Profile gegengeprüft. Sitz als Chicago angegeben (daneben Büros in San Francisco und Miami).
17. **Intel Fab 34:** erledigt. Rückkauf am 01.04.2026 vereinbart und am 08.04.2026 vollzogen (Intel Form 10-Q per 26.09.2026, eingereicht 30.10.2026, Note 3: Intel hält 100 % an Ireland SCIP). Status darum EXITED; Kaufpreis weiterhin bewusst weggelassen. Noch offen: Final Close von Ares SDL IV (laut SEC-Einträgen seit Oktober 2026 im Fundraising; im Profil darum «letzter Fonds mit Final Close» bei SDL III), Vollzug des AXA-Ausstiegs bei Ardian (erwartet Ende 2026 bis Anfang 2027) und neuer Termin für den Börsengang von Visma.
18. **Querverweise der Labore:** Die Risiko-Rendite-Karte verlinkt noch nur die elf ursprünglichen Häuser (z. B. Private Credit ohne Apollo und Ares, Secondaries ohne Ardian); Anpassung ist ein Inhaltsentscheid.
