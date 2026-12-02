/**
 * Sourced facts of module 08 (Private Credit) for <Fact id="m08.…" />. Market size, forecast,
 * fundraising and the role of PE sponsors are in research.ts (source list markt.md); the facts
 * here name sources in src/content/sources/m08.md.
 */
import type { FactTable } from './types';

export const facts: FactTable = {
  /** Origin of the market: the niche between bank loans and capital markets. */
  'm08.creditNiche': {
    de: 'für Geschäftsbanken zu riskant oder zu gross und für den Kapitalmarkt zu klein sind',
    source: 'imf-gfsr-2024-04-ch2-execsum',
    asOf: '2024-04',
  },
  /** Banks pull back from lending to middle-market firms. */
  'm08.bankRetreat': {
    de: 'offenbar weniger bereit, mittelgrossen Firmen Kredit zu geben',
    source: 'imf-gfsr-2024-04-ch2-execsum',
    asOf: '2024-04',
  },
};
