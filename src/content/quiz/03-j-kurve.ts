/**
 * Quiz of module 03 «J-Kurve». Number answers come from the calculation core (example fund),
 * formatted with src/lib/format.ts.
 */
import { EXAMPLE_FUND, exampleFund, simulateFund } from '@/lib/pm';
import { fmtMoney, fmtMultiple, fmtPct, fmtYear } from '@/lib/format';
import type { ModuleQuiz } from './types';

const f = EXAMPLE_FUND;
const { rows, summary } = exampleFund();
const trough = summary.trough;
const troughRow = rows[trough.year - 1]!;
const breakEven = summary.breakEvenYear ?? f.life;
const tvpiAboveOne = rows.find((r) => r.tvpi > 1)?.t ?? f.life;
const late = simulateFund({ ...f, bow: 4 }).summary;
const irr2 = rows[1]!.irr ?? 0;
const irr8 = rows[7]!.irr ?? 0;
const netIrr = summary.netIrr ?? 0;

const money = (x: number) => fmtMoney(x);
const yr = (t: number) => fmtYear(t);

export const quiz: ModuleQuiz = {
  slug: '03-j-kurve',
  quiz: [
    {
      id: 'm03-q1',
      kind: 'number',
      prompt: {
        de: `Du sagst dem Beispielfonds ${money(f.commitment)} zu. Wie tief fällt die J-Kurve, der kumulierte Netto-Cashflow, im Tiefpunkt?`,
      },
      options: [
        {
          label: { de: money(-f.commitment) },
          explain: {
            de: 'Nein. Die ganze Zusage wird nie auf einmal abgerufen, und bevor der Rest kommt, fliessen schon Ausschüttungen zurück.',
          },
          mono: true,
        },
        {
          label: { de: money(-troughRow.pic) },
          explain: {
            de: `Fast: So viel hast du bis ${yr(trough.year)} eingezahlt. Die J-Kurve zieht aber die Ausschüttungen ab, die bis dahin schon zurückgeflossen sind.`,
          },
          mono: true,
        },
        {
          label: { de: money(trough.value) },
          explain: {
            de: `Richtig. In ${yr(trough.year)} liegt der Tiefpunkt bei ${money(trough.value)}: Abrufe minus Ausschüttungen bis dahin. So viel Geld ist höchstens gebunden.`,
          },
          mono: true,
        },
        {
          label: { de: money(-rows[0]!.call) },
          explain: {
            de: 'Nein. Das ist nur der Abruf in Jahr 1. Danach folgen weitere Abrufe, bevor die Kurve dreht.',
          },
          mono: true,
        },
      ],
      correct: 2,
      numeric: { value: trough.value, tolerance: 1 },
    },
    {
      id: 'm03-q2',
      prompt: {
        de: 'Warum liegt ein neuer Private-Equity-Fonds in den ersten Jahren fast immer im Minus?',
      },
      options: [
        {
          label: { de: 'Weil der GP zuerst die schwächeren Firmen kauft.' },
          explain: {
            de: 'Nein. Die Reihenfolge der Käufe hat mit der J-Kurve nichts zu tun. Auch ein Fonds mit lauter guten Firmen startet im Minus.',
          },
        },
        {
          label: { de: 'Abrufe, Gebühren und Bewertung zu Kosten kommen vor den Exits.' },
          explain: {
            de: 'Richtig. Geld fliesst hinaus, ein Teil davon als Management Fee, und gekaufte Firmen stehen zum Kaufpreis in den Büchern. Die Erlöse aus Verkäufen kommen erst Jahre später.',
          },
        },
        {
          label: { de: 'Der GP erhält zuerst seinen Carried Interest.' },
          explain: {
            de: 'Nein. Carry gibt es erst, wenn die Investoren ihr Kapital plus Hurdle zurückhaben, also spät im Leben des Fonds.',
          },
        },
        {
          label: { de: 'Der Fonds realisiert in den ersten Jahren Verluste.' },
          explain: {
            de: 'Nein. In den ersten Jahren verkauft der Fonds kaum etwas, also realisiert er auch keine Verluste. Das Minus entsteht, weil Geld investiert wird und noch nicht zurück ist.',
          },
        },
      ],
      correct: 1,
    },
    {
      id: 'm03-q3',
      kind: 'whatif',
      prompt: {
        de: 'Im J-Kurven-Labor wählst du «Späte Exits»: Die Exits kommen später und gebündelt. Was passiert mit der J-Kurve des Beispielfonds?',
      },
      options: [
        {
          label: { de: 'Der Tiefpunkt wird tiefer, der Break-even kommt später.' },
          explain: {
            de: `Richtig. Der Tiefpunkt fällt auf ${money(late.trough.value)} in ${yr(late.trough.year)}, der Break-even rückt auf ${yr(late.breakEvenYear ?? f.life)}. Weil das Kapital länger wächst, steigt die Netto-TVPI sogar auf ${fmtMultiple(late.netTvpi)}.`,
          },
        },
        {
          label: { de: 'Nichts, es werden ja dieselben Firmen verkauft.' },
          explain: {
            de: 'Nein. Der Zeitpunkt der Ausschüttungen bestimmt die Form der J-Kurve. Kommen sie später, bleibt mehr Geld länger gebunden.',
          },
        },
        {
          label: { de: 'Der Tiefpunkt wird weniger tief, weil der NAV länger wächst.' },
          explain: {
            de: 'Nein. Die J-Kurve zählt nur Cash. Ein höherer NAV hilft erst, wenn er ausgeschüttet wird. Bis dahin fehlen die Rückflüsse.',
          },
        },
        {
          label: { de: 'Der Tiefpunkt bleibt gleich, nur die Netto-TVPI sinkt.' },
          explain: {
            de: `Nein. Der Tiefpunkt verschiebt sich nach unten und nach hinten. Die Netto-TVPI sinkt nicht, sie steigt auf ${fmtMultiple(late.netTvpi)}.`,
          },
        },
      ],
      correct: 0,
    },
    {
      id: 'm03-q4',
      prompt: {
        de: `Der Beispielfonds meldet in Jahr 2 eine Interim-IRR von ${fmtPct(irr2)}. Was sagt dir das?`,
      },
      options: [
        {
          label: { de: 'Der Fonds wird am Ende wahrscheinlich Geld verlieren.' },
          explain: {
            de: `Nein. Derselbe Fonds erreicht am Ende netto ${fmtPct(netIrr)}. Früh ist die Interim-IRR vor allem Gebühren und Bewertung zu Kosten.`,
          },
        },
        {
          label: { de: 'Wenig: Früh bestimmen Gebühren und Bewertung zu Kosten die Zahl.' },
          explain: {
            de: `Richtig. Die negative Zahl ist Teil der J-Kurve. Am Ende erreicht der Beispielfonds netto ${fmtPct(netIrr)}.`,
          },
        },
        {
          label: { de: 'Der GP bewertet zu vorsichtig und sollte die Firmen aufwerten.' },
          explain: {
            de: 'Nein. Frisch gekaufte Firmen zum Kaufpreis zu bewerten ist üblich. Eine Aufwertung ohne Grund wäre Kosmetik, keine Rendite.',
          },
        },
      ],
      correct: 1,
    },
  ],
  checks: {
    '1': {
      id: 'm03-c1',
      prompt: {
        de: `Nach Jahr 1 hat der Beispielfonds eine TVPI von ${fmtMultiple(rows[0]!.tvpi)}. Warum liegt sie unter eins?`,
      },
      options: [
        {
          label: { de: 'Die Firmen haben schon an Wert verloren.' },
          explain: {
            de: 'Nein. Die Firmen stehen zum Kaufpreis in den Büchern. Verloren hat in diesem Sinn noch niemand etwas.',
          },
        },
        {
          label: {
            de: 'Die Gebühr kommt aus dem Abruf, und die Firmen stehen zu Kosten in den Büchern.',
          },
          explain: {
            de: `Richtig. Von ${money(rows[0]!.call)} Abruf fliessen ${money(rows[0]!.invest)} in Firmen, der Rest ist Management Fee. Wertsteigerung zeigt sich erst später.`,
          },
        },
        {
          label: { de: 'Der Fonds hat schon Carry an den GP bezahlt.' },
          explain: {
            de: 'Nein. Carry fliesst erst, wenn die Investoren Kapital und Hurdle zurückhaben. In Jahr 1 ist das weit weg.',
          },
        },
      ],
      correct: 1,
    },
    '2': {
      id: 'm03-c2',
      kind: 'number',
      prompt: { de: 'In welchem Jahr erreicht die J-Kurve des Beispielfonds den Break-even?' },
      options: [
        {
          label: { de: yr(tvpiAboveOne) },
          explain: {
            de: `Nein. In ${yr(tvpiAboveOne)} liegt die TVPI erstmals über eins, aber nur dank dem NAV. Die J-Kurve zählt nur Cash.`,
          },
          mono: true,
        },
        {
          label: { de: yr(trough.year) },
          explain: {
            de: `Nein. In ${yr(trough.year)} liegt der Tiefpunkt. Danach steigt die Kurve, ist aber noch lange im Minus.`,
          },
          mono: true,
        },
        {
          label: { de: yr(breakEven) },
          explain: {
            de: `Richtig. In ${yr(breakEven)} ist zum ersten Mal mehr Geld zurückgeflossen als hinein.`,
          },
          mono: true,
        },
        {
          label: { de: yr(f.life) },
          explain: {
            de: `Nein. In ${yr(f.life)} endet der Fonds. Der Break-even kommt schon früher.`,
          },
          mono: true,
        },
      ],
      correct: 2,
      numeric: { value: breakEven, tolerance: 0 },
    },
    '3': {
      id: 'm03-c3',
      kind: 'number',
      prompt: {
        de: 'Im Yale-Modell ist die Ausschüttungsrate (t / L) hoch B. Wie hoch ist sie im letzten Fondsjahr, wenn t = L ist?',
      },
      options: [
        {
          label: { de: fmtPct(0, 0) },
          explain: {
            de: 'Nein. Dann bliebe der ganze NAV im Fonds stehen. Am Ende muss der Fonds aber alles verkaufen.',
          },
          mono: true,
        },
        {
          label: { de: fmtPct(f.growth) },
          explain: {
            de: 'Nein. Das ist der Wertzuwachs G. Er bestimmt, wie stark der NAV wächst, nicht welcher Anteil ausgeschüttet wird.',
          },
          mono: true,
        },
        {
          label: { de: fmtPct(1, 0) },
          explain: {
            de: 'Richtig. t / L ist eins, und eins hoch B bleibt eins. Der Fonds schüttet im letzten Jahr den ganzen Rest-NAV aus.',
          },
          mono: true,
        },
      ],
      correct: 2,
      numeric: { value: 1, tolerance: 0 },
    },
    '4': {
      id: 'm03-c4',
      prompt: {
        de: `Fonds A ist zwei Jahre alt und meldet eine IRR von ${fmtPct(irr2)}. Fonds B ist acht Jahre alt und meldet ${fmtPct(irr8)}. Welcher ist besser?`,
      },
      options: [
        {
          label: { de: 'Fonds B, seine IRR ist höher.' },
          explain: {
            de: 'Nein. Die zwei Fonds stammen aus verschiedenen Jahrgängen und stehen an verschiedenen Stellen ihrer J-Kurve. Ihre IRRs sind nicht vergleichbar.',
          },
        },
        {
          label: { de: 'Fonds A, er hat noch mehr Potenzial.' },
          explain: {
            de: 'Nein. Eine tiefe IRR heisst nicht mehr Potenzial. Für ein Urteil fehlen Vergleiche mit Fonds desselben Jahrgangs.',
          },
        },
        {
          label: { de: 'Das lässt sich so nicht sagen.' },
          explain: {
            de: `Richtig. Vergleiche Fonds nur innerhalb desselben Vintage-Jahres. Eine frühe IRR sagt wenig, solange kaum Geld zurückgeflossen ist. Beide Zahlen stammen sogar vom selben Beispielfonds: ${fmtPct(irr2)} in ${yr(2)}, ${fmtPct(irr8)} in ${yr(8)}.`,
          },
        },
      ],
      correct: 2,
    },
  },
};
