/**
 * Quiz of module 09 (Secondaries, Co-Invest & Evergreen): four graded questions and one check
 * per section. Number questions take their values from the calculation core via the number
 * registry (src/lib/nums/m09.ts); distractors are computed from the same values.
 */
import { FACTS } from '@/content/facts';
import { NUMS, formatNum } from '@/lib/nums';
import { fmtNumber, fmtPct } from '@/lib/format';
import type { ModuleQuiz } from './types';

const v = (key: string) => NUMS[key]!.value;
const fmt = (key: string) => formatNum(NUMS[key]!);
const n1 = (x: number) => fmtNumber(x, 'de', { digits: 1 });

/* Secondary-Rechner, reference case. */
const irr = v('m09.secIrr');
const irrPar = v('m09.secIrrPar');
/* Misconception: add the whole discount to one year of NAV growth. */
const irrAddDiscount = irrPar + v('m09.secDiscount');
const irr1 = v('m09.secIrr1');

/* NAV received for 100 invested; misconception: 100 plus the discount. */
const navPer100 = v('m09.secNavPer100');
const plusDiscount = 100 * (1 + v('m09.secDiscount'));

/* Gate: one quarter. */
const fillPer100 = v('m09.gateFillPer100');
const queuePer100 = 100 - fillPer100;

