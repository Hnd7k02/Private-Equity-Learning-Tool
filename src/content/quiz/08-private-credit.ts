/**
 * Quiz of module 08 (Private Credit): four graded questions and one check per section.
 * Number questions take their values from the number registry (src/lib/nums/m08.ts), which
 * computes them with the calculation core (coupon, expectedLoss, netYield, capitalStackLoss).
 */
import { NUMS, formatNum } from '@/lib/nums';
import { fmtPct } from '@/lib/format';
import type { ModuleQuiz } from './types';

const v = (key: string) => NUMS[key]!.value;
const fmt = (key: string) => formatNum(NUMS[key]!);

/* Net yield and three misconceptions. */
const coupon = v('m08.coupon');
const feePa = v('m08.feePa');
const el = v('m08.el');
const net = v('m08.net');
/* Forgot the expected loss. */
const noLoss = coupon + feePa;
/* Took the whole upfront fee in one year. */
const feeOnce = coupon + v('m08.fee') - el;
/* Took the PD as the loss (as if the LGD were one). */
const pdAsLoss = coupon + feePa - v('m08.pd');

/* Expected loss and two misconceptions. */
const pd = v('m08.pd');
const lgd = v('m08.lgd');

/* Senior loss at the total scenario; misconception «pro rata»: every tranche loses the drop. */
const seniorTotal = v('m08.lossTotalSn');
const dropTotal = v('m08.dropTotal');

