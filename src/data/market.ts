/**
 * Market size of private markets by asset class (module 01, treemap in §8.12). Only sourced
 * figures: every segment names a source id from src/content/sources*.md and a date. Filled by the
 * research task (T-508 / P4); an empty list shows the treemap's «Quelle folgt» state.
 */
export interface MarketSegment {
  id: string;
  /** Label, e.g. «Private Equity». */
  label: string;
  /** Assets under management in USD bn. */
  usdBn: number;
  /** ISO date or year-month the figure refers to. */
  asOf: string;
  /** Source id (## heading in src/content/sources.md or src/content/sources/*.md). */
  sourceId: string;
  /** Optional note (definition differences between sources). */
  note?: string;
}

export interface MarketMeta {
  /** What the total means (e.g. «Private Markets AuM weltweit»). */
  label: string;
  asOf: string;
  sourceId: string;
}

export const MARKET_SEGMENTS: MarketSegment[] = [];
export const MARKET_META: MarketMeta | null = null;
