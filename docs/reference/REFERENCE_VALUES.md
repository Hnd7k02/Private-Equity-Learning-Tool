# Referenzwerte für den Rechenkern

Erzeugt mit `python3 docs/reference/pm_reference.py` (Stand 01.12.2026). Diese Werte sind die Wahrheit für die Vitest-Referenztests in `tests/unit/reference.test.ts`. Ändert sich ein Modell, zuerst das Python-Skript anpassen, dann diese Datei neu erzeugen, dann TypeScript nachziehen.

**Toleranzen:** Beträge ± 1 USD (Fonds) bzw. ± 0.01 (USD Mio., LBO) · Multiples ± 0.001 · IRR ± 0.01 Prozentpunkte · Prozentanteile ± 0.01 Prozentpunkte.

**Modell in einem Satz:** Takahashi-Alexander (Yale) in Jahresschritten, Cashflows am Jahresende; Abrufe = RC × offene Zusage mit RC = 25 %, 33.3 %, danach 50 %; Ausschüttungen = (t/L)^B × NAV × (1 + G) mit L = 12, B = 2.5, G = 15.5 %; Management Fee 2 % der Zusage in den Jahren 1–5, danach 1.5 % des NAV zu Jahresbeginn, zuerst aus Abrufen, Rest aus Ausschüttungen; European Waterfall mit 8 % Hurdle (jährlich verzinst auf ausstehendes Kapital plus unbezahlten Hurdle), 100 % Catch-up, 20 % Carry. Netto-NAV = LP-Anteil bei hypothetischer Liquidation zum NAV.

Alle Werte sind Beispielwerte, keine Marktdaten. Die Zahlen in den Design-Referenzen (`docs/design/*.dc.html`) stammen aus einem älteren, vereinfachten Modell und sind Platzhalter. Massgebend ist diese Datei.

## 1 Beispielfonds (Takahashi-Alexander, Gebühren, European Waterfall)

| J | Abruf | Gebühr | investiert | Brutto-Aussch. | an LP | Carry GP | NAV brutto | NAV netto | kum. netto | DPI | RVPI | TVPI | IRR |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 250'000 | 20'000 | 230'000 | 0 | 0 | 0 | 230'000 | 230'000 | -250'000 | 0.000 | 0.920 | 0.920 | – |
| 2 | 250'000 | 20'000 | 230'000 | 3'013 | 3'013 | 0 | 492'637 | 492'637 | -496'987 | 0.006 | 0.985 | 0.991 | -1.74 % |
| 3 | 250'000 | 20'000 | 230'000 | 17'781 | 17'781 | 0 | 781'215 | 781'215 | -729'206 | 0.028 | 1.042 | 1.069 | 6.81 % |
| 4 | 125'000 | 20'000 | 105'000 | 57'883 | 57'883 | 0 | 949'421 | 920'928 | -796'324 | 0.090 | 1.052 | 1.142 | 8.00 % |
| 5 | 62'500 | 20'000 | 42'500 | 122'889 | 122'889 | 0 | 1'016'192 | 960'141 | -735'935 | 0.215 | 1.024 | 1.239 | 8.95 % |
| 6 | 31'250 | 15'243 | 16'007 | 207'483 | 207'483 | 0 | 982'226 | 897'721 | -559'702 | 0.422 | 0.927 | 1.349 | 9.65 % |
| 7 | 15'625 | 14'733 | 892 | 294'839 | 294'839 | 0 | 840'523 | 728'516 | -280'487 | 0.715 | 0.740 | 1.455 | 10.09 % |
| 8 | 7'812 | 12'608 | 0 | 352'293 | 347'497 | 0 | 618'512 | 482'970 | 59'197 | 1.060 | 0.487 | 1.546 | 10.39 % |
| 9 | 3'906 | 9'278 | 0 | 348'003 | 342'632 | 0 | 366'378 | 213'518 | 397'923 | 1.399 | 0.214 | 1.614 | 10.63 % |
| 10 | 1'953 | 5'496 | 0 | 268'261 | 132'581 | 132'138 | 154'905 | 123'924 | 528'551 | 1.530 | 0.124 | 1.654 | 10.83 % |
| 11 | 977 | 2'324 | 0 | 143'938 | 114'268 | 28'323 | 34'977 | 27'982 | 641'843 | 1.642 | 0.028 | 1.670 | 10.87 % |
| 12 | 488 | 525 | 0 | 40'399 | 32'387 | 7'975 | 0 | 0 | 673'742 | 1.674 | 0.000 | 1.674 | 10.87 % |

Tiefpunkt J-Kurve: Jahr 4, -796'324 · Break-even: Jahr 8
Brutto-MOIC 2.173x · Brutto-IRR 15.50 % · Netto-TVPI 1.674x · Netto-IRR 10.87 %
Gebühren total 160'206 · Carry total 168'435
KS-PME gegen Beispiel-Index 7 % p.a.: 1.192