export const quiz: ModuleQuiz = {
  slug: '08-private-credit',
  quiz: [
    {
      id: 'm08-q1',
      kind: 'number',
      numeric: { value: net, tolerance: 0.0005 },
      prompt: {
        de: `Ein Kredit hat einen Kupon von ${fmt('m08.coupon')}, eine Upfront Fee von ${fmt('m08.fee')} verteilt auf ${fmt('m08.feeYears')}, eine PD von ${fmt('m08.pd')} und eine LGD von ${fmt('m08.lgd')}. Wie hoch ist die Netto-Rendite pro Jahr ungefähr?`,
      },
      options: [
        {
          label: { de: fmtPct(noLoss, 2) },
          explain: {
            de: `Nein. Das ist die Rendite vor Verlusten. Der erwartete Verlust von ${fmt('m08.el')} fehlt noch.`,
          },
          mono: true,
        },
        {
          label: { de: fmtPct(net, 2) },
          explain: {
            de: `Richtig. ${fmt('m08.coupon')} + ${fmt('m08.feePa')} Fee pro Jahr − ${fmt('m08.el')} erwarteter Verlust.`,
          },
          mono: true,
        },
        {
          label: { de: fmtPct(feeOnce, 2) },
          explain: {
            de: `Nein. Die Fee gibt es nur einmal. Pro Jahr zählt sie nur zu einem Teil: ${fmt('m08.fee')} verteilt auf ${fmt('m08.feeYears')}.`,
          },
          mono: true,
        },
        {
          label: { de: fmtPct(pdAsLoss, 2) },
          explain: {
            de: `Nein. Du hast die ganze PD als Verlust gezählt. Bei einem Ausfall geht nur die LGD verloren, hier ${fmt('m08.lgd')}.`,
          },
          mono: true,
        },
      ],
      correct: 1,
    },
    {
      id: 'm08-q2',
      kind: 'whatif',
      prompt: {
        de: `Der Stack besteht aus ${fmt('m08.senior')} Senior, ${fmt('m08.mezz')} Mezzanine und ${fmt('m08.equity')} Equity. Was passiert mit Senior, wenn der Unternehmenswert um ${fmt('m08.dropTotal')} fällt?`,
      },
      options: [
        {
          label: { de: 'Senior verliert nichts: Senior ist sicher.' },
          explain: {
            de: `Nein. Das ist der Denkfehler «Senior heisst sicher». Der Puffer darunter beträgt nur ${fmt('m08.cushion')}, der Rückgang ist grösser.`,
          },
        },
        {
          label: { de: `Senior verliert ${fmtPct(seniorTotal, 0)} seines Werts.` },
          explain: {
            de: `Richtig. Equity und Mezzanine sind ganz weg. Der Rest des Rückgangs trifft Senior: ${fmt('m08.lossTotalSn')} der Tranche.`,
          },
        },
        {
          label: { de: `Senior verliert wie alle Tranchen ${fmtPct(dropTotal, 0)}.` },
          explain: {
            de: 'Nein. Der Verlust wird nicht anteilig verteilt. Er frisst sich in der Rangfolge durch den Stack: zuerst Equity, dann Mezzanine, zuletzt Senior.',
          },
        },
        {
          label: { de: 'Senior verliert alles, weil es der grösste Kredit ist.' },
          explain: {
            de: 'Nein. Die Grösse entscheidet nicht über den Verlust, die Rangfolge schon. Senior wird zuerst bezahlt.',
          },
        },
      ],
      correct: 1,
    },
    {
      id: 'm08-q3',
      prompt: {
        de: 'Was unterscheidet einen Maintenance Covenant von einem Incurrence Covenant?',
      },
      options: [
        {
          label: { de: 'Maintenance gilt nur für Senior, Incurrence nur für Mezzanine.' },
          explain: {
            de: 'Nein. Beide Arten gibt es in vielen Kreditverträgen. Der Unterschied liegt darin, wann sie geprüft werden.',
          },
        },
        {
          label: { de: 'Cov-lite heisst: Maintenance Covenants ja, Incurrence Covenants nein.' },
          explain: {
            de: 'Nein. Umgekehrt: Cov-lite verzichtet auf Maintenance Covenants und behält nur die Incurrence Covenants.',
          },
        },
        {
          label: {
            de: 'Maintenance wird regelmässig geprüft, Incurrence nur, wenn die Firma etwas Bestimmtes tun will.',
          },
          explain: {
            de: 'Richtig. Maintenance ist ein Frühwarnsystem, meist jedes Quartal. Incurrence greift erst bei neuen Schulden, Dividenden oder Zukäufen.',
          },
        },
        {
          label: { de: 'Incurrence ist strenger, weil er jedes Quartal geprüft wird.' },
          explain: {
            de: 'Nein. Quartalsweise geprüft wird der Maintenance Covenant. Er ist deshalb das strengere Werkzeug.',
          },
        },
      ],
      correct: 2,
    },
    {
      id: 'm08-q4',
      prompt: { de: 'Warum ist Direct Lending in den letzten Jahren so stark gewachsen?' },
      options: [
        {
          label: {
            de: 'Weil die Kredite an der Börse gehandelt werden und jederzeit liquide sind.',
          },
          explain: {
            de: 'Nein. Direct-Lending-Kredite werden nicht gehandelt. Der Fonds hält sie meist bis zur Rückzahlung.',
          },
        },
        {
          label: { de: 'Weil die Kredite erstrangig besichert und damit risikolos sind.' },
          explain: {
            de: 'Nein. Erstrangig heisst zuletzt an der Reihe, nicht risikolos. Fällt der Wert stark genug, verliert auch Senior.',
          },
        },
        {
          label: { de: 'Weil der Staat die Kredite an mittelgrosse Firmen garantiert.' },
          explain: {
            de: 'Nein. Der Kreditfonds trägt das Ausfallrisiko selbst. Genau dafür verlangt er den Spread.',
          },
        },
        {
          label: {
            de: 'Weil Banken sich zurückzogen, Investoren laufende Erträge suchten und Buyout-Fonds schnelle Finanzierung wollten.',
          },
          explain: {
            de: 'Richtig. Kreditfonds füllen die Lücke bei mittelgrossen Firmen, oft für Firmen, die einem Private-Equity-Fonds gehören.',
          },
        },
      ],
      correct: 3,
    },
  ],
  checks: {
    '1': {
      id: 'm08-c1',
      prompt: { de: 'Was unterscheidet Direct Lending von einem syndizierten Bankkredit?' },
      options: [
        {
          label: { de: 'Direct-Lending-Kredite sind fix verzinst.' },
          explain: {
            de: 'Nein. Direct Lending ist fast immer variabel verzinst: Basiszins plus Spread.',
          },
        },
        {
          label: {
            de: 'Ein Fonds verhandelt direkt mit der Firma und hält den Kredit meist bis zur Rückzahlung.',
          },
          explain: {
            de: 'Richtig. Kein Syndikat, kein Handel: ein Kreditgeber oder ein kleiner Club, schnelle Zusage, Kredit bis zum Ende gehalten.',
          },
        },
        {
          label: { de: 'Direct-Lending-Kredite werden täglich an der Börse gehandelt.' },
          explain: {
            de: 'Nein. Gehandelt werden syndizierte Kredite, und zwar ausserbörslich. Direct Lending bleibt beim Fonds.',
          },
        },
      ],
      correct: 1,
    },
    '2': {
      id: 'm08-c2',
      kind: 'whatif',
      prompt: {
        de: `Im Labor fällt der Unternehmenswert um ${fmt('m08.dropLight')}. Wer verliert?`,
      },
      options: [
        {
          label: { de: `Alle Tranchen verlieren je ${fmt('m08.dropLight')}.` },
          explain: {
            de: 'Nein. Der Verlust wird nicht anteilig verteilt, sondern in der Rangfolge: zuerst das Equity.',
          },
        },
        {
          label: { de: 'Senior zuerst, weil es der grösste Kredit ist.' },
          explain: {
            de: 'Nein. Senior wird zuerst bezahlt und verliert deshalb zuletzt.',
          },
        },
        {
          label: { de: `Nur das Equity, und zwar ${fmt('m08.lossLightEq')} seines Werts.` },
          explain: {
            de: `Richtig. Der Rückgang ist kleiner als das Equity von ${fmt('m08.equity')}. Mezzanine und Senior bleiben gedeckt.`,
          },
        },
      ],
      correct: 2,
    },
    '3': {
      id: 'm08-c3',
      kind: 'number',
      numeric: { value: el, tolerance: 0.0005 },
      prompt: {
        de: `Die Ausfallwahrscheinlichkeit (PD) beträgt ${fmt('m08.pd')} pro Jahr, der Verlust bei Ausfall (LGD) ${fmt('m08.lgd')}. Wie hoch ist der erwartete Verlust pro Jahr?`,
      },
      options: [
        {
          label: { de: fmtPct(pd, 2) },
          explain: {
            de: 'Nein. Das ist nur die PD. Bei einem Ausfall holt der Kreditgeber über die Sicherheiten einen Teil zurück.',
          },
          mono: true,
        },
        {
          label: { de: fmtPct(pd * (1 - lgd), 2) },
          explain: {
            de: `Nein. Du hast mit den ${fmt('m08.recovery')} gerechnet, die der Kreditgeber über die Sicherheiten zurückholt. Verloren ist der andere Teil, die LGD.`,
          },
          mono: true,
        },
        {
          label: { de: fmtPct(el, 2) },
          explain: {
            de: `Richtig. PD × LGD: ${fmt('m08.pd')} × ${fmt('m08.lgd')}. Von ${fmt('m08.loans')} Krediten gehen im Schnitt ${fmt('m08.lostLoans')} verloren.`,
          },
          mono: true,
        },
      ],
      correct: 2,
    },
    '4': {
      id: 'm08-c4',
      prompt: { de: 'Was passiert bei einem PIK-Zins (Payment in Kind)?' },
      options: [
        {
          label: { de: 'Der Kreditgeber erhält Aktien der Firma statt Zins.' },
          explain: {
            de: 'Nein. Das wären Optionen oder ein Tausch in Eigenkapital. Bei PIK bleibt es ein Kredit.',
          },
        },
        {
          label: {
            de: 'Der Zins wird nicht bar bezahlt, sondern zur Schuld geschlagen. Die Schuld wächst.',
          },
          explain: {
            de: `Richtig. Das schont die Liquidität, aber die Schuld wächst mit Zinseszins. Im Beispiel steigt sie von ${fmt('ex.debt0')} auf ${fmt('m08.pikEnd')} an.`,
          },
        },
        {
          label: { de: 'Der Zins fällt weg, bis es der Firma wieder besser geht.' },
          explain: {
            de: 'Nein. Der Zins fällt nicht weg. Er wird nur später bezahlt, mitsamt Zins auf dem Zins.',
          },
        },
      ],
      correct: 1,
    },
  },
};
