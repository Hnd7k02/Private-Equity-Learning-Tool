/**
 * Quiz of module 05 (Waterfall). Numbers come from the calculation core and are formatted with
 * src/lib/format.ts; never typed in by hand.
 */
import { EXAMPLE_FUND, americanVsEuropean, exampleFund, singleDealWaterfall } from '@/lib/pm';
import { fmtMoney, fmtMultiple, fmtPct } from '@/lib/format';
import type { ModuleQuiz } from './types';

const f = EXAMPLE_FUND;
const P = f.commitment;
/** Base case of the Waterfall-Rechner: 2.0× after 5 years; scenario «Hurdle verfehlt»: 1.3×. */
const YEARS = 5;
const MOIC = 2;
const MISS_MOIC = 1.3;
const deal = (moic: number, catchUp = f.catchUp) =>
  singleDealWaterfall(P, moic, YEARS, f.hurdle, f.carry, catchUp);

const base = deal(MOIC);
const noCu = deal(MOIC, 0);
const miss = deal(MISS_MOIC);
const ave = americanVsEuropean();
const { summary: s } = exampleFund();

const money = (x: number) => fmtMoney(x);
const hurdle = fmtPct(f.hurdle, 0);
const carry = fmtPct(f.carry, 0);
const catchUp = fmtPct(f.catchUp, 0);
const lpShare = fmtPct(1 - f.carry, 0);

