/**
 * Module registry: slugs, families, titles, sections and labs (docs/MASTER_PROMPT.md §5, §10).
 * Ten modules in four families (DECISIONS D-03); four sections plus a quiz each.
 */
import type { L10n } from '@/i18n/types';

export type Family = 'mechanik' | 'rendite' | 'strategien' | 'praxis';

export interface SectionDef {
  /** Full section title (H2 on the section page). */
  title: L10n;
  /** Short label for steppers and progress lists. */
  short: L10n;
  /** One-sentence teaser. */
  teaser: L10n;
}

export interface ModuleDef {
  slug: string;
  /** Two-digit number, e.g. "05". */
  n: string;
  family: Family;
  minutes: number;
  /** Short title (learning path station, breadcrumb). */
  title: L10n;
  /** Long title (H1 in the module header). */
  headline: L10n;
  /** Lead under the H1. */
  lead: L10n;
  /** Lab id from src/data/labs.ts, if the module has one. */
  lab?: string;
  /** What you can try in this module (learning path preview, dark box). */
  interactive: L10n;
  sections: [SectionDef, SectionDef, SectionDef, SectionDef];
}

export const FAMILIES: Record<Family, { label: L10n; modules: string[] }> = {
  mechanik: { label: { de: 'Mechanik', en: 'Mechanics' }, modules: ['01', '02', '03'] },
  rendite: { label: { de: 'Rendite', en: 'Returns' }, modules: ['04', '05', '06'] },
  strategien: { label: { de: 'Strategien', en: 'Strategies' }, modules: ['07', '08', '09'] },
  praxis: { label: { de: 'Praxis', en: 'Practice' }, modules: ['10'] },
};

export const FAMILY_ORDER: Family[] = ['mechanik', 'rendite', 'strategien', 'praxis'];

const s = (title: string, short: string, teaser: string): SectionDef => ({
  title: { de: title },
  short: { de: short },
  teaser: { de: teaser },
});

