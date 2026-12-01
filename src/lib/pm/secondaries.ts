/**
 * Secondaries: return when buying a fund stake at a discount to NAV.
 * Port of `secondary_discount` in docs/reference/pm_reference.py.
 */

/** Result of `secondaryDiscount`. */
export interface SecondaryResult {
  /** Proceeds per 1 of NAV bought: (1 + navGrowth)^years. */
  proceeds: number;
  /** proceeds / pricePct. */
  moic: number;
  /** IRR when bought at pricePct of NAV. */
  irr: number;
  /** IRR when bought at NAV (price 100 %). */
  irrAtPar: number;
}

/**
 * Buys 1 of NAV at `pricePct` (0.85 = 15 % discount); the NAV grows at `navGrowth` per year and
 * is realised after `years`.
 */
export function secondaryDiscount(pricePct = 0.85, navGrowth = 0.08, years = 3): SecondaryResult {
  const proceeds = (1 + navGrowth) ** years;
  const moic = proceeds / pricePct;
  return {
    proceeds,
    moic,
    irr: moic ** (1 / years) - 1,
    irrAtPar: (proceeds / 1.0) ** (1 / years) - 1,
  };
}
