/** A named number for <Num of="…" />. Values come from the calculation core, never typed in. */
export type NumKind =
  | 'money' // USD 1’000’000
  | 'mio' // USD 2.4 Mio.
  | 'mrd' // USD 1’346 Mrd.
  | 'pct' // 8.0 %
  | 'multiple' // 1.67×
  | 'year' // Jahr 4
  | 'years' // 5 Jahre
  | 'num'; // 2.5

export interface NumDef {
  value: number;
  kind: NumKind;
  /** Currency code for money kinds (default USD). */
  ccy?: string;
  /** Decimal places; defaults: money 0, mio 1, mrd 0, pct 1, multiple 2, num 2, year/years 0. */
  digits?: number;
  /** Show "+" for positive values. */
  sign?: boolean;
  /** Thousands separators (default true; false for years such as 2026). */
  group?: boolean;
  /** Short description for maintainers. */
  note?: string;
}

export type NumTable = Record<string, NumDef>;