export const quiz: ModuleQuiz = {
  slug: '09-secondaries-evergreen',
  quiz: [
    {
      id: 'm09-q1',
      kind: 'number',
      prompt: {
        de: `Du kaufst einen Fondsanteil zu ${fmt('m09.secPrice')} des NAV. Der NAV wächst ${fmt('m09.secGrowth')} pro Jahr. Du hältst den Anteil ${fmt('m09.secYears')} lang und verkaufst ihn dann zum NAV. Welche IRR erzielst du?`,
      },
      options: [
        {
          label: { de: fmtPct(irrPar) },
          mono: true,
          explain: {
            de: `Nein. Das wäre die IRR beim Kauf zum NAV: nur das NAV-Wachstum. Der Abschlag kommt dazu, weil du für ${fmt('m09.secPricePer100')} NAV von 100 bekommst.`,
          },
        },
        {
          label: { de: fmtPct(irr) },
          mono: true,
          explain: {
            de: `Richtig. MOIC = Wachstum über die Haltedauer geteilt durch den Preis: ${fmt('m09.secMoicPar')} / ${fmt('m09.secPrice')} = ${fmt('m09.secMoic')}. Daraus folgt die IRR von ${fmtPct(irr)}.`,
          },
        },
        {
          label: { de: fmtPct(irrAddDiscount) },
          mono: true,
          explain: {
            de: `Nein. Hier wurde der ganze Abschlag von ${fmt('m09.secDiscount')} zur Jahresrendite addiert. Der Abschlag wirkt aber nur einmal und verteilt sich über die Haltedauer.`,
          },
        },
        {
          label: { de: fmtPct(irr1) },
          mono: true,
          explain: {
            de: `Nein. Das wäre die IRR nach nur einem Jahr: Dann fällt der ganze Abschlag in ein einziges Jahr. Über ${fmt('m09.secYears')} verdünnt er sich.`,
          },
        },
      ],
      correct: 1,
      numeric: { value: irr, tolerance: 0.0005 },
    },
    {
      id: 'm09-q2',
      kind: 'number',
      prompt: {
        de: `Anleger eines Evergreen-Fonds beantragen in einem Quartal Rücknahmen von ${fmt('m09.gateReq')} des NAV. Das Gate liegt bei ${fmt('m09.gateCap')} pro Quartal. Wie viel bekommt ein Anleger in diesem Quartal, der 100 zurückwill?`,
      },
      options: [
        {
          label: { de: n1(100) },
          mono: true,
          explain: {
            de: 'Nein. So wäre es ohne Gate. Mit Gate bekommen alle nur einen Teil, und der Rest wartet.',
          },
        },
        {
          label: { de: n1(queuePer100) },
          mono: true,
          explain: {
            de: `Nein. Das ist der Teil, der nicht bezahlt wird und in die Warteschlange geht: ${fmt('m09.gateQueue')} des NAV.`,
          },
        },
        {
          label: { de: n1(fillPer100) },
          mono: true,
          explain: {
            de: `Richtig. Der Fonds zahlt ${fmt('m09.gatePaid')} des NAV aus. Das ist eine Quote von ${fmt('m09.gateFill')} der Anträge, und jeder Anleger wird anteilig bedient.`,
          },
        },
        {
          label: { de: n1(v('m09.gateCap') * 100) },
          mono: true,
          explain: {
            de: `Nein. Das Gate von ${fmt('m09.gateCap')} gilt für den ganzen Fonds, nicht für den einzelnen Antrag. Es wird auf alle Anträge verteilt.`,
          },
        },
      ],
      correct: 2,
      numeric: { value: fillPer100, tolerance: 0.05 },
    },
    {
      id: 'm09-q3',
      prompt: {
        de: 'Warum braucht ein Continuation Fund eine Fairness Opinion?',
      },
      options: [
        {
          label: { de: 'Weil der GP verkauft und kauft: Er sitzt auf beiden Seiten des Tisches.' },
          explain: {
            de: 'Richtig. Ein tiefer Preis nützt dem neuen Vehikel und dem neuen Carry des GP, ein hoher den aussteigenden LPs. Eine unabhängige Bewertung bestätigt, dass der Preis fair ist.',
          },
        },
        {
          label: { de: 'Weil die Firma danach an die Börse geht.' },
          explain: {
            de: 'Nein. Die Firma bleibt privat. Sie wechselt nur vom alten Fonds in ein neues Vehikel desselben GP.',
          },
        },
        {
          label: { de: 'Weil Secondary-Käufer den NAV sonst nicht kennen würden.' },
          explain: {
            de: 'Nein. Den NAV kennen die Käufer aus den Berichten. Die Fairness Opinion prüft den Transaktionspreis, wegen des Konflikts des GP.',
          },
        },
        {
          label: { de: 'Weil der alte Fonds sonst keine Management Fee mehr verlangen darf.' },
          explain: {
            de: 'Nein. Mit der Fee hat die Fairness Opinion nichts zu tun. Sie schützt die LPs vor einem Preis, der den GP begünstigt.',
          },
        },
      ],
      correct: 0,
    },
    {
      id: 'm09-q4',
      prompt: {
        de: 'Ein Evergreen-Fonds bietet Rücknahmen pro Quartal an. Was heisst das für dich?',
      },
      options: [
        {
          label: { de: 'Du kannst jedes Quartal dein ganzes Geld zum NAV zurückholen.' },
          explain: {
            de: 'Nein. Das ist der klassische Denkfehler. Wollen viele gleichzeitig raus, greift das Gate, und du bekommst nur einen Teil.',
          },
        },
        {
          label: {
            de: 'Du kommst erst am Ende der Laufzeit raus, wie bei einem Closed-End-Fonds.',
          },
          explain: {
            de: 'Nein. Ein Evergreen-Fonds hat kein festes Ende. Rücknahmen sind möglich, aber begrenzt.',
          },
        },
        {
          label: { de: 'Der GP garantiert dir bei der Rücknahme den letzten NAV.' },
          explain: {
            de: 'Nein. Es gibt keine Garantie. Der NAV ist eine Schätzung und kann bis zur Auszahlung sinken.',
          },
        },
        {
          label: {
            de: 'Du kannst einen Antrag stellen. Wie viel bezahlt wird, hängt von Gate, Reserve und den Anträgen der anderen ab.',
          },
          explain: {
            de: 'Richtig. Der Fonds verspricht, Rücknahmen anzubieten, nicht, sie zu erfüllen. Er kann sie begrenzen und im Extremfall aussetzen.',
          },
        },
      ],
      correct: 3,
    },
  ],
  checks: {
    '1': {
      id: 'm09-c1',
      kind: 'number',
      prompt: {
        de: `Du kaufst einen Fondsanteil zu ${fmt('m09.secPrice')} des NAV. Wie viel NAV bekommst du für 100 Einsatz?`,
      },
      options: [
        {
          label: { de: n1(v('m09.secPricePer100')) },
          mono: true,
          explain: {
            de: `Nein. ${fmt('m09.secPricePer100')} zahlst du für NAV von 100. Hier ist es umgekehrt: Du setzt 100 ein.`,
          },
        },
        {
          label: { de: n1(plusDiscount) },
          mono: true,
          explain: {
            de: `Nein. Der Abschlag von ${fmt('m09.secDiscount')} bezieht sich auf den NAV, nicht auf deinen Einsatz. Du teilst 100 durch den Preis.`,
          },
        },
        {
          label: { de: n1(navPer100) },
          mono: true,
          explain: {
            de: `Richtig. 100 geteilt durch ${fmt('m09.secPrice')} ergibt ${fmt('m09.secNavPer100')}: ein Plus von ${fmt('m09.secUplift')} am ersten Tag.`,
          },
        },
      ],
      correct: 2,
      numeric: { value: navPer100, tolerance: 0.05 },
    },
    '2': {
      id: 'm09-c2',
      prompt: { de: 'Was ist für einen LP der grösste Vorteil eines Co-Investments?' },
      options: [
        {
          label: { de: 'Er zahlt keine oder weniger Fee und Carry.' },
          explain: {
            de: `Richtig. In der Beispielfirma bekäme ein Co-Investor ${fmt('ex.lboMoic')}, über den Fonds nach Carry nur ${fmt('m09.coLpMoic')}, noch vor der Management Fee.`,
          },
        },
        {
          label: { de: 'Er ist breiter diversifiziert als im Fonds.' },
          explain: {
            de: 'Nein, im Gegenteil. Ein Co-Investment ist eine einzelne Firma. Das Klumpenrisiko steigt.',
          },
        },
        {
          label: { de: 'Der GP muss ihm seine besten Deals anbieten.' },
          explain: {
            de: 'Nein. Der GP entscheidet, was er anbietet. Ein Risiko ist gerade, dass die Co-Investments nicht die besten Deals sind.',
          },
        },
      ],
      correct: 0,
    },
    '3': {
      id: 'm09-c3',
      kind: 'whatif',
      prompt: {
        de: 'Im Gate-Simulator wählst du nach der «Rücknahmewelle» das Szenario «Ohne Gate». Was passiert?',
      },
      options: [
        {
          label: { de: 'Die Warteschlange wird noch grösser.' },
          explain: {
            de: 'Nein. Ohne Gate gibt es keine Warteschlange: Jeder Antrag wird sofort bezahlt.',
          },
        },
        {
          label: { de: 'Alle werden sofort bezahlt, aber der Fonds muss Anlagen verkaufen.' },
          explain: {
            de: `Richtig. Total fliessen ${fmt('m09.noGatePaid')} des Start-NAV ab, davon ${fmt('m09.noGateSales')} aus Verkäufen. Bei illiquiden Anlagen geht das oft nur mit Abschlag, zulasten der Anleger, die bleiben.`,
          },
        },
        {
          label: { de: 'Die Liquiditätsreserve reicht für alle Auszahlungen.' },
          explain: {
            de: `Nein. Die Reserve von ${fmt('m09.gateReserve')} ist schnell aufgebraucht. Der grösste Teil kommt aus Verkäufen.`,
          },
        },
      ],
      correct: 1,
    },
    '4': {
      id: 'm09-c4',
      prompt: { de: 'Welche Aussage zum Schweizer L-QIF stimmt?' },
      options: [
        {
          label: { de: 'Er ist von der FINMA bewilligt und steht allen Privatanlegern offen.' },
          explain: {
            de: 'Nein. Beides trifft nicht zu: Der L-QIF braucht keine Bewilligung und ist nur für qualifizierte Anleger.',
          },
        },
        {
          label: {
            de: `Er wird von der FINMA ${FACTS['m09.lqifSupervision']!.de} und steht nur qualifizierten Anlegern offen.`,
          },
          explain: {
            de: `Richtig. Es gibt ihn seit dem ${FACTS['m09.lqifStart']!.de}. Verwalten muss ihn ${FACTS['m09.lqifManager']!.de}. Das Produkt selbst prüft vor allem der Anleger.`,
          },
        },
        {
          label: { de: 'Er ist die Schweizer Version des ELTIF und folgt der EU-Verordnung.' },
          explain: {
            de: 'Nein. Der ELTIF ist ein EU-Rahmen. Der L-QIF beruht auf dem Schweizer Kollektivanlagengesetz.',
          },
        },
      ],
      correct: 1,
    },
  },
};
