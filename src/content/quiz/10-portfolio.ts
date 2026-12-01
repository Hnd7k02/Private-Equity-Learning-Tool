/**
 * Quiz of module 10 (Portfolio): four graded questions and one check per section.
 * Number questions take their values from the calculation core via the number registry
 * (src/lib/nums/m10.ts); distractors are computed from the same values.
 */
import { DEFAULT_PACING_PLAN } from '@/lib/pm';
import { NUMS, formatNum } from '@/lib/nums';
import { fmtMio, fmtPct, fmtYear } from '@/lib/format';
import type { ModuleQuiz } from './types';

const v = (key: string) => NUMS[key]!.value;
const fmt = (key: string) => formatNum(NUMS[key]!);

/* Denominator effect: target share private, market correction, private NAV unchanged. */
const before = v('m10.denomBefore');
const drop = v('m10.denomDrop');
const after = v('m10.denomAfter');
/* Misconceptions: the private share falls with the market; divide by (1 − drop). */
const scaledDown = before * (1 - drop);
const dividedByDrop = before / (1 - drop);

/* Reference programme: peak NAV year vs. last commitment and peak open commitments. */
const peakYear = v('m10.paceNavPeakYear');
const lastCommitYear = v('m10.paceVintages');

/* Pacing-Planer: commitment for the target share. */
const solved = v('m10.solveCommit');
const portfolio = v('m10.planPortfolio');
const target = v('m10.target');
const allAtOnce = target * portfolio;
const horizonYears = DEFAULT_PACING_PLAN.horizon;
const spreadEvenly = allAtOnce / horizonYears;
const mio = (x: number) => fmtMio(x, 'USD', 1);

