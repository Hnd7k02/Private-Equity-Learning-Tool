export type GlossaryCategory =
  | 'Struktur'
  | 'Cashflows'
  | 'Rendite'
  | 'Deals'
  | 'Credit'
  | 'Real Assets'
  | 'Zugang'
  | 'Portfolio'
  | 'Regulierung';

export const GLOSSARY_CATEGORIES: GlossaryCategory[] = [
  'Struktur',
  'Cashflows',
  'Rendite',
  'Deals',
  'Credit',
  'Real Assets',
  'Zugang',
  'Portfolio',
  'Regulierung',
];

export interface GlossaryEntry {
  /** Kebab-case id, also the anchor on the glossary page (#term-{id}). */
  id: string;
  /** Term as used in the text, e.g. «Capital Call». */
  term: string;
  /** English term. */
  en: string;
  cat: GlossaryCategory;
  /** Definition, 1–2 sentences. */
  def: string;
  /** Example. */
  ex?: string;
  /** Related entries (ids). */
  see?: string[];
  /** Regex source for automatic linking in section texts; omit to link the term literally. */
  re?: string;
  /** Case-sensitive regex. */
  cs?: boolean;
  /** Priority when two terms overlap (higher wins). */
  prio?: number;
  /** Module slug where the term is taught. */
  module?: string;
}
