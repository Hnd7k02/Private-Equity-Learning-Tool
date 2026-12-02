/**
 * Quiz of module 02 (Fondsstruktur): four graded questions and one check per section.
 * Number questions take their values from the calculation core via the number registry.
 */
import { NUMS, formatNum } from '@/lib/nums';
import type { ModuleQuiz } from './types';

const v = (key: string) => NUMS[key]!.value;
const fmt = (key: string) => formatNum(NUMS[key]!);
const money = (value: number) => formatNum({ value, kind: 'money' });

/* Year 1: call, fee on the commitment, invested. */
const call1 = v('ex.call1');
const fee1 = v('ex.feeIpAmount');
const invested1 = v('ex.invested1');
/* Misconception: fee on the call instead of on the commitment. */
const investedFeeOnCall = call1 * (1 - v('ex.feeIp'));
/* Misconception: fee and carry both taken from the first call. */
const investedFeeAndCarry = call1 - fee1 - call1 * v('ex.carry');

/* After year 3: paid in, invested, open commitment. */
const commitment = v('ex.commitment');
const open3 = v('ex.uncalledAfter3');
const invested3 = v('m02.investedBy3');

export const quiz: ModuleQuiz = {
  slug: '02-fondsstruktur',
  quiz: [
    {
      id: 'm02-q1',
      kind: 'whatif',
      prompt: {
        de: `Eine LP hat dem Beispielfonds ${fmt('ex.commitment')} zugesagt und ${fmt('ex.calledBy3')} eingezahlt. Der Fonds läuft schlecht. Wie viel Geld kann sie im schlimmsten Fall verlieren?`,
      },
      options: [
        {
          label: { de: 'Nur das, was sie bereits eingezahlt hat.' },
          explain: {
            de: 'Nicht ganz. Die offene Zusage ist eine Schuld auf Abruf. Der Fonds darf sie auch dann abrufen, wenn er schlecht läuft.',
          },
        },
        {
          label: { de: 'Höchstens ihre ganze Zusage: das Eingezahlte plus die offene Zusage.' },
          explain: {
            de: 'Richtig. Als Limited Partner haftet sie nur mit ihrer Zusage. Die offene Zusage muss sie aber trotzdem zahlen, wenn der Fonds sie abruft.',
          },
        },
        {
          label: { de: 'Unbeschränkt viel, wie jeder Gesellschafter.' },
          explain: {
            de: 'Nein. Unbeschränkt haftet nur der General Partner. Darum ist der GP meist eine eigene Gesellschaft.',
          },
        },
        {
          label: { de: 'Nichts, weil der GP mit seinem Commitment Verluste zuerst trägt.' },
          explain: {
            de: 'Nein. Das GP Commitment ist meist ein kleiner Teil der Fondsgrösse. Es sorgt für gleiche Interessen, schützt die LPs aber nicht vor Verlusten.',
          },
        },
      ],
      correct: 1,
    },
    {
      id: 'm02-q2',
      prompt: {
        de: 'Ein grosser LP bekommt in seinem Side Letter eine tiefere Fee. Welche Klausel gibt anderen LPs das Recht auf dieselbe Bedingung?',
      },
      options: [
        {
          label: { de: 'Die Key-Person-Klausel' },
          explain: {
            de: 'Nein. Sie stoppt die Investitionsperiode, wenn zu viele Schlüsselpersonen den GP verlassen.',
          },
        },
        {
          label: { de: 'Die No-Fault-Divorce-Klausel' },
          explain: {
            de: 'Nein. Mit ihr kann eine qualifizierte Mehrheit der LPs den GP absetzen, auch ohne Fehlverhalten.',
          },
        },
        {
          label: { de: 'Der Hard Cap' },
          explain: {
            de: 'Nein. Der Hard Cap ist die Obergrenze der Fondsgrösse beim Fundraising.',
          },
        },
        {
          label: { de: 'Die Meistbegünstigungsklausel (MFN)' },
          explain: {
            de: 'Richtig. Die MFN-Klausel lässt andere LPs dieselben Bedingungen wählen, meist abgestuft nach der Grösse ihrer Zusage.',
          },
        },
      ],
      correct: 3,
    },
    {
      id: 'm02-q3',
      kind: 'number',
      prompt: {
        de: `Der Beispielfonds ruft im ersten Jahr ${fmt('ex.call1')} ab. Die Management Fee beträgt ${fmt('ex.feeIp')} der Zusage von ${fmt('ex.commitment')} und wird aus dem Abruf bezahlt. Wie viel fliesst im ersten Jahr in Firmen?`,
      },
      options: [
        {
          label: { de: money(investedFeeAndCarry) },
          mono: true,
          explain: {
            de: 'Nein. Hier ist zusätzlich ein Carry abgezogen. Carry gibt es aber erst auf Gewinne, nicht auf Abrufe.',
          },
        },
        {
          label: { de: money(invested1) },
          mono: true,
          explain: {
            de: `Richtig. Die Fee rechnet sich auf die ganze Zusage: ${fmt('ex.feeIpAmount')}. Vom Abruf bleiben ${money(invested1)} für Investitionen.`,
          },
        },
        {
          label: { de: money(investedFeeOnCall) },
          mono: true,
          explain: {
            de: `Nein. Hier ist die Fee auf den Abruf gerechnet. In der Investitionsperiode zählt aber die ganze Zusage, also ${fmt('ex.feeIpAmount')}.`,
          },
        },
        {
          label: { de: money(call1) },
          mono: true,
          explain: {
            de: 'Nein. Das ist der ganze Abruf. Ein Teil davon deckt die Management Fee.',
          },
        },
      ],
      correct: 1,
      numeric: { value: invested1, tolerance: 1 },
    },
    {
      id: 'm02-q4',
      prompt: {
        de: 'Ein Vermögensverwalter bündelt die Zusagen vieler Kunden und investiert damit als ein einziger LP in einen bestimmten Fonds. Wie heisst dieses Vehikel?',
      },
      options: [
        {
          label: { de: 'Fund-of-Funds' },
          explain: {
            de: 'Nein. Ein Fund-of-Funds verteilt das Geld auf viele Fonds verschiedener GPs, nicht auf einen bestimmten.',
          },
        },
        {
          label: { de: 'Co-Investment' },
          explain: {
            de: 'Nein. Ein Co-Investment ist eine direkte Beteiligung an einem einzelnen Deal neben dem Fonds.',
          },
        },
        {
          label: { de: 'Feeder-Fonds' },
          explain: {
            de: 'Richtig. Ein Feeder sammelt kleinere Zusagen und zeichnet damit einen einzigen Zielfonds. Das senkt den Mindestbetrag, bringt aber eine zusätzliche Gebührenschicht.',
          },
        },
        {
          label: { de: 'Mandat (Separately Managed Account)' },
          explain: {
            de: 'Nein. Ein Mandat ist ein Fonds für einen einzigen grossen Investor mit eigenen Bedingungen, nicht ein Sammeltopf vieler Kunden.',
          },
        },
      ],
      correct: 2,
    },
  ],
  checks: {
    '1': {
      id: 'm02-c1',
      prompt: { de: 'Wer entscheidet in einem Private-Equity-Fonds, welche Firma gekauft wird?' },
      options: [
        {
          label: { de: 'Die LPs in einer Abstimmung' },
          explain: {
            de: 'Nein. LPs reden bei einzelnen Deals nicht mit. Sonst könnten sie ihre beschränkte Haftung riskieren.',
          },
        },
        {
          label: { de: 'Das Investment Committee des GP' },
          explain: {
            de: 'Richtig. Erfahrene Partner des GP geben jeden Kauf und Verkauf frei.',
          },
        },
        {
          label: { de: 'Das LP Advisory Committee' },
          explain: {
            de: 'Nein. Das LPAC wählt keine Deals aus. Es gibt etwa grünes Licht bei Interessenkonflikten.',
          },
        },
      ],
      correct: 1,
    },
    '2': {
      id: 'm02-c2',
      prompt: {
        de: 'Zwei von drei Schlüsselpersonen verlassen den GP. Welche Klausel greift automatisch?',
      },
      options: [
        {
          label: { de: 'Key Person' },
          explain: {
            de: 'Richtig. Die Investitionsperiode stoppt, bis die LPs zustimmen oder Ersatz akzeptieren.',
          },
        },
        {
          label: { de: 'No-Fault Divorce' },
          explain: {
            de: 'Nein. Sie greift nicht automatisch: Eine qualifizierte Mehrheit der LPs muss sie auslösen.',
          },
        },
        {
          label: { de: 'MFN' },
          explain: {
            de: 'Nein. Die Meistbegünstigungsklausel regelt Bedingungen aus Side Letters, nicht das Team.',
          },
        },
      ],
      correct: 0,
    },
    '3': {
      id: 'm02-c3',
      kind: 'number',
      prompt: {
        de: `Nach drei Jahren hat der Beispielfonds ${fmt('ex.calledBy3')} von deiner Zusage über ${fmt('ex.commitment')} abgerufen. Wie viel kann er noch abrufen?`,
      },
      options: [
        {
          label: { de: money(0) },
          mono: true,
          explain: {
            de: 'Nein. Das wäre der Denkfehler «Die Zusage wird sofort investiert». Der Fonds ruft in Raten ab.',
          },
        },
        {
          label: { de: money(open3) },
          mono: true,
          explain: {
            de: 'Richtig. Offene Zusage = Zusage minus bisher abgerufen. Dieses Geld liegt noch bei dir.',
          },
        },
        {
          label: { de: money(commitment - invested3) },
          mono: true,
          explain: {
            de: `Nein. Hier ist das investierte Kapital (${money(invested3)}) abgezogen. Für die offene Zusage zählt alles Abgerufene, auch der Teil für Gebühren.`,
          },
        },
      ],
      correct: 1,
      numeric: { value: open3, tolerance: 1 },
    },
    '4': {
      id: 'm02-c4',
      prompt: { de: 'Ein Fonds meldet seinen First Close. Was heisst das?' },
      options: [
        {
          label: { de: 'Das Fundraising ist abgeschlossen.' },
          explain: { de: 'Nein. Das ist der Final Close.' },
        },
        {
          label: { de: 'Der Fonds hat seinen Hard Cap erreicht.' },
          explain: {
            de: 'Nein. Der Hard Cap ist die Obergrenze. Beim First Close ist der Fonds meist noch weit davon entfernt.',
          },
        },
        {
          label: { de: 'Die ersten Zusagen sind verbindlich, und der Fonds darf investieren.' },
          explain: {
            de: 'Richtig. Weitere LPs können bis zum Final Close dazukommen und zahlen ihren Anteil an früheren Abrufen nach.',
          },
        },
      ],
      correct: 2,
    },
  },
};
