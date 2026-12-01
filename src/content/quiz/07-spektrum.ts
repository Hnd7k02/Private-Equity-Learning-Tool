/**
 * Quiz of module 07 (Spektrum): four graded questions and one check per section.
 * Number questions take their values from the number registry (src/lib/nums/m07.ts), which
 * computes them with the calculation core.
 */
import { NUMS, formatNum } from '@/lib/nums';
import { fmtMultiple, fmtPct } from '@/lib/format';
import type { ModuleQuiz } from './types';

const v = (key: string) => NUMS[key]!.value;
const fmt = (key: string) => formatNum(NUMS[key]!);

/* Power law: portfolio multiple without the top company (the money was invested anyway). */
const count = v('m07.vcCount');
const ticket = v('m07.vcTicket');
const proceeds = v('m07.vcProceeds');
const topProceeds = v('m07.vc.top.proceeds');
const withoutTop = v('m07.vcWithoutTop');
/* Misconception 1: the top company's ticket is dropped as well (divide by nine). */
const dropTicket = (proceeds - topProceeds) / ((count - 1) * ticket);
/* Misconception 2: one company of ten fewer, so the multiple falls by a tenth. */
const tenthLess = v('m07.vcMoic') * (1 - 1 / count);
/* Misconception 3: one hit fewer lowers the multiple by one turn. */
const oneTurnLess = v('m07.vcMoic') - 1;

/* Financing round: stake of the new investor. */
const stake = v('m07.roundStake');
/* Misconception: investment divided by the pre-money valuation. */
const stakeOnPre = v('m07.round') / v('m07.preMoney');

