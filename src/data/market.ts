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

/**
 * One source and one date for all segments: Preqin, Future of Alternatives 2029 (AuM at the end of
 * 2023). Private Equity without Venture Capital; hedge funds and natural resources are not part of
 * the treemap. Newer Preqin totals (e.g. over USD 18’000 Mrd. in September 2025) exist, but no
 * public breakdown by asset class from the same source and date (docs/research/RESEARCH_NOTES.md).
 */
export const MARKET_SEGMENTS: MarketSegment[] = [
  {
    id: 'private-equity',
    label: 'Private Equity',
    usdBn: 5800,
    asOf: '2023-12',
    sourceId: 'preqin-foa-2029',
    note: 'Ohne Venture Capital, das Preqin separat ausweist',
  },
  {
    id: 'venture-capital',
    label: 'Venture Capital',
    usdBn: 1850,
    asOf: '2023-12',
    sourceId: 'preqin-foa-2029',
  },
  {
    id: 'real-estate',
    label: 'Real Estate',
    usdBn: 1610,
    asOf: '2023-12',
    sourceId: 'preqin-foa-2029',
    note: 'Private (unkotierte) Immobilienfonds',
  },
  {
    id: 'private-debt',
    label: 'Private Debt',
    usdBn: 1500,
    asOf: '2023-12',
    sourceId: 'preqin-foa-2029',
  },
  {
    id: 'infrastructure',
    label: 'Infrastruktur',
    usdBn: 1270,
    asOf: '2023-12',
    sourceId: 'preqin-foa-2029',
    note: 'Unkotierte Infrastrukturfonds',
  },
];
export const MARKET_META: MarketMeta | null = {
  label:
    'Private-Markets-AuM weltweit nach Anlageklasse (Preqin, Ende 2023, ohne Hedge Funds und Natural Resources)',
  asOf: '2023-12',
  sourceId: 'preqin-foa-2029',
};
