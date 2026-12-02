/**
 * Quiz of module 01 (Landkarte): four graded questions and one check per section.
 * The number check takes its values from the calculation core via the number registry.
 */
import { NUMS, formatNum } from '@/lib/nums';
import { fmtMultiple } from '@/lib/format';
import type { ModuleQuiz } from './types';

const v = (key: string) => NUMS[key]!.value;
const fmt = (key: string) => formatNum(NUMS[key]!);

/* Gross multiple in the companies vs. net multiple for the LP. */
const grossMoic = v('ex.grossMoic');
const netTvpi = v('ex.netTvpi');
/* Misconception: only the carry on the gain counts, the management fees are forgotten. */
const carryOnly = 1 + (grossMoic - 1) * (1 - v('ex.carry'));

export const quiz: ModuleQuiz = {
  slug: '01-landkarte',
  quiz: [
    {
      id: 'm01-q1',
      prompt: {
        de: 'Warum binden Investoren ihr Geld überhaupt jahrelang in Private Markets?',
      },
      options: [
        {
          label: { de: 'Weil Private Equity eine höhere Rendite garantiert.' },
          explain: {
            de: 'Nein. Die Illiquiditätsprämie ist erwartet, nicht garantiert. Ob sie eintritt, hängt stark vom gewählten Fonds ab.',
          },
        },
        {
          label: { de: 'Weil die Gebühren tiefer sind als an der Börse.' },
          explain: {
            de: 'Nein. Management Fee und Carried Interest kosten deutlich mehr als ein Indexfonds.',
          },
        },
        {
          label: {
            de: 'Weil sie eine Illiquiditätsprämie, Zugang zu privaten Firmen und Kontrolle erwarten.',
          },
          explain: {
            de: 'Richtig. Für diese drei Vorteile geben sie Liquidität, Transparenz und tiefe Kosten auf.',
          },
        },
        {
          label: { de: 'Weil das Risiko tiefer ist: Die Bewertungen schwanken kaum.' },
          explain: {
            de: 'Nein. Die Bewertungen sind geglättet, das Risiko der Firmen ist nicht kleiner. Ruhige Zahlen heissen nicht tiefes Risiko.',
          },
        },
      ],
      correct: 2,
    },
    {
      id: 'm01-q2',
      prompt: {
        de: 'Ein Fonds gibt einem Windpark-Projekt einen Kredit, besichert mit den Anlagen. In welches Feld der Landkarte gehört das?',
      },
      options: [
        {
          label: { de: 'Equity · Sachwerte (Infrastruktur)' },
          explain: {
            de: 'Nein. Der Fonds besitzt den Windpark nicht, er leiht Geld. Das ist Debt, nicht Equity.',
          },
        },
        {
          label: { de: 'Debt · Sachwerte (Infrastructure Debt)' },
          explain: {
            de: 'Richtig. Ein Kredit, besichert mit einem Sachwert: Die Rendite kommt aus dem Zins, der Windpark dient als Sicherheit.',
          },
        },
        {
          label: { de: 'Debt · Unternehmen (Private Credit)' },
          explain: {
            de: 'Fast. Es ist ein Kredit, aber dahinter steht ein Sachwert, nicht eine operative Firma mit ihrem Cashflow.',
          },
        },
        {
          label: { de: 'Equity · Unternehmen (Private Equity)' },
          explain: {
            de: 'Nein. Weder Eigentum noch eine Firma: Der Fonds leiht Geld gegen einen Sachwert.',
          },
        },
      ],
      correct: 1,
    },
    {
      id: 'm01-q3',
      kind: 'whatif',
      prompt: {
        de: 'Die Börse fällt in einem Quartal stark. Was zeigt die nächste Quartalsbewertung eines Buyout-Fonds typischerweise?',
      },
      options: [
        {
          label: { de: 'Denselben Rückgang, am selben Tag.' },
          explain: {
            de: 'Nein. Der GP bewertet meist quartalsweise und mit Modellen. Die Bewertung folgt dem Markt nicht täglich.',
          },
        },
        {
          label: { de: 'Gar keinen Rückgang, weil private Firmen nicht von der Börse abhängen.' },
          explain: {
            de: 'Nein. Private Firmen hängen an derselben Wirtschaft. Die Vergleichsfirmen in den Modellen fallen mit, nur zeigt sich das später.',
          },
        },
        {
          label: { de: 'Einen kleineren und späteren Rückgang.' },
          explain: {
            de: 'Richtig. Das ist die Bewertungsglättung: Die Schätzungen hinken dem Markt hinterher und dämpfen seine Ausschläge.',
          },
        },
      ],
      correct: 2,
    },
    {
      id: 'm01-q4',
      kind: 'whatif',
      prompt: {
        de: 'Das Dry Powder der Private-Equity-Fonds ist sehr hoch. Was folgt daraus am ehesten?',
      },
      options: [
        {
          label: { de: 'Die Fonds haben viel Bargeld auf ihren Konten liegen.' },
          explain: {
            de: 'Nein. Dry Powder sind offene Zusagen. Das Geld liegt meist noch bei den LPs, bis der Fonds es abruft.',
          },
        },
        {
          label: {
            de: 'Viele Fonds müssen in ihrer Investitionsperiode kaufen. Das kann die Preise für Firmen treiben.',
          },
          explain: {
            de: 'Richtig. Dry Powder hat ein Verfallsdatum. Viele Käufer mit Anlagedruck konkurrieren um dieselben Firmen.',
          },
        },
        {
          label: { de: 'Die LPs bekommen bald hohe Ausschüttungen.' },
          explain: {
            de: 'Nein. Dry Powder ist noch gar nicht investiert. Ausschüttungen kommen erst nach Exits.',
          },
        },
        {
          label: { de: 'Der Markt schrumpft, weil das Geld nicht arbeitet.' },
          explain: {
            de: 'Nein. Dry Powder zeigt zugesagtes Kapital, das noch investiert wird. Es ist eher ein Zeichen für künftige Käufe.',
          },
        },
      ],
      correct: 1,
    },
  ],
  checks: {
    '1': {
      id: 'm01-c1',
      prompt: { de: 'Welche Anlage gehört nicht zu den Private Markets?' },
      options: [
        {
          label: { de: 'Ein Direct-Lending-Fonds, der Firmen Kredite gibt' },
          explain: { de: 'Doch, das ist Private Credit: Kredite ausserhalb von Börse und Bank.' },
        },
        {
          label: { de: 'Ein Infrastrukturfonds, der ein Stromnetz besitzt' },
          explain: { de: 'Doch, das ist Infrastruktur: ein nicht kotierter Sachwert.' },
        },
        {
          label: { de: 'Ein Hedge Fund, der kotierte Aktien handelt' },
          explain: {
            de: 'Richtig. Hedge Funds handeln meist kotierte Wertpapiere. Sie zählen zu den alternativen Anlagen, aber nicht zu den Private Markets.',
          },
        },
        {
          label: { de: 'Ein Buyout-Fonds, der eine Familienfirma übernimmt' },
          explain: { de: 'Doch, das ist der Kern von Private Equity.' },
        },
      ],
      correct: 2,
    },
    '2': {
      id: 'm01-c2',
      prompt: { de: 'Debt wird vor Equity bezahlt. Was ist der Preis dafür?' },
      options: [
        {
          label: { de: 'Der Gewinn ist begrenzt: Zins und Rückzahlung, mehr nicht.' },
          explain: {
            de: 'Richtig. Der Kreditgeber hat Vorrang, aber vom Wertzuwachs der Firma hat er nichts.',
          },
        },
        {
          label: { de: 'Debt ist immer besichert und deshalb risikolos.' },
          explain: {
            de: 'Nein. Auch Kredite fallen aus. Warum Vorrang nicht Sicherheit heisst, zeigt Modul 08.',
          },
        },
        {
          label: { de: 'Debt bekommt keinen Zins, nur die Rückzahlung.' },
          explain: { de: 'Nein. Der Zins ist genau die Rendite des Kreditgebers.' },
        },
      ],
      correct: 0,
    },
    '3': {
      id: 'm01-c3',
      kind: 'number',
      prompt: {
        de: `Die Firmen im Beispielfonds erzielen brutto ${fmt('ex.grossMoic')}. Welcher Multiple kommt nach Gebühren und Carry netto bei dir an?`,
      },
      options: [
        {
          label: { de: fmtMultiple(netTvpi) },
          mono: true,
          explain: {
            de: `Richtig. Management Fees von ${fmt('ex.fees')} und Carry von ${fmt('ex.carryTotal')} drücken den Multiple netto auf ${fmtMultiple(netTvpi)}.`,
          },
        },
        {
          label: { de: fmtMultiple(carryOnly) },
          mono: true,
          explain: {
            de: `Nein. Hier ist nur der Carry von ${fmt('ex.carry')} auf den Gewinn abgezogen. Die Management Fees fehlen.`,
          },
        },
        {
          label: { de: fmtMultiple(grossMoic) },
          mono: true,
          explain: {
            de: 'Nein. Das ist der Brutto-Multiple in den Firmen, vor Gebühren und Carry.',
          },
        },
      ],
      correct: 0,
      numeric: { value: netTvpi, tolerance: 0.005 },
    },
    '4': {
      id: 'm01-c4',
      prompt: { de: 'Warum bauen grosse Häuser Evergreen-Fonds für Privatanleger?' },
      options: [
        {
          label: { de: 'Weil Evergreen-Fonds jederzeit voll liquide sind.' },
          explain: {
            de: 'Nein. Rücknahmen sind begrenzt und können gestoppt werden. Mehr dazu in Modul 09.',
          },
        },
        {
          label: { de: 'Weil Institutionelle keine Closed-End-Fonds mehr zeichnen.' },
          explain: {
            de: 'Nein. Der Closed-End-Fonds bleibt der Standard für Institutionelle.',
          },
        },
        {
          label: {
            de: 'Um Privatanleger mit tieferen Mindestbeträgen und regelmässiger Zeichnung zu erreichen.',
          },
          explain: {
            de: 'Richtig. Privatanleger halten einen grossen Teil des Vermögens, aber nur einen kleinen Teil der alternativen Fonds. Diese Lücke wollen die Häuser schliessen.',
          },
        },
      ],
      correct: 2,
    },
  },
};