export const MODULES: ModuleDef[] = [
  {
    slug: '01-landkarte',
    interactive: { de: 'Landkarte der Anlageklassen' },
    n: '01',
    family: 'mechanik',
    minutes: 10,
    title: { de: 'Landkarte' },
    headline: { de: 'Landkarte: Was ist privat?' },
    lead: {
      de: 'Private Equity, Private Credit, Infrastruktur und Real Estate: was zu Private Markets gehört und warum das Geld dort jahrelang gebunden ist.',
    },
    sections: [
      s(
        'Public vs. Private',
        'Public vs. Private',
        'Firma an der Börse oder in privater Hand: was Investoren gewinnen und was sie aufgeben.',
      ),
      s(
        'Die Anlageklassen',
        'Anlageklassen',
        'Equity oder Debt, Unternehmen oder Sachwerte: die Karte der Private Markets.',
      ),
      s(
        'Der Vergleich zum Umschalten',
        'Vergleich',
        'Liquidität, Bewertung, Information, Gebühren, Zugang, Mindestbeträge und Kontrolle im Vergleich.',
      ),
      s(
        'Der Markt heute',
        'Markt heute',
        'Wie gross der Markt ist, wie viel Dry Powder wartet und warum Privatanleger dazukommen.',
      ),
    ],
  },
  {
    slug: '02-fondsstruktur',
    interactive: { de: 'Struktur-Schema' },
    n: '02',
    family: 'mechanik',
    minutes: 15,
    title: { de: 'Fondsstruktur' },
    headline: { de: 'Fondsstruktur: Wer macht was?' },
    lead: {
      de: 'GP, LP, Management Company und Fondsvertrag: wie ein Private-Equity-Fonds gebaut ist und wie das Geld darin fliesst.',
    },
    lab: 'fondsstruktur',
    sections: [
      s(
        'GP und LP',
        'GP und LP',
        'Die Rollen in einer Limited Partnership und wer am Ende entscheidet.',
      ),
      s(
        'Der Fondsvertrag',
        'Fondsvertrag',
        'Laufzeit, Fee, Carry, Hurdle und die Klauseln, die Investoren schützen.',
      ),
      s(
        'Zusage, Abruf, Dry Powder',
        'Zusage und Abruf',
        'Warum deine Zusage nicht sofort investiert wird und was ein Capital Call ist.',
      ),
      s(
        'Vehikel und Fundraising',
        'Vehikel',
        'Closed-End, Evergreen, Feeder, Co-Invest: wie ein Fonds Geld einsammelt.',
      ),
    ],
  },
  {
    slug: '03-j-kurve',
    interactive: { de: 'Fund-Zeitraffer und J-Kurven-Labor' },
    n: '03',
    family: 'mechanik',
    minutes: 15,
    title: { de: 'J-Kurve' },
    headline: { de: 'J-Kurve: Erst runter, dann rauf' },
    lead: {
      de: 'Warum ein guter Fonds in den ersten Jahren im Minus liegt und wann sich das dreht. Mit dem Fund-Zeitraffer und dem J-Kurven-Labor.',
    },
    lab: 'j-kurve',
    sections: [
      s(
        'Der Fonds im Zeitraffer',
        'Zeitraffer',
        'Zwölf Fondsjahre in zehn Sekunden: Abrufe, Tiefpunkt, Exits, Bilanz.',
      ),
      s(
        'Calls, Distributions, NAV',
        'Cashflows',
        'Das Cashflow-Profil, der kumulierte Netto-Cashflow, Tiefpunkt und Break-even.',
      ),
      s(
        'Das Yale-Modell im Labor',
        'Labor',
        'Abruf, Ausschüttung und NAV als Formeln, zum Verstellen.',
      ),
      s(
        'Vintage-Jahre',
        'Vintage',
        'Warum Jahrgänge nicht vergleichbar sind und frühe IRRs wenig sagen.',
      ),
    ],
  },
  {
    slug: '04-buyout-lbo',
    interactive: { de: 'LBO-Labor' },
    n: '04',
    family: 'rendite',
    minutes: 20,
    title: { de: 'Buyout & LBO' },
    headline: { de: 'Buyout & LBO: Woher die Rendite kommt' },
    lead: {
      de: 'Kaufpreis, Hebel und die drei Werttreiber eines Buyouts: Wachstum, Multiple und Entschuldung.',
    },
    lab: 'lbo',
    sections: [
      s(
        'Der Kaufpreis',
        'Kaufpreis',
        'Enterprise Value, EBITDA und Multiple: vom Firmenwert zum Eigenkapital.',
      ),
      s(
        'Leverage',
        'Leverage',
        'Warum Schulden die Eigenkapitalrendite heben und den Puffer senken.',
      ),
      s('Die Value-Creation-Bridge', 'Bridge', 'Wachstum, Multiple, Entschuldung im LBO-Labor.'),
      s(
        'Deal-Arten und Exits',
        'Deals und Exits',
        'Carve-out, Take-private, Buy-and-Build und die Wege hinaus.',
      ),
    ],
  },
  {
    slug: '05-waterfall',
    interactive: { de: 'Waterfall-Rechner' },
    n: '05',
    family: 'rendite',
    minutes: 15,
    title: { de: 'Waterfall' },
    headline: { de: 'Waterfall: Wer bekommt was?' },
    lead: {
      de: 'Beim Exit fliesst das Geld durch vier Stufen. Erst wenn die Investoren ihr Kapital plus Hurdle zurückhaben, verdient der GP mit.',
    },
    lab: 'waterfall',
    sections: [
      s('Wer bekommt was', 'Intuition', 'Gebühren und Carry: wie der GP verdient.'),
      s('Die vier Stufen', 'Mechanik', 'Kapital, Hurdle, Catch-up, Split.'),
      s('Rechnen im Labor', 'Rechnen', 'Der Waterfall-Rechner: Stufe für Stufe.'),
      s(
        'European vs. American',
        'In der Praxis',
        'Deal für Deal oder ganzer Fonds, Clawback und die Brücke von brutto zu netto.',
      ),
    ],
  },
  {
    slug: '06-kennzahlen',
    interactive: { de: 'Kennzahlen-Labor' },
    n: '06',
    family: 'rendite',
    minutes: 20,
    title: { de: 'Kennzahlen' },
    headline: { de: 'Kennzahlen: IRR, TVPI, PME' },
    lead: {
      de: 'Wie man die Rendite eines Fonds misst und warum eine einzige Zahl nie reicht.',
    },
    lab: 'kennzahlen',
    sections: [
      s(
        'IRR vs. Multiple',
        'IRR vs. Multiple',
        'Zeit oder Geld: was die zwei wichtigsten Kennzahlen messen.',
      ),
      s(
        'DPI, RVPI, TVPI',
        'DPI · RVPI · TVPI',
        'Realisiert und unrealisiert im Verlauf des Beispielfonds.',
      ),
      s('PME: der faire Vergleich', 'PME', 'Wie man einen Fonds mit einem Index vergleicht.'),
      s(
        'Kennzahlen in der Praxis',
        'In der Praxis',
        'Quartile, Streuung, Persistenz und IRR-Kosmetik.',
      ),
    ],
  },
  {
    slug: '07-spektrum',
    interactive: { de: 'Risiko-Rendite-Karte' },
    n: '07',
    family: 'strategien',
    minutes: 15,
    title: { de: 'Spektrum' },
    headline: { de: 'Spektrum: Von Venture bis Infrastruktur' },
    lead: {
      de: 'Venture, Growth, Buyout, Infrastruktur und Real Estate: was die Strategien unterscheidet und wo sie auf der Risiko-Rendite-Karte liegen.',
    },
    lab: 'risiko-rendite',
    sections: [
      s(
        'Venture und Growth',
        'Venture und Growth',
        'Finanzierungsrunden, Potenzgesetz und Minderheitsbeteiligungen.',
      ),
      s('Buyout im Vergleich', 'Buyout', 'Kontrolle, Hebel und Grössensegmente.'),
      s(
        'Infrastruktur',
        'Infrastruktur',
        'Von Core bis Opportunistic: Konzessionen, Regulierung, Inflation.',
      ),
      s(
        'Real Estate und die Karte',
        'Real Estate',
        'Core bis Opportunistic und die Risiko-Rendite-Karte im Labor.',
      ),
    ],
  },
  {
    slug: '08-private-credit',
    interactive: { de: 'Kapitalstruktur-Stack' },
    n: '08',
    family: 'strategien',
    minutes: 15,
    title: { de: 'Private Credit' },
    headline: { de: 'Private Credit: Kredite ohne Bank' },
    lead: {
      de: 'Direct Lending, Unitranche, Mezzanine: wer zuerst bezahlt wird, wer zuerst verliert und was am Ende übrig bleibt.',
    },
    lab: 'kapitalstruktur',
    sections: [
      s(
        'Kredite ohne Bank',
        'Direct Lending',
        'Was Direct Lending ist und warum der Markt gewachsen ist.',
      ),
      s(
        'Die Kapitalstruktur',
        'Kapitalstruktur',
        'Von Senior Secured bis Equity: die Rangfolge im Labor.',
      ),
      s('Rendite rechnen', 'Rendite', 'Basiszins, Spread, Fees und erwarteter Verlust.'),
      s(
        'Covenants und Ausfälle',
        'Covenants',
        'Maintenance, Cov-lite, PIK und was bei Problemen passiert.',
      ),
    ],
  },
  {
    slug: '09-secondaries-evergreen',
    interactive: { de: 'Gate-Simulator und Secondary-Rechner' },
    n: '09',
    family: 'strategien',
    minutes: 15,
    title: { de: 'Secondaries & Evergreen' },
    headline: { de: 'Secondaries, Co-Invest & Evergreen' },
    lead: {
      de: 'Fondsanteile mit Abschlag kaufen, Continuation Funds verstehen und sehen, warum ein Evergreen-Fonds nicht jederzeit liquide ist.',
    },
    lab: 'evergreen',
    sections: [
      s(
        'LP-led Secondaries',
        'LP-led',
        'Fondsanteile mit Abschlag auf den NAV kaufen: der Secondary-Rechner.',
      ),
      s(
        'GP-led und Co-Invest',
        'GP-led',
        'Continuation Funds, Interessenkonflikte und Co-Investments.',
      ),
      s(
        'Evergreen und Gates',
        'Evergreen',
        'Zeichnung zum NAV, begrenzte Rücknahmen: der Gate-Simulator.',
      ),
      s(
        'Regulierung und Praxis',
        'In der Praxis',
        'ELTIF, LTAF, US-Vehikel, L-QIF und die Risiken.',
      ),
    ],
  },
  {
    slug: '10-portfolio',
    interactive: { de: 'Pacing-Planer' },
    n: '10',
    family: 'praxis',
    minutes: 15,
    title: { de: 'Portfolio' },
    headline: { de: 'Portfolio: Private Markets richtig dosieren' },
    lead: {
      de: 'Allokation, Commitment Pacing und Due Diligence: wie man ein Programm aufbaut, das die Zielquote trifft.',
    },
    lab: 'pacing',
    sections: [
      s('Allokation', 'Allokation', 'Rolle im Portfolio, Illiquiditätsbudget und typische Quoten.'),
      s('Commitment Pacing', 'Pacing', 'Overcommitment und Jahrgangsstreuung im Pacing-Planer.'),
      s('Risiken', 'Risiken', 'Illiquidität, Bewertung, Denominator-Effekt, Manager-Streuung.'),
      s('Due Diligence', 'Due Diligence', 'Ein Fonds in zehn Fragen: die Checkliste.'),
    ],
  },
];

export const MODULE_SLUGS = MODULES.map((m) => m.slug);

export function getModule(slug: string): ModuleDef {
  const m = MODULES.find((x) => x.slug === slug);
  if (!m) throw new Error(`Unknown module: ${slug}`);
  return m;
}

export function moduleIndex(slug: string): number {
  return MODULES.findIndex((m) => m.slug === slug);
}

/** 10 modules × (4 sections + 1 quiz) = 50 progress units (§5). */
export const PROGRESS_UNITS = MODULES.length * 5;

export const TOTAL_MINUTES = MODULES.reduce((a, m) => a + m.minutes, 0);
