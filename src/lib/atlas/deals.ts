/**
 * Anchor deals and cross links (§9 Profil, Querverweise): deal year for the small timeline,
 * status tone for the chips, and the deal types a house is known for, each linked to the module
 * section that explains it (Carve-out, Take-private, Buy-and-Build → 04 section 4; Continuation
 * Fund / GP-led → 09 section 2; Evergreen → 09 section 3; Infrastruktur → 07 section 3;
 * Credit → 08 section 1).
 */
import type { Deal, DealStatus, Gp } from '@/data/gp/types';
import type { SectionKey } from '@/i18n/routes';

/**
 * A four-digit year 18xx to 20xx as a whole word. The character before it is part of the match
 * (group 1 is the year): \b is not a mail-safe escape for the offline file and a lookbehind
 * fails in older WebKit (D-48).
 */
const YEAR = /(?:^|[^\w])((?:18|19|20)\d{2})(?![\w])/;
const YEARS = new RegExp(YEAR.source, 'g');

/** First four-digit year in the deal text, or null ("Buyout Betreuung; Börsengang 2024" → 2024). */
export function dealYear(d: Pick<Deal, 'y'>): number | null {
  const m = YEAR.exec(d.y);
  return m ? Number(m[1]) : null;
}

/** Deal text without the leading year ("2007, Buyout — …" → "Buyout — …"). */
export function dealText(d: Pick<Deal, 'y'>): string {
  return d.y.replace(/^\s*(18|19|20)\d{2}\s*[,\u00b7:\u2013-]\s*/, '');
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

export interface DealSpan {
  /** Entry year (null when the text only names the exit). */
  from: number | null;
  /** Exit or listing year (only for sold or listed deals, after the entry). */
  to: number | null;
  kind: 'span' | 'entry' | 'exit-only' | 'none';
}

const EXIT_WORD = /(b\u00f6rsengang|verkauf|teilverkauf|exit|ipo)/i;

/**
 * Holding period of an anchor deal from its year text: all four-digit years; the first is the
 * entry, unless the text names only one year and that year belongs to the exit («Buyout
 * Betreuung; Börsengang 2024», «2022, Verkauf an Nucor»); the last is the exit when the deal is
 * sold or listed. «2016/17» counts as 2016.
 */
export function dealSpan(d: Pick<Deal, 'y' | 's'>): DealSpan {
  const years = [...d.y.matchAll(YEARS)].map((m) => Number(m[1]));
  if (!years.length) return { from: null, to: null, kind: 'none' };
  const exited = d.s === 'EXITED' || d.s === 'IPO';
  if (years.length === 1) {
    const y = years[0]!;
    const ym = YEAR.exec(d.y)!;
    const i = ym.index + ym[0].length - 4;
    const before = d.y.slice(Math.max(0, i - 16), i);
    const after = d.y.slice(i + 4, i + 20);
    if (
      exited &&
      (EXIT_WORD.test(before) || /^\s*[,;:]?\s*(verkauf|b\u00f6rsengang|exit|ipo)/i.test(after))
    )
      return { from: null, to: y, kind: 'exit-only' };
    return { from: y, to: null, kind: 'entry' };
  }
  const from = years[0]!;
  const last = years[years.length - 1]!;
  if (exited && last > from) return { from, to: last, kind: 'span' };
  return { from, to: null, kind: 'entry' };
}

export interface Lane<T> {
  item: T;
  lane: number;
}

/**
 * Greedy interval packing for the deal timeline: items sorted by start go into the first lane
 * whose last item ends at least `gap` px before this one starts. Labels never overlap.
 */
export function packLanes<T>(
  items: readonly T[],
  extent: (t: T) => { x0: number; x1: number },
  gap = 12,
): Lane<T>[] {
  const ends: number[] = [];
  return [...items]
    .map((item, i) => ({ item, i, e: extent(item) }))
    .sort((a, b) => a.e.x0 - b.e.x0 || a.i - b.i)
    .map(({ item, e }) => {
      let lane = ends.findIndex((end) => end + gap <= e.x0);
      if (lane < 0) {
        lane = ends.length;
        ends.push(e.x1);
      } else ends[lane] = e.x1;
      return { item, lane };
    });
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
    re: /buy-and-build|plattform-aufbau|zuk\u00e4ufe|add-on/i,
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
