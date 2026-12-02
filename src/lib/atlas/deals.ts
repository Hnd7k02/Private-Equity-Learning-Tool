/**
 * Anchor deals and cross links (§9 Profil, Querverweise): deal year for the small timeline,
 * status tone for the chips, and the deal types a house is known for, each linked to the module
 * section that explains it (Carve-out, Take-private, Buy-and-Build → 04 section 4; Continuation
 * Fund / GP-led → 09 section 2; Evergreen → 09 section 3; Infrastruktur → 07 section 3;
 * Credit → 08 section 1).
 */
import type { Deal, DealStatus, Gp } from '@/data/gp/types';
import type { SectionKey } from '@/i18n/routes';

/** First four-digit year in the deal text, or null ("Buyout Betreuung; Börsengang 2024" → 2024). */
export function dealYear(d: Pick<Deal, 'y'>): number | null {
  const m = /\b(18|19|20)\d{2}\b/.exec(d.y);
  return m ? Number(m[0]) : null;
}

/** Deal text without the leading year ("2007, Buyout — …" → "Buyout — …"). */
export function dealText(d: Pick<Deal, 'y'>): string {
  return d.y.replace(/^\s*(18|19|20)\d{2}\s*[,·:–-]\s*/, '');
}

/** Timeline order: by year, deals without a year at the end; stable otherwise. */
export function dealTimeline(deals: readonly Deal[]): Deal[] {
  return deals
    .map((d, i) => ({ d, i, y: dealYear(d) }))
    .sort((a, b) => {
      if (a.y === null && b.y === null) return a.i - b.i;
      if (a.y === null) return 1;
      if (b.y === null) return -1;
      return a.y - b.y || a.i - b.i;
    })
    .map((x) => x.d);
}

export type StatusTone = 'good' | 'neutral' | 'blue' | 'warn';

export const STATUS_TONE: Record<DealStatus, StatusTone> = {
  EXITED: 'good',
  CLOSED: 'neutral',
  IPO: 'blue',
  ANNOUNCED: 'warn',
  ACQUIRED: 'neutral',
};

export type DealType =
  'carveout' | 'takeprivate' | 'buyandbuild' | 'continuation' | 'evergreen' | 'infra' | 'credit';

export interface CrossLink {
  type: DealType;
  slug: string;
  section: SectionKey;
}

const PATTERNS: Array<{ type: DealType; re: RegExp; slug: string; section: SectionKey }> = [
  { type: 'carveout', re: /carve-?out/i, slug: '04-buyout-lbo', section: '4' },
  { type: 'takeprivate', re: /take-?private/i, slug: '04-buyout-lbo', section: '4' },
  {
    type: 'buyandbuild',
    re: /buy-and-build|plattform-aufbau|zukäufe|add-on/i,
    slug: '04-buyout-lbo',
    section: '4',
  },
  {
    type: 'continuation',
    re: /continuation|gp-led|secondaries/i,
    slug: '09-secondaries-evergreen',
    section: '2',
  },
  { type: 'evergreen', re: /evergreen/i, slug: '09-secondaries-evergreen', section: '3' },
  { type: 'infra', re: /infrastruktur|infrastructure/i, slug: '07-spektrum', section: '3' },
  { type: 'credit', re: /credit|kredit/i, slug: '08-private-credit', section: '1' },
];

/** Searchable text of a house: deals, fields and strategies. */
export function houseText(g: Pick<Gp, 'deals' | 'fields'>): string {
  return [
    ...g.deals.map((d) => `${d.n} ${d.y}`),
    ...Object.values(g.fields).filter((v): v is string => typeof v === 'string'),
  ].join(' \n ');
}

/** Deal types a house shows in its data, in a fixed order, each with its module section. */
export function crossLinks(g: Pick<Gp, 'deals' | 'fields'>): CrossLink[] {
  const text = houseText(g);
  return PATTERNS.filter((p) => p.re.test(text)).map(({ type, slug, section }) => ({
    type,
    slug,
    section,
  }));
}

/** Deal types mentioned in one deal (for chips in the timeline). */
export function dealTypes(d: Pick<Deal, 'y'>): DealType[] {
  return PATTERNS.filter((p) => p.re.test(d.y)).map((p) => p.type);
}