export const quiz: ModuleQuiz = {
  slug: '07-spektrum',
  quiz: [
    {
      id: 'm07-q1',
      prompt: { de: 'Was beschreibt das Potenzgesetz (Power Law) bei Venture Capital?' },
      options: [
        {
          label: { de: 'Die meisten Firmen im Portfolio liefern ungefähr dieselbe Rendite.' },
          explain: {
            de: 'Nein. Venture-Renditen sind extrem ungleich verteilt: Viele Firmen scheitern, wenige werden sehr gross.',
          },
        },
        {
          label: { de: 'Wenige grosse Treffer liefern den Grossteil des Rückflusses eines Fonds.' },
          explain: {
            de: 'Richtig. Ein einzelner Treffer kann den ganzen Fonds zurückzahlen. Ohne ihn verliert das Portfolio oft Geld.',
          },
        },
        {
          label: {
            de: 'Je mehr Firmen ein Fonds kauft, desto sicherer erreicht er eine hohe Rendite.',
          },
          explain: {
            de: 'Nein. Mehr Firmen streuen das Risiko, ersetzen aber nicht den grossen Treffer. Entscheidend ist, ob der Fonds in die wenigen Gewinner investiert.',
          },
        },
        {
          label: { de: 'Die Rendite steigt mit dem Hebel, den der Fonds einsetzt.' },
          explain: {
            de: 'Nein. Venture-Fonds arbeiten ohne Hebel: Junge Firmen ohne Gewinn könnten keine Zinsen zahlen.',
          },
        },
      ],
      correct: 1,
    },
    {
      id: 'm07-q2',
      kind: 'number',
      numeric: { value: withoutTop, tolerance: 0.05 },
      prompt: {
        de: `Im Gedankenexperiment investiert ein Fonds je ${fmt('m07.vcTicket')} in ${fmt('m07.vcCount')} Firmen und erreicht ${fmt('m07.vcMoic')}. Der grösste Treffer bringt ${fmt('m07.vc.top.proceeds')} zurück. Welchen Multiple hätte das Portfolio ohne diesen Treffer?`,
      },
      options: [
        {
          label: { de: fmtMultiple(tenthLess, 1) },
          explain: {
            de: 'Nein. Eine von zehn Firmen fällt weg, aber sie lieferte weit mehr als ein Zehntel des Rückflusses.',
          },
          mono: true,
        },
        {
          label: { de: fmtMultiple(oneTurnLess, 1) },
          explain: {
            de: 'Nein. Der Treffer hat den Multiple nicht um eins, sondern um seinen ganzen Rückfluss geteilt durch das investierte Kapital gehoben.',
          },
          mono: true,
        },
        {
          label: { de: fmtMultiple(dropTicket, 1) },
          explain: {
            de: `Fast. Du hast auch das Investment in diese Firma weggelassen. Das Geld war aber investiert: ${fmt('m07.vcInvested')} gehören in den Nenner.`,
          },
          mono: true,
        },
        {
          label: { de: fmtMultiple(withoutTop, 1) },
          explain: {
            de: `Richtig. Ohne den Treffer bleiben ${formatNum({ value: proceeds - topProceeds, kind: 'mio', digits: 0 })} auf ${fmt('m07.vcInvested')}: Das Portfolio verliert Geld.`,
          },
          mono: true,
        },
      ],
      correct: 3,
    },
    {
      id: 'm07-q3',
      prompt: { de: 'Was unterscheidet einen Buyout am deutlichsten von Growth Equity?' },
      options: [
        {
          label: {
            de: 'Der Buyout-Fonds übernimmt die Mehrheit und finanziert einen grossen Teil des Kaufpreises mit Kredit.',
          },
          explain: {
            de: 'Richtig. Kontrolle und Hebel sind die beiden grossen Unterschiede. Growth kauft meist eine Minderheit und setzt kaum Kredit ein.',
          },
        },
        {
          label: { de: 'Buyout investiert in junge Firmen ohne Umsatz.' },
          explain: {
            de: 'Nein. Das ist Venture Capital. Buyout kauft reife Firmen mit stabilem Cashflow.',
          },
        },
        {
          label: { de: 'Growth-Fonds setzen mehr Hebel ein als Buyout-Fonds.' },
          explain: {
            de: 'Nein. Umgekehrt: Growth arbeitet meist ohne Kredit, Buyout mit viel Kredit.',
          },
        },
        {
          label: { de: 'Buyout-Fonds sind immer kleiner als Growth-Fonds.' },
          explain: {
            de: 'Nein. Buyout gibt es in allen Grössen, vom Mid-Market bis zum Mega-Cap.',
          },
        },
      ],
      correct: 0,
    },
    {
      id: 'm07-q4',
      prompt: {
        de: 'Ein Infrastrukturfonds besitzt ein Stromnetz mit regulierten Tarifen. Welches Risiko bleibt trotzdem?',
      },
      options: [
        {
          label: { de: 'Keines: Regulierte Erträge sind garantiert.' },
          explain: {
            de: 'Nein. Das ist der Denkfehler «Infrastruktur ist risikolos». Die Regulierung legt die Rendite fest, und sie kann sie auch ändern.',
          },
        },
        {
          label: { de: 'Vor allem das Baurisiko, weil das Netz erst gebaut werden muss.' },
          explain: {
            de: 'Nein. Ein bestehendes Netz ist Brownfield: Es läuft schon. Baurisiko trägt vor allem Greenfield.',
          },
        },
        {
          label: {
            de: 'Der Regulierer senkt die erlaubte Rendite, oder steigende Zinsen drücken den Wert der langen Cashflows.',
          },
          explain: {
            de: 'Richtig. Regulierung und Zinsen sind die Hauptrisiken von Core-Infrastruktur, dazu Hebel und politische Eingriffe.',
          },
        },
        {
          label: {
            de: 'Vor allem die Konkurrenz durch ein zweites Stromnetz in derselben Region.',
          },
          explain: {
            de: 'Nein. Stromnetze sind natürliche Monopole. Genau deshalb reguliert der Staat ihre Tarife.',
          },
        },
      ],
      correct: 2,
    },
  ],
  checks: {
    '1': {
      id: 'm07-c1',
      kind: 'number',
      numeric: { value: stake, tolerance: 0.005 },
      prompt: {
        de: `Bei einer Pre-Money-Bewertung von ${fmt('m07.preMoney')} investiert ein Venture-Fonds ${fmt('m07.round')} in die Firma. Welchen Anteil hält er danach?`,
      },
      options: [
        {
          label: { de: fmtPct(stakeOnPre, 0) },
          explain: {
            de: `Nein. Du hast durch die Pre-Money-Bewertung geteilt. Nach der Runde ist die Firma ${fmt('m07.postMoney')} wert, inklusive des neuen Geldes.`,
          },
          mono: true,
        },
        {
          label: { de: fmtPct(stake, 0) },
          explain: {
            de: `Richtig. Investition geteilt durch Post-Money: ${fmt('m07.round')} von ${fmt('m07.postMoney')} sind ${fmt('m07.roundStake')}.`,
          },
          mono: true,
        },
        {
          label: { de: fmtPct(1 - stake, 0) },
          explain: {
            de: 'Nein. Das ist der Anteil, der den bisherigen Eigentümern nach der Verwässerung bleibt.',
          },
          mono: true,
        },
      ],
      correct: 1,
    },
    '2': {
      id: 'm07-c2',
      prompt: {
        de: 'In welchem Segment bieten nur wenige, aber immer dieselben grossen Häuser, und beim Exit gibt es wenige Käufer?',
      },
      options: [
        {
          label: { de: 'Mid-Market' },
          explain: {
            de: 'Nein. Im Mid-Market gibt es viele Firmen und viele Käufer, Deals entstehen oft bilateral.',
          },
        },
        {
          label: { de: 'Upper-Mid' },
          explain: {
            de: 'Nein. Hier ist die Zahl der möglichen Käufer noch deutlich grösser als bei den grössten Deals.',
          },
        },
        {
          label: { de: 'Mega-Cap' },
          explain: {
            de: 'Richtig. Nur wenige Häuser können so grosse Eigenkapitalschecks schreiben. Beim Exit bleiben oft nur Börsengang oder ein anderer grosser Fonds.',
          },
        },
      ],
      correct: 2,
    },
    '3': {
      id: 'm07-c3',
      prompt: {
        de: 'Was unterscheidet eine Greenfield- von einer Brownfield-Infrastrukturanlage?',
      },
      options: [
        {
          label: { de: 'Greenfield ist immer erneuerbare Energie.' },
          explain: {
            de: 'Nein. «Green» heisst hier «grüne Wiese»: Die Anlage wird neu gebaut. Das kann auch eine Strasse oder ein Datenzentrum sein.',
          },
        },
        {
          label: {
            de: 'Greenfield muss erst gebaut werden und trägt Bau-, Bewilligungs- und Anlaufrisiko.',
          },
          explain: {
            de: 'Richtig. Brownfield-Anlagen laufen schon. Deshalb gehört Greenfield eher zu Value-add oder Opportunistic.',
          },
        },
        {
          label: { de: 'Brownfield heisst, die Anlage ist belastet und muss saniert werden.' },
          explain: {
            de: 'Nein. Bei Infrastruktur heisst Brownfield einfach: bestehende, laufende Anlage.',
          },
        },
      ],
      correct: 1,
    },
    '4': {
      id: 'm07-c4',
      kind: 'whatif',
      prompt: {
        de: 'Infrastruktur Core liegt auf der Risiko-Rendite-Karte weit rechts, aber unten. Was heisst das?',
      },
      options: [
        {
          label: { de: 'Kurze Bindung und ein hohes Renditeziel.' },
          explain: {
            de: 'Nein. Rechts heisst lange Bindung, unten heisst tiefes Renditeziel.',
          },
        },
        {
          label: {
            de: 'Lange Bindung, aber ein tiefes Renditeziel: Illiquidität allein bringt keine hohe Rendite.',
          },
          explain: {
            de: 'Richtig. Core-Infrastruktur bindet Geld sehr lange, verdient aber vor allem stabile laufende Erträge.',
          },
        },
        {
          label: { de: 'Core-Infrastruktur ist risikolos.' },
          explain: {
            de: 'Nein. Tiefes Renditeziel heisst nicht kein Risiko: Regulierung, Politik, Zinsen und Hebel bleiben.',
          },
        },
        {
          label: { de: 'Die Karte zeigt die gemessene Rendite der letzten Jahre.' },
          explain: {
            de: 'Nein. Die Karte ist qualitativ und eine eigene Einschätzung. Sie zeigt Richtungen, keine Renditezahlen.',
          },
        },
      ],
      correct: 1,
    },
  },
};
