/**
 * Quiz of module 04 «Buyout & LBO». Number answers come from lbo() of the calculation core
 * (example company), formatted with src/lib/format.ts.
 */
import { EXAMPLE_COMPANY, lbo } from '@/lib/pm';
import { fmtMio, fmtMultiple, fmtPct, fmtYears } from '@/lib/format';
import type { ModuleQuiz } from './types';

const c = EXAMPLE_COMPANY;
const base = lbo(c);
const mio = (usdMio: number, digits = 1) => fmtMio(usdMio * 1e6, 'USD', digits);
const equityShare = fmtPct(base.eq0 / base.ev0, 0);
/** Leverage of the lab scenario «Mehr Hebel». */
const MORE_LEVERAGE = 6.5;

/* Section 2: downside without paydown (no growth, exit multiple two turns lower). */
const down = { ...c, g: 0, mOut: c.mIn - 2, paydown: 0 };
const down5 = lbo(down);
const down0 = lbo({ ...down, lev: 0 });
const down65 = lbo({ ...down, lev: MORE_LEVERAGE });
const evDrop = down5.evT / down5.ev0 - 1;
const eqDrop = (r: ReturnType<typeof lbo>) => r.moic - 1;

/* Section 3: scenario «Multiple −2×». */
const md = lbo({ ...c, mOut: c.mIn - 2 });

