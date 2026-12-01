/**
 * Quiz of module 06 (Kennzahlen). Numbers come from the calculation core and are formatted with
 * src/lib/format.ts; never typed in by hand.
 */
import {
  EXAMPLE_INDEX_RATE,
  exampleFund,
  fundKsPme,
  subscriptionLine,
  timingExamples,
  timingIrr,
} from '@/lib/pm';
import { fmtMultiple, fmtNumber, fmtPct, fmtYear } from '@/lib/format';
import type { ModuleQuiz } from './types';

/** Timing example of the reference: 2.0× in 3 vs. 7 years. */
const MULTIPLE = 2;
const SHORT = 3;
const LONG = 7;
const tx = timingExamples();
/** Distractor «simple average»: profit divided by years, no compounding. */
const simpleLong = (MULTIPLE - 1) / LONG;
const tenYears = timingIrr(MULTIPLE, 10);

const { rows } = exampleFund();
const y4 = rows[3]!;
const pme = fundKsPme(rows, EXAMPLE_INDEX_RATE);
const sl = subscriptionLine({ delayYears: 1, cost: 0.05, multiple: MULTIPLE, years: 5 });

const x = (v: number) => fmtMultiple(v);
const pct2 = (v: number) => fmtPct(v, 2);
const num2 = (v: number) => fmtNumber(v, 'de', { digits: 2 });