## 2 Waterfall-Rechner (ein Deal, pro USD 1'000'000)

- Basis 2.00x, 5 J., 8 %, 20 %, Catch-up 100 %: Kapital 1'000'000 · Hurdle 469'328 · Catch-up GP 117'332 / LP 0 · Split LP 330'672 / GP 82'668 · LP total 1'800'000 (1.800x, IRR 12.47 %) · GP total 200'000 (20.00 % vom Gewinn) · Hurdle erreicht: True
- Catch-up 50 %: Kapital 1'000'000 · Hurdle 469'328 · Catch-up GP 156'443 / LP 156'443 · Split LP 174'229 / GP 43'557 · LP total 1'800'000 (1.800x, IRR 12.47 %) · GP total 200'000 (20.00 % vom Gewinn) · Hurdle erreicht: True
- ohne Catch-up: Kapital 1'000'000 · Hurdle 469'328 · Catch-up GP 0 / LP 0 · Split LP 424'538 / GP 106'134 · LP total 1'893'866 (1.894x, IRR 13.62 %) · GP total 106'134 (10.61 % vom Gewinn) · Hurdle erreicht: True
- Brutto 1.30x (Hurdle verfehlt): Kapital 1'000'000 · Hurdle 300'000 · Catch-up GP 0 / LP 0 · Split LP 0 / GP 0 · LP total 1'300'000 (1.300x, IRR 5.39 %) · GP total 0 (0.00 % vom Gewinn) · Hurdle erreicht: False
- Brutto 3.00x: Kapital 1'000'000 · Hurdle 469'328 · Catch-up GP 117'332 / LP 0 · Split LP 1'130'672 / GP 282'668 · LP total 2'600'000 (2.600x, IRR 21.06 %) · GP total 400'000 (20.00 % vom Gewinn) · Hurdle erreicht: True
- American vs. European (2 Deals): Carry American nach Jahr 2 100'000 · Fondsgewinn 300'000 · erlaubt 60'000 · Clawback 40'000 · Carry European 60'000 (fällig in Jahr 5) · LP-Gewinn European 240'000

## 3 LBO (USD Mio.)

- Basisfall: EV rein 200.0 · Schulden 100.0 · Equity rein 100.0 · EBITDA Exit 29.387 · EV Exit 293.87 · Schulden Exit 60.0 · Equity raus 233.87 · Bridge +93.87 / +0.00 / +40.00 · MOIC 2.339x · IRR 18.52 %
- Multiple -2x: EV rein 200.0 · Schulden 100.0 · Equity rein 100.0 · EBITDA Exit 29.387 · EV Exit 235.09 · Schulden Exit 60.0 · Equity raus 175.09 · Bridge +93.87 / -58.77 / +40.00 · MOIC 1.751x · IRR 11.85 %
- Nullwachstum: EV rein 200.0 · Schulden 100.0 · Equity rein 100.0 · EBITDA Exit 20.000 · EV Exit 200.00 · Schulden Exit 60.0 · Equity raus 140.00 · Bridge +0.00 / +0.00 / +40.00 · MOIC 1.400x · IRR 6.96 %
- Mehr Hebel 6.5x: EV rein 200.0 · Schulden 130.0 · Equity rein 70.0 · EBITDA Exit 29.387 · EV Exit 293.87 · Schulden Exit 78.0 · Equity raus 215.87 · Bridge +93.87 / +0.00 / +52.00 · MOIC 3.084x · IRR 25.26 %

## 4 Kennzahlen

- 2.0x in 3 Jahren: IRR 25.99 % · in 7 Jahren: 10.41 %
- Subscription Line: ohne 14.87 % (2.000x) · mit 1 Jahr Brücke zu 5 %: 17.48 % (1.905x)

## 5 Credit, Secondaries, Evergreen, Pacing

- EV -20 %: Verlust Equity 50.0 % · Mezzanine 0.0 % · Senior 0.0 %
- EV -50 %: Verlust Equity 100.0 % · Mezzanine 50.0 % · Senior 0.0 %
- EV -70 %: Verlust Equity 100.0 % · Mezzanine 100.0 % · Senior 25.0 %
- Kupon Basiszins 3.75 % + Spread 5.25 % = 9.00 % · Erwarteter Verlust PD 2 % x LGD 40 % = 0.80 %
- Secondary zu 85 % des NAV, NAV +8 % p.a., 3 Jahre: MOIC 1.482x · IRR 14.01 % (zum NAV gekauft: 8.00 %)
- Gate 5 %, Anträge 12 %: ausbezahlt 5.0 % des NAV · Quote 41.67 % · Warteschlange 7.0 %
- Pacing, 6 x USD 400'000 Zusage, NAV-Aufbau Jahr 1..12: 100'000, 314'190, 653'849, 1'070'988, 1'523'792, 1'966'828, 2'251'796, 2'324'015, 2'155'575, 1'811'608, 1'375'718, 932'877