export const quiz: ModuleQuiz = {
  slug: '05-waterfall',
  quiz: [
    {
      id: 'm05-q1',
      kind: 'number',
      prompt: {
        de: `Ein Deal macht aus ${money(P)} nach ${YEARS} Jahren ${money(P * MOIC)} (${fmtMultiple(MOIC)}). Hurdle ${hurdle}, Carry ${carry}, Catch-up ${catchUp}. Wie viel Carry erhält der GP?`,
      },
      options: [
        {
          label: { de: money(base.gpCatchUp) },
          mono: true,
          explain: {
            de: `Das ist nur der Catch-up in Stufe 3. Im Split von Stufe 4 kommen noch ${money(base.gpSplit)} dazu.`,
          },
        },
        {
          label: { de: money(base.gp) },
          mono: true,
          explain: {
            de: `Richtig. Catch-up ${money(base.gpCatchUp)} plus Split ${money(base.gpSplit)} ergibt ${money(base.gp)}, genau ${fmtPct(base.gpShare, 0)} des Gewinns von ${money(P * (MOIC - 1))}.`,
          },
        },
        {
          label: { de: money(noCu.gp) },
          mono: true,
          explain: {
            de: `So viel wäre es ohne Catch-up: ${carry} nur auf den Gewinn über der Hurdle. Mit vollem Catch-up holt der GP seinen Anteil am ganzen Gewinn auf.`,
          },
        },
        {
          label: { de: money(base.gpSplit) },
          mono: true,
          explain: {
            de: `Das ist nur der GP-Anteil im Split. Davor hat er im Catch-up schon ${money(base.gpCatchUp)} erhalten.`,
          },
        },
      ],
      correct: 1,
      numeric: { value: base.gp, tolerance: 1 },
    },
    {
      id: 'm05-q2',
      kind: 'choice',
      prompt: { de: 'Wozu dient der Catch-up im Waterfall?' },
      options: [
        {
          label: { de: 'Er gibt der LP nach der Hurdle eine zweite Mindestrendite.' },
          explain: {
            de: 'Nein. Bei vollem Catch-up geht in Stufe 3 jeder Dollar an den GP, nicht an die LP.',
          },
        },
        {
          label: { de: 'Er garantiert dem GP Carry, auch wenn die Hurdle verfehlt wird.' },
          explain: {
            de: 'Nein. Wird die Hurdle verfehlt, fliesst gar kein Geld in Stufe 3. Der GP bekommt dann keinen Carry.',
          },
        },
        {
          label: {
            de: 'Der GP holt nach der Hurdle auf, bis er seinen Carry-Anteil am ganzen Gewinn hat.',
          },
          explain: {
            de: `Richtig. Die LP bekommt zuerst Kapital und Hurdle. Danach erhält der GP im Catch-up so viel, bis er ${carry} aller bisher verteilten Gewinne hält. Erst dann wird geteilt.`,
          },
        },
        {
          label: { de: 'Er zahlt der LP die Management Fees zurück.' },
          explain: {
            de: 'Nein. Die Fees stecken im eingezahlten Kapital und kommen in Stufe 1 zurück. Der Catch-up betrifft den Carry.',
          },
        },
      ],
      correct: 2,
    },
    {
      id: 'm05-q3',
      kind: 'whatif',
      prompt: {
        de: `American Waterfall: Nach dem ersten Exit erhält der GP ${money(ave.americanGpYear2)} Carry. Der zweite Deal verliert Geld; über den ganzen Fonds stehen dem GP nur ${money(ave.allowed)} zu. Was passiert?`,
      },
      options: [
        {
          label: { de: `Der GP muss ${money(ave.clawback)} zurückzahlen (Clawback).` },
          explain: {
            de: `Richtig. ${money(ave.americanGpYear2)} erhalten minus ${money(ave.allowed)} Anspruch ergibt ${money(ave.clawback)} Clawback. Am Ende hat der GP gleich viel wie im European Waterfall.`,
          },
        },
        {
          label: { de: 'Nichts. Carry, der bezahlt ist, bleibt beim GP.' },
          explain: {
            de: 'Nein. Genau dafür steht im Vertrag die Clawback-Klausel: Zu viel bezahlter Carry geht an die LP zurück.',
          },
        },
        {
          label: {
            de: `Der GP muss den ganzen Carry von ${money(ave.americanGpYear2)} zurückzahlen.`,
          },
          explain: {
            de: `Nein. Über den ganzen Fonds gibt es Gewinn. Darauf stehen dem GP ${money(ave.allowed)} zu; nur der Überschuss geht zurück.`,
          },
        },
        {
          label: { de: 'Die LP trägt den zu viel bezahlten Carry allein.' },
          explain: {
            de: 'Nein. Der Clawback holt den zu viel bezahlten Carry an die LP zurück. Ein Risiko bleibt nur, wenn der GP nicht zahlen kann.',
          },
        },
      ],
      correct: 0,
    },
    {
      id: 'm05-q4',
      kind: 'choice',
      prompt: {
        de: `Das Portfolio des Beispielfonds erzielt brutto ${fmtMultiple(s.grossMoic)}, bei dir als LP kommen netto ${fmtMultiple(s.netTvpi)} an. Was erklärt die Lücke?`,
      },
      options: [
        {
          label: { de: 'Nur der Carried Interest' },
          explain: {
            de: `Nicht ganz. Der Carry kostet ${money(s.carry)}, dazu kommen ${money(s.fees)} Management Fees, die jedes Jahr anfallen, unabhängig vom Erfolg.`,
          },
        },
        {
          label: { de: 'Nur die Hurdle' },
          explain: {
            de: 'Nein. Die Hurdle kostet die LP nichts. Sie legt nur fest, dass die LP zuerst bedient wird.',
          },
        },
        {
          label: { de: 'Steuern auf Ebene des Fonds' },
          explain: {
            de: 'Nein. Im Beispielfonds entsteht die Lücke allein durch Fee und Carry.',
          },
        },
        {
          label: { de: 'Management Fees und Carried Interest' },
          explain: {
            de: `Richtig. Die Fees kosten ${money(s.fees)}, der Carry ${money(s.carry)}. Zusammen machen sie aus ${fmtMultiple(s.grossMoic)} brutto ${fmtMultiple(s.netTvpi)} netto.`,
          },
        },
      ],
      correct: 3,
    },
  ],
  checks: {
    '1': {
      id: 'm05-c1',
      kind: 'choice',
      prompt: { de: 'Welche Einnahme des GP hängt vom Erfolg des Fonds ab?' },
      options: [
        {
          label: { de: 'Die Management Fee' },
          explain: {
            de: 'Nein. Die Fee ist das Fixum: Der GP bekommt sie jedes Jahr, auch wenn der Fonds Geld verliert.',
          },
        },
        {
          label: { de: 'Der Carried Interest' },
          explain: {
            de: 'Richtig. Den Carry gibt es nur, wenn die LP Kapital und Hurdle zurückhat. Er bindet den GP an deinen Erfolg.',
          },
        },
        {
          label: { de: 'Beide gleich stark' },
          explain: {
            de: 'Nein. Die Fee fliesst unabhängig vom Erfolg. Nur der Carry hängt am Gewinn.',
          },
        },
      ],
      correct: 1,
    },
    '2': {
      id: 'm05-c2',
      kind: 'choice',
      prompt: { de: 'In welcher Reihenfolge fliesst das Geld durch den Waterfall?' },
      options: [
        {
          label: { de: 'Kapital, Hurdle, Catch-up, Split' },
          explain: {
            de: `Richtig. Erst Kapital und Hurdle an die LP, dann holt der GP im Catch-up auf, dann wird ${lpShare} zu ${carry} geteilt.`,
          },
        },
        {
          label: { de: 'Split, Kapital, Hurdle, Catch-up' },
          explain: {
            de: 'Nein. Geteilt wird ganz am Schluss. Zuerst bekommt die LP ihr Kapital zurück.',
          },
        },
        {
          label: { de: 'Hurdle, Kapital, Split, Catch-up' },
          explain: {
            de: 'Nein. Die Hurdle ist eine Verzinsung des Kapitals; zuerst kommt das Kapital selbst zurück. Und der Catch-up liegt vor dem Split.',
          },
        },
      ],
      correct: 0,
    },
    '3': {
      id: 'm05-c3',
      kind: 'whatif',
      prompt: {
        de: `Der Fonds erzielt brutto ${fmtMultiple(MISS_MOIC)} in ${YEARS} Jahren. Bekommt der GP Carry?`,
      },
      options: [
        {
          label: { de: `Ja, ${carry} vom Gewinn wie immer.` },
          explain: {
            de: `Nein. Carry gibt es erst nach Kapital und Hurdle. Stell den Brutto-Multiple im Rechner auf ${fmtMultiple(MISS_MOIC)} und schau, wo das Geld aufhört zu fliessen.`,
          },
        },
        {
          label: { de: 'Nein, die Hurdle ist nicht erreicht.' },
          explain: {
            de: `Richtig. ${fmtMultiple(MISS_MOIC)} bringt ${money(P * (MISS_MOIC - 1))} Gewinn, die Hurdle verlangt nach ${YEARS} Jahren ${money(miss.prefFull)}. Der GP geht leer aus, die LP erzielt ${fmtPct(miss.lpIrr)}.`,
          },
        },
        {
          label: { de: 'Ja, aber nur den Catch-up.' },
          explain: {
            de: 'Nein. Der Catch-up kommt erst nach der Hurdle. Ist die Hurdle nicht gedeckt, bleibt Stufe 3 leer.',
          },
        },
      ],
      correct: 1,
    },
    '4': {
      id: 'm05-c4',
      kind: 'choice',
      prompt: { de: 'Wann bekommt der GP im European Waterfall Carry?' },
      options: [
        {
          label: { de: 'Nach jedem erfolgreichen Exit' },
          explain: {
            de: 'Nein. Das ist der American Waterfall: Deal für Deal, mit dem Risiko eines Clawbacks.',
          },
        },
        {
          label: { de: 'Jedes Jahr als fester Prozentsatz der Zusage' },
          explain: {
            de: 'Nein. Das beschreibt die Management Fee. Carry ist ein Anteil am Gewinn.',
          },
        },
        {
          label: { de: 'Erst wenn der ganze Fonds Kapital und Hurdle zurückbezahlt hat' },
          explain: {
            de: `Richtig. Im Zwei-Deal-Beispiel fliesst der Carry von ${money(ave.europeanGp)} erst nach dem letzten Exit. Einen Clawback braucht es dann nicht.`,
          },
        },
      ],
      correct: 2,
    },
  },
};