export const quiz: ModuleQuiz = {
  slug: '10-portfolio',
  quiz: [
    {
      id: 'm10-q1',
      prompt: {
        de: `Du willst langfristig ${fmt('m10.target')} deines Portfolios in Private Markets halten. Wie gehst du vor?`,
      },
      options: [
        {
          label: { de: `Einmal ${fmt('m10.target')} des Portfolios zusagen und warten.` },
          explain: {
            de: 'Nein. Die Zusage wird über Jahre abgerufen, und frühe Firmen werden verkauft, bevor späte gekauft sind. Die Quote erreicht das Ziel so nie und fällt danach wieder.',
          },
        },
        {
          label: {
            de: `${fmt('m10.target')} zusagen und das Geld sofort an den Fonds überweisen.`,
          },
          explain: {
            de: 'Nein. Ein Closed-End-Fonds nimmt das Geld nicht auf einmal. Er ruft es ab, wenn er Firmen kauft.',
          },
        },
        {
          label: { de: 'Erst zusagen, wenn die Börse gefallen ist.' },
          explain: {
            de: 'Nein. Den richtigen Moment trifft niemand verlässlich. Gleichmässige Zusagen über viele Jahrgänge glätten das Timing.',
          },
        },
        {
          label: {
            de: 'Jedes Jahr zusagen, insgesamt mehr als die Zielquote.',
          },
          explain: {
            de: `Richtig. Das ist Overcommitment mit Jahrgangsstreuung. Im Pacing-Planer sagst du über die Jahre ${fmt('m10.solveTotal')} zu, der NAV erreicht aber höchstens ${fmt('m10.solveNavMax')}, weil nie alles gleichzeitig investiert ist.`,
          },
        },
      ],
      correct: 3,
    },
    {
      id: 'm10-q2',
      kind: 'number',
      prompt: {
        de: `${fmt('m10.denomBefore')} deines Portfolios liegen in Private Markets. Die Börse fällt um ${fmt('m10.denomDrop')}, der NAV deiner Fonds bleibt vorerst gleich. Wie hoch ist die Quote jetzt?`,
      },
      options: [
        {
          label: { de: fmtPct(before) },
          mono: true,
          explain: {
            de: 'Nein. Die Quote bleibt nicht gleich: Der Rest des Portfolios ist geschrumpft, der Nenner ist kleiner.',
          },
        },
        {
          label: { de: fmtPct(scaledDown) },
          mono: true,
          explain: {
            de: 'Nein. Hier wurde die Quote selbst um den Rückgang gekürzt. Der Rückgang trifft aber nur die Börsenanlagen.',
          },
        },
        {
          label: { de: fmtPct(after) },
          mono: true,
          explain: {
            de: `Richtig. Pro 100 bleiben ${fmt('m10.denomPm')} privat, die Börsenanlagen fallen von ${fmt('m10.denomRestBefore')} auf ${fmt('m10.denomRestAfter')}. ${fmt('m10.denomPm')} von ${fmt('m10.denomTotalAfter')} sind ${fmtPct(after)}: der Denominator-Effekt.`,
          },
        },
        {
          label: { de: fmtPct(dividedByDrop) },
          mono: true,
          explain: {
            de: 'Nein. Hier ist das ganze Portfolio um den Rückgang geschrumpft, auch der private Teil. Der NAV bleibt aber stehen: Das neue Total ist grösser, die Quote kleiner.',
          },
        },
      ],
      correct: 2,
      numeric: { value: after, tolerance: 0.0005 },
    },
    {
      id: 'm10-q3',
      kind: 'number',
      prompt: {
        de: `Du sagst in ${fmt('m10.paceVintages')} aufeinanderfolgenden Jahren je ${fmt('m10.paceCommit')} zu. In welchem Jahr ist der NAV des Programms am höchsten?`,
      },
      options: [
        {
          label: { de: fmtYear(horizonYears) },
          mono: true,
          explain: {
            de: `Nein. Am Ende ist der NAV schon wieder gefallen, auf ${fmt('m10.pace12')}, weil die Fonds ausschütten.`,
          },
        },
        {
          label: { de: fmtYear(peakYear) },
          mono: true,
          explain: {
            de: `Richtig. Der NAV erreicht ${fmt('m10.paceNavPeak')} in ${fmtYear(peakYear)}, zwei Jahre nach der letzten Zusage. Danach überwiegen die Ausschüttungen der älteren Jahrgänge.`,
          },
        },
        {
          label: { de: fmtYear(lastCommitYear) },
          mono: true,
          explain: {
            de: `Nein. In ${fmtYear(lastCommitYear)} kommt die letzte Zusage. Die jüngsten Jahrgänge rufen danach noch ab, und der NAV wächst weiter. Die offenen Zusagen sind in ${fmt('m10.paceUnfPeakYear')} am höchsten: ${fmt('m10.paceUnfPeak')}.`,
          },
        },
        {
          label: { de: fmtYear(1) },
          mono: true,
          explain: {
            de: `Nein. Im ersten Jahr ist erst ein Teil der ersten Zusage abgerufen: ${fmt('m10.pace1')}.`,
          },
        },
      ],
      correct: 1,
      numeric: { value: peakYear, tolerance: 0 },
    },
    {
      id: 'm10-q4',
      prompt: { de: 'Welches dieser Signale ist in einer Due Diligence ein Red Flag?' },
      options: [
        {
          label: { de: 'Der GP investiert eigenes Geld in den Fonds.' },
          explain: {
            de: 'Nein. Ein GP Commitment ist ein gutes Zeichen: Der GP trägt Gewinn und Verlust mit.',
          },
        },
        {
          label: { de: 'Der Fondsvertrag enthält eine Key-Person-Klausel.' },
          explain: {
            de: 'Nein. Die Klausel schützt dich: Verlassen Schlüsselpersonen den GP, stoppt die Investitionsperiode.',
          },
        },
        {
          label: { de: 'Der Track Record zeigt nur die Brutto-IRR ausgewählter Deals.' },
          explain: {
            de: 'Richtig. Wer nur brutto, nur IRR und nur die besten Deals zeigt, versteckt etwas. Verlange netto, DPI und alle Deals.',
          },
        },
        {
          label: { de: 'Ein unabhängiger Revisor prüft die Bewertungen.' },
          explain: {
            de: 'Nein. Unabhängige Prüfung ist ein gutes Zeichen. Fehlt sie, wäre das ein Red Flag.',
          },
        },
      ],
      correct: 2,
    },
  ],
  checks: {
    '1': {
      id: 'm10-c1',
      prompt: { de: 'Was muss dein Illiquiditätsbudget tragen können?' },
      options: [
        {
          label: { de: 'Nur den aktuellen NAV deiner Fonds.' },
          explain: {
            de: 'Nein. Die offenen Zusagen kann der GP jederzeit abrufen. Sie gehören ins Budget.',
          },
        },
        {
          label: { de: 'Den NAV und die offenen Zusagen.' },
          explain: {
            de: `Richtig. Im Pacing-Planer sind das im Jahr mit der höchsten Quote zusammen ${fmt('m10.solveExposure')} des Portfolios, bei einer Zielquote von ${fmt('m10.target')}.`,
          },
        },
        {
          label: { de: 'Nur das, was bereits eingezahlt ist.' },
          explain: {
            de: 'Nein. Ein Teil davon ist vielleicht schon zurückgeflossen. Und die offenen Zusagen fehlen.',
          },
        },
      ],
      correct: 1,
    },
    '2': {
      id: 'm10-c2',
      kind: 'number',
      prompt: {
        de: `Im Pacing-Planer: Portfolio ${fmt('m10.planPortfolio')}, übriges Portfolio wächst ${fmt('m10.planGrowth')} pro Jahr, Ziel ${fmt('m10.target')}. Welche jährliche Zusage trifft das Ziel an der Spitze?`,
      },
      options: [
        {
          label: { de: mio(spreadEvenly) },
          mono: true,
          explain: {
            de: 'Nein. Hier wurde der Zielbetrag auf zwölf Jahre verteilt. Weil die Fonds wachsen, aber auch zurückzahlen, ist das zu wenig.',
          },
        },
        {
          label: { de: mio(solved) },
          mono: true,
          explain: {
            de: `Richtig. ${fmt('m10.solveCommit')} pro Jahr, also ${fmt('m10.solveRate')} des Start-Portfolios. So trifft die Spitze der Quote das Ziel in ${fmt('m10.solvePeakYear')}.`,
          },
        },
        {
          label: { de: mio(v('m10.planCommit')) },
          mono: true,
          explain: {
            de: `Nein. Mit ${fmt('m10.planCommit')} pro Jahr steigt die Quote bis ${fmt('m10.planPeak')}, also über das Ziel.`,
          },
        },
        {
          label: { de: mio(allAtOnce) },
          mono: true,
          explain: {
            de: 'Nein. Das ist die ganze Zielquote als Betrag. Jedes Jahr so viel zuzusagen, würde die Quote weit über das Ziel treiben.',
          },
        },
      ],
      correct: 1,
      numeric: { value: solved, tolerance: 50_000 },
    },
    '3': {
      id: 'm10-c3',
      prompt: {
        de: 'Du sagst als Schweizer Anleger einem Fonds in USD zu. Warum lässt sich die offene Zusage schwer absichern?',
      },
      options: [
        {
          label: { de: 'Weil Höhe und Zeitpunkt der Abrufe nicht im Voraus feststehen.' },
          explain: {
            de: 'Richtig. Ein Forward braucht einen Betrag und ein Datum. Der GP ruft aber ab, wenn er kauft. Den NAV kann man dagegen laufend absichern.',
          },
        },
        {
          label: { de: 'Weil es für USD gegen CHF keine Forwards gibt.' },
          explain: {
            de: 'Nein. Forwards auf USD/CHF gibt es in jeder Laufzeit. Das Problem liegt bei den Abrufen.',
          },
        },
        {
          label: { de: 'Weil Private Markets kein Währungsrisiko haben.' },
          explain: {
            de: 'Nein. NAV, Ausschüttungen und offene Zusagen lauten auf USD und schwanken in CHF mit dem Kurs.',
          },
        },
      ],
      correct: 0,
    },
    '4': {
      id: 'm10-c4',
      prompt: {
        de: 'Zu welchem Feld der Due Diligence gehört die Frage «Wer bewertet die Beteiligungen, und wer prüft die Zahlen?»',
      },
      options: [
        {
          label: { de: 'Team' },
          explain: {
            de: 'Nein. Beim Team geht es um Personen, Anreize und Stabilität.',
          },
        },
        {
          label: { de: 'Terms' },
          explain: {
            de: 'Nein. Terms sind die Konditionen im Fondsvertrag: Fee, Carry, Hurdle und Klauseln.',
          },
        },
        {
          label: { de: 'Operations' },
          explain: {
            de: 'Richtig. Bewertung, Revision, Verwahrung und Berichte gehören zur Operational Due Diligence.',
          },
        },
        {
          label: { de: 'Track Record' },
          explain: {
            de: 'Nein. Der Track Record fragt, was frühere Fonds erreicht haben. Wie verlässlich die Zahlen sind, prüft Operations.',
          },
        },
      ],
      correct: 2,
    },
  },
};