export const quiz: ModuleQuiz = {
  slug: '04-buyout-lbo',
  quiz: [
    {
      id: 'm04-q1',
      kind: 'number',
      prompt: {
        de: `Die Beispielfirma hat ein EBITDA von ${mio(c.ebitda0, 0)} und wird zu einem Multiple von ${fmtMultiple(c.mIn, 0)} gekauft. Die Schulden betragen ${fmtMultiple(c.lev, 0)} EBITDA. Wie viel Equity bringt der Fonds auf?`,
      },
      options: [
        {
          label: { de: mio(base.ev0, 0) },
          explain: {
            de: 'Nein. Das ist der Enterprise Value, der Preis für die ganze Firma. Einen Teil davon finanzieren die Schulden.',
          },
          mono: true,
        },
        {
          label: { de: mio(base.eq0, 0) },
          explain: {
            de: `Richtig. ${mio(base.ev0, 0)} Enterprise Value minus ${mio(base.debt0, 0)} Schulden ergibt ${mio(base.eq0, 0)} Equity.`,
          },
          mono: true,
        },
        {
          label: { de: mio(base.ev0 / (1 + c.lev)) },
          explain: {
            de: `Nein. Leverage misst die Schulden im Verhältnis zum EBITDA, nicht zur Equity. Die Schulden betragen ${fmtMultiple(c.lev, 0)} EBITDA, nicht ${fmtMultiple(c.lev, 0)} Equity.`,
          },
          mono: true,
        },
      ],
      correct: 1,
      numeric: { value: base.eq0, tolerance: 0.5 },
    },
    {
      id: 'm04-q2',
      kind: 'number',
      prompt: {
        de: `Der Unternehmenswert der Beispielfirma fällt bis zum Exit um ${fmtPct(-evDrop, 0)}. Die Firma tilgt nichts, Zinsen sind weggelassen. Wie stark fällt die Equity bei Leverage ${fmtMultiple(c.lev, 0)}?`,
      },
      options: [
        {
          label: { de: fmtPct(eqDrop(down0), 0) },
          explain: {
            de: 'Nein. So stark fällt die Equity nur ohne Schulden. Mit Schulden bleibt die Schuld gleich, und der ganze Verlust trifft die kleinere Equity.',
          },
          mono: true,
        },
        {
          label: { de: fmtPct(eqDrop(down5), 0) },
          explain: {
            de: `Richtig. Die Equity macht nur ${equityShare} des Unternehmenswerts aus. Derselbe Verlust in Dollar ist für sie darum doppelt so gross: ${fmtPct(eqDrop(down5), 0)}.`,
          },
          mono: true,
        },
        {
          label: { de: fmtPct(eqDrop(down65), 0) },
          explain: {
            de: `Nein. Das wäre der Verlust bei Leverage ${fmtMultiple(MORE_LEVERAGE, 1)}. Mehr Schulden, kleinerer Puffer, grösserer Verlust.`,
          },
          mono: true,
        },
        {
          label: { de: fmtPct(-1, 0) },
          explain: {
            de: `Nein. Ganz weg ist die Equity erst, wenn der Unternehmenswert unter die Schulden fällt. Bei Leverage ${fmtMultiple(c.lev, 0)} wäre das ein Rückgang um ${equityShare}.`,
          },
          mono: true,
        },
      ],
      correct: 1,
      numeric: { value: eqDrop(down5), tolerance: 0.005 },
    },
    {
      id: 'm04-q3',
      kind: 'number',
      prompt: {
        de: `Das EBITDA der Beispielfirma wächst über ${fmtYears(c.years)} von ${mio(c.ebitda0, 0)} auf ${mio(base.ebitdaT)}. Wie viel trägt das Wachstum zur Value-Creation-Bridge bei?`,
      },
      options: [
        {
          label: { de: mio(base.ebitdaT - c.ebitda0) },
          explain: {
            de: `Nein. Das ist nur der Zuwachs des EBITDA. In der Bridge wird er mit dem Einstiegs-Multiple von ${fmtMultiple(c.mIn, 0)} bewertet.`,
          },
          mono: true,
        },
        {
          label: { de: mio(base.growth) },
          explain: {
            de: `Richtig. ${mio(base.ebitdaT - c.ebitda0)} mehr EBITDA mal ${fmtMultiple(c.mIn, 0)} ergibt ${mio(base.growth)}`,
          },
          mono: true,
        },
        {
          label: { de: mio(base.growth + base.multiple + base.delever) },
          explain: {
            de: `Nein. Das ist die ganze Wertsteigerung. Darin steckt auch die Entschuldung von ${mio(base.delever)}`,
          },
          mono: true,
        },
        {
          label: { de: mio(base.delever) },
          explain: {
            de: 'Nein. Das ist der Beitrag der Entschuldung: die Schulden, die die Firma bis zum Exit tilgt.',
          },
          mono: true,
        },
      ],
      correct: 1,
      numeric: { value: base.growth, tolerance: 0.05 },
    },
    {
      id: 'm04-q4',
      prompt: {
        de: 'Ein Buyout-Fonds verkauft seine Firma an einen anderen Private-Equity-Fonds eines anderen Hauses. Wie heisst dieser Exit?',
      },
      options: [
        {
          label: { de: 'Trade Sale' },
          explain: {
            de: 'Nein. Beim Trade Sale kauft ein strategischer Käufer, etwa ein Konkurrent oder ein Konzern.',
          },
        },
        {
          label: { de: 'Secondary Buyout' },
          explain: {
            de: 'Richtig. Beim Secondary Buyout kauft ein anderer Finanzinvestor die Firma. Im GP-Atlas ist «Techem» bei Partners Group ein Beispiel.',
          },
        },
        {
          label: { de: 'Continuation Fund' },
          explain: {
            de: 'Nein. Beim Continuation Fund kauft ein neuer Fonds desselben GP. Hier ist der Käufer ein anderes Haus.',
          },
        },
        {
          label: { de: 'Dividend Recap' },
          explain: {
            de: 'Nein. Beim Dividend Recap bleibt die Firma im Fonds. Sie nimmt neue Schulden auf und schüttet das Geld aus.',
          },
        },
      ],
      correct: 1,
    },
  ],
  checks: {
    '1': {
      id: 'm04-c1',
      prompt: { de: 'Was misst der Enterprise Value?' },
      options: [
        {
          label: { de: 'Den Wert der ganzen Firma, egal wie sie finanziert ist.' },
          explain: {
            de: 'Richtig. Der Enterprise Value ist der Preis für das operative Geschäft. Er gehört Schulden und Equity zusammen.',
          },
        },
        {
          label: { de: 'Den Wert der Aktien, also der Equity.' },
          explain: {
            de: `Nein. Die Equity ist der Enterprise Value minus die Nettoschulden. Bei der Beispielfirma macht sie nur ${equityShare} des Enterprise Value aus.`,
          },
        },
        {
          label: { de: 'Den jährlichen Gewinn vor Zinsen, Steuern und Abschreibungen.' },
          explain: {
            de: 'Nein. Das ist das EBITDA. Der Enterprise Value ist ein Vielfaches davon.',
          },
        },
      ],
      correct: 0,
    },
    '2': {
      id: 'm04-c2',
      prompt: { de: 'Was misst die Zinsdeckung?' },
      options: [
        {
          label: { de: 'Wie viele Jahresgewinne die Schulden ausmachen.' },
          explain: {
            de: 'Nein. Das ist der Leverage, Nettoschulden durch EBITDA.',
          },
        },
        {
          label: { de: 'Wie oft das EBITDA die Zinsen bezahlt.' },
          explain: {
            de: 'Richtig. Zinsdeckung ist EBITDA durch Zinsaufwand. Je kleiner sie ist, desto enger wird es für die Firma.',
          },
        },
        {
          label: { de: 'Welcher Anteil der Schulden jedes Jahr getilgt wird.' },
          explain: {
            de: 'Nein. Das ist der Schuldenabbau. Er hängt davon ab, was nach den Zinsen vom Cashflow übrig bleibt.',
          },
        },
      ],
      correct: 1,
    },
    '3': {
      id: 'm04-c3',
      kind: 'whatif',
      prompt: {
        de: `Im LBO-Labor setzt du den Exit-Multiple auf ${fmtMultiple(c.mIn - 2, 0)}, ${fmtMultiple(2, 0)} unter dem Einstieg von ${fmtMultiple(c.mIn, 0)}. Was passiert?`,
      },
      options: [
        {
          label: { de: 'Die Equity ist ganz verloren.' },
          explain: {
            de: `Nein. Wachstum und Entschuldung fangen den Rückgang auf. Aus ${mio(md.eq0, 0)} werden noch ${mio(md.eqT)}`,
          },
        },
        {
          label: {
            de: `Der Multiple-Balken wird negativ, der MOIC sinkt auf ${fmtMultiple(md.moic)}.`,
          },
          explain: {
            de: `Richtig. Der tiefere Multiple kostet ${mio(md.multiple)} auf dem Exit-EBITDA. Der Deal bleibt dank Wachstum und Entschuldung im Plus, mit einer IRR von ${fmtPct(md.irr)}.`,
          },
        },
        {
          label: { de: 'Nichts, das Wachstum gleicht den tieferen Multiple vollständig aus.' },
          explain: {
            de: `Nein. Das Wachstum bleibt gleich, aber der Multiple-Effekt kommt dazu. Der MOIC fällt von ${fmtMultiple(base.moic)} auf ${fmtMultiple(md.moic)}.`,
          },
        },
      ],
      correct: 1,
    },
    '4': {
      id: 'm04-c4',
      prompt: {
        de: 'Ein Konzern verkauft eine Sparte an einen Buyout-Fonds. Wie heisst dieser Deal?',
      },
      options: [
        {
          label: { de: 'Take-private' },
          explain: {
            de: 'Nein. Beim Take-private kauft der Fonds eine börsenkotierte Firma und nimmt sie von der Börse.',
          },
        },
        {
          label: { de: 'Carve-out' },
          explain: {
            de: 'Richtig. Die Sparte wird aus dem Konzern herausgelöst und braucht danach eigene Strukturen. Im GP-Atlas ist «Copeland» bei Blackstone ein Beispiel.',
          },
        },
        {
          label: { de: 'Buy-and-Build' },
          explain: {
            de: 'Nein. Beim Buy-and-Build kauft der Fonds zu einer Plattform weitere kleinere Firmen dazu.',
          },
        },
      ],
      correct: 1,
    },
  },
};