export const quiz: ModuleQuiz = {
  slug: '06-kennzahlen',
  quiz: [
    {
      id: 'm06-q1',
      kind: 'number',
      prompt: {
        de: `Ein Deal verdoppelt das Geld (${fmtMultiple(MULTIPLE, 1)}) in ${LONG} Jahren. Wie hoch ist die IRR pro Jahr?`,
      },
      options: [
        {
          label: { de: pct2(simpleLong) },
          mono: true,
          explain: {
            de: `Das ist der Gewinn geteilt durch die Jahre, ohne Zinseszins. Die IRR rechnet mit Zinseszins und liegt darum tiefer: ${pct2(tx.irr2x7y)}.`,
          },
        },
        {
          label: { de: pct2(tx.irr2x3y) },
          mono: true,
          explain: {
            de: `So hoch wäre die IRR, wenn die Verdoppelung in ${SHORT} Jahren gelänge. Über ${LONG} Jahre sind es nur ${pct2(tx.irr2x7y)}.`,
          },
        },
        {
          label: { de: pct2(tx.irr2x7y) },
          mono: true,
          explain: {
            de: `Richtig. ${fmtMultiple(MULTIPLE, 1)} hoch 1/${LONG} minus 1 ergibt ${pct2(tx.irr2x7y)}. Derselbe Multiple in ${SHORT} Jahren hätte ${pct2(tx.irr2x3y)} ergeben.`,
          },
        },
        {
          label: { de: pct2(tenYears) },
          mono: true,
          explain: {
            de: `Das wäre die IRR bei einer Verdoppelung in zehn Jahren. Je länger die Haltedauer, desto tiefer die IRR.`,
          },
        },
      ],
      correct: 2,
      numeric: { value: tx.irr2x7y, tolerance: 0.0001 },
    },
    {
      id: 'm06-q2',
      kind: 'choice',
      prompt: {
        de: `Der Beispielfonds meldet in ${fmtYear(y4.t)} eine TVPI von ${x(y4.tvpi)} und eine DPI von ${x(y4.dpi)}. Was heisst das?`,
      },
      options: [
        {
          label: { de: 'Der Fonds hat schon mehr ausgeschüttet, als du eingezahlt hast.' },
          explain: {
            de: `Nein. Das würde eine DPI über ${x(1)} bedeuten. Mit ${x(y4.dpi)} ist erst ein kleiner Teil zurückgeflossen.`,
          },
        },
        {
          label: { de: 'Der Wert liegt fast ganz in Bewertungen, Geld ist kaum zurück.' },
          explain: {
            de: `Richtig. Die RVPI beträgt ${x(y4.rvpi)}: Fast die ganze TVPI ist der geschätzte Wert der Firmen, die der Fonds noch hält.`,
          },
        },
        {
          label: { de: 'Der Fonds hat Geld verloren.' },
          explain: {
            de: `Nein. Eine TVPI von ${x(y4.tvpi)} liegt über ${x(1)}: Auf dem Papier ist der Fonds im Plus. Nur ist der Gewinn noch nicht realisiert.`,
          },
        },
      ],
      correct: 1,
    },
    {
      id: 'm06-q3',
      kind: 'choice',
      prompt: {
        de: `Die KS-PME des Beispielfonds gegen einen Index mit ${fmtPct(EXAMPLE_INDEX_RATE, 0)} pro Jahr beträgt ${num2(pme)}. Was bedeutet das?`,
      },
      options: [
        {
          label: { de: `Der Fonds rentiert ${fmtPct(pme - 1, 0)} pro Jahr mehr als der Index.` },
          explain: {
            de: 'Nein. Die KS-PME ist kein Jahreswert. Die Überrendite pro Jahr misst Direct Alpha.',
          },
        },
        {
          label: {
            de: `Über die Laufzeit hat der Fonds ${fmtPct(pme - 1, 0)} mehr Wert geschaffen als dieselben Cashflows im Index.`,
          },
          explain: {
            de: 'Richtig. Die PME legt jeden Capital Call gedanklich im Index an. Über eins heisst: Der Fonds hat den Index geschlagen, über die ganze Laufzeit gerechnet.',
          },
        },
        {
          label: { de: 'Der Index wäre besser gewesen.' },
          explain: {
            de: 'Nein. Das wäre bei einer KS-PME unter eins der Fall.',
          },
        },
        {
          label: { de: `Die Netto-IRR des Fonds beträgt ${fmtPct(pme - 1, 0)}.` },
          explain: {
            de: 'Nein. Die PME vergleicht mit einem Index; sie ist keine IRR. Die Netto-IRR des Beispielfonds ist eine eigene Kennzahl.',
          },
        },
      ],
      correct: 1,
    },
    {
      id: 'm06-q4',
      kind: 'whatif',
      prompt: {
        de: 'Ein Fonds finanziert Käufe zuerst mit einer Subscription Line und ruft dein Kapital ein Jahr später ab. Was passiert mit IRR und Multiple?',
      },
      options: [
        {
          label: { de: 'Beide steigen.' },
          explain: {
            de: 'Nein. Die Zinsen der Linie gehen vom Gewinn ab. Darum sinkt der Multiple.',
          },
        },
        {
          label: { de: 'Beide sinken.' },
          explain: {
            de: 'Nein. Weil dein Geld kürzer gebunden ist, steigt die IRR.',
          },
        },
        {
          label: { de: 'Nichts, die Linie ist nur Technik.' },
          explain: {
            de: `Nein. Im Beispiel steigt die IRR von ${pct2(sl.irrWithout)} auf ${pct2(sl.irrWith)}, der Multiple sinkt von ${fmtMultiple(sl.moicWithout, 3)} auf ${fmtMultiple(sl.moicWith, 3)}.`,
          },
        },
        {
          label: { de: 'Die IRR steigt, der Multiple sinkt.' },
          explain: {
            de: `Richtig. Im Beispiel steigt die IRR von ${pct2(sl.irrWithout)} auf ${pct2(sl.irrWith)}, der Multiple sinkt von ${fmtMultiple(sl.moicWithout, 3)} auf ${fmtMultiple(sl.moicWith, 3)}. Die Kennzahl sieht besser aus, du bekommst weniger Geld.`,
          },
        },
      ],
      correct: 3,
    },
  ],
  checks: {
    '1': {
      id: 'm06-c1',
      kind: 'choice',
      prompt: {
        de: `Zwei Deals erzielen beide ${fmtMultiple(MULTIPLE, 1)}, einer in ${SHORT}, einer in ${LONG} Jahren. Was stimmt?`,
      },
      options: [
        {
          label: { de: 'Beide sind gleich gut, der Multiple ist ja gleich.' },
          explain: {
            de: 'Nicht ganz. Der Gewinn ist gleich, aber der schnellere Deal gibt dir das Geld früher zurück. Das zeigt die IRR.',
          },
        },
        {
          label: { de: 'Gleicher Multiple, aber der schnellere Deal hat die höhere IRR.' },
          explain: {
            de: `Richtig. ${pct2(tx.irr2x3y)} in ${SHORT} Jahren gegen ${pct2(tx.irr2x7y)} in ${LONG} Jahren. Der Multiple misst das Geld, die IRR das Tempo.`,
          },
        },
        {
          label: { de: 'Der langsamere Deal hat den höheren Multiple.' },
          explain: {
            de: 'Nein. Der Multiple ignoriert die Zeit. Beide Deals verdoppeln das Geld.',
          },
        },
      ],
      correct: 1,
    },
    '2': {
      id: 'm06-c2',
      kind: 'choice',
      prompt: { de: 'Welche Kennzahl zeigt, wie viel Geld schon an dich zurückgeflossen ist?' },
      options: [
        {
          label: { de: 'DPI' },
          explain: {
            de: 'Richtig. Distributions to Paid-in: Ausschüttungen geteilt durch dein eingezahltes Kapital. Das ist realisiert.',
          },
        },
        {
          label: { de: 'RVPI' },
          explain: {
            de: 'Nein. Die RVPI misst den NAV, also den geschätzten Wert, der noch im Fonds steckt.',
          },
        },
        {
          label: { de: 'TVPI' },
          explain: {
            de: 'Nicht ganz. Die TVPI ist DPI plus RVPI. Sie enthält auch noch nicht realisierte Bewertungen.',
          },
        },
      ],
      correct: 0,
    },
    '3': {
      id: 'm06-c3',
      kind: 'whatif',
      prompt: {
        de: 'Du ziehst im Labor die Rendite des Index nach oben, bis die KS-PME unter eins fällt. Was heisst das?',
      },
      options: [
        {
          label: { de: 'Der Fonds hat Geld verloren.' },
          explain: {
            de: 'Nein. Der Fonds kann trotzdem Gewinn gemacht haben. Er hat nur weniger verdient als der Index mit denselben Cashflows.',
          },
        },
        {
          label: { de: 'Die IRR des Fonds ist gesunken.' },
          explain: {
            de: 'Nein. Die Cashflows des Fonds ändern sich nicht. Nur der Vergleichsmassstab ist stärker geworden.',
          },
        },
        {
          label: { de: 'Mit denselben Cashflows im Index hättest du mehr verdient.' },
          explain: {
            de: 'Richtig. Unter eins heisst: Der Index hat den Fonds geschlagen. Gleichstand liegt bei einem konstant wachsenden Index genau bei der Netto-IRR des Fonds.',
          },
        },
      ],
      correct: 2,
    },
    '4': {
      id: 'm06-c4',
      kind: 'choice',
      prompt: { de: 'Ein GP wirbt mit «Top-Quartil». Was fragst du zuerst?' },
      options: [
        {
          label: { de: 'Wie hoch die IRR mit Subscription Line ist' },
          explain: {
            de: 'Nicht zuerst. Die IRR mit Linie ist eher geschönt; frag nach der IRR ohne Linie. Für das Quartil zählt aber zuerst der Vergleich.',
          },
        },
        {
          label: { de: 'Gegen welchen Jahrgang, welchen Anbieter und welche Kennzahl' },
          explain: {
            de: 'Richtig. Das Quartil hängt an Vintage, Benchmark-Anbieter, Kennzahl und Stichtag. Ohne diese Angaben sagt «Top-Quartil» wenig.',
          },
        },
        {
          label: { de: 'Wie gross der neue Fonds werden soll' },
          explain: {
            de: 'Wichtig, aber eine andere Frage. Über die Qualität des Track Records sagt die Fondsgrösse nichts.',
          },
        },
      ],
      correct: 1,
    },
  },
};
