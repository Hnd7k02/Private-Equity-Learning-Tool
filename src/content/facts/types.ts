/**
 * A sourced fact for <Fact id="…" />: the display text (de, en prepared) and the source id,
 * a "## id" heading in src/content/sources.md or src/content/sources/*.md.
 */
export interface FactDef {
  de: string;
  en?: string;
  source: string;
  /** Date the fact refers to (ISO or year), shown in the tooltip. */
  asOf?: string;
}
export type FactTable = Record<string, FactDef>;
