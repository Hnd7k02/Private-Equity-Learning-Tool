/**
 * Leveraged buyout with value-creation bridge (EBITDA growth, multiple, deleveraging).
 * Port of `lbo` in docs/reference/pm_reference.py. Amounts in USD millions.
 */
import { annualize } from './irr';

/** LBO inputs. Python names: ebitda0, m_in, lev, g, m_out, years, paydown. */
export interface LboParams {
  /** EBITDA at entry. */
  ebitda0: number;
  /** Entry multiple (EV / EBITDA). */
  mIn: number;
  /** Leverage at entry (debt / EBITDA); capped at mIn − 1 so equity is at least one EBITDA. */
  lev: number;
  /** EBITDA growth per year. */
  g: number;
  /** Exit multiple. */
  mOut: number;
  /** Holding period in years. */
  years: number;
  /** Debt repaid per year as a share of the entry debt. */
  paydown: number;
}

/** Python defaults = the example company of MASTER_PROMPT §6. */
export const DEFAULT_LBO_PARAMS: Readonly<LboParams> = Object.freeze({
  ebitda0: 20,
  mIn: 10,
  lev: 5,
  g: 0.08,
  mOut: 10,
  years: 5,
  paydown: 0.08,
});

/** Leverage above which the UI shows the warning chip «hoher Hebel: kleiner Puffer». */
export const HIGH_LEVERAGE = 6;

/** Keys of the value-creation bridge, in display order. */
export type BridgeKey = 'equityIn' | 'growth' | 'multiple' | 'delever' | 'equityOut';

/** One bar of the value-creation bridge. */
export interface BridgeStep {
  key: BridgeKey;
  value: number;
}

/** LBO result. Fields up to `irr` are the camelCase of the Python dict. */
export interface LboResult {
  /** Enterprise value at entry. */
  ev0: number;
  /** Debt at entry: min(lev, mIn − 1) · ebitda0. */
  debt0: number;
  /** Equity at entry. */
  eq0: number;
  /** EBITDA at exit. */
  ebitdaT: number;
  /** Enterprise value at exit. */
  evT: number;
  /** Debt at exit (never below 0). */
  debtT: number;
  /** Equity at exit (never below 0). */
  eqT: number;
  /** Bridge: EBITDA growth at the entry multiple. */
  growth: number;
  /** Bridge: multiple change on exit EBITDA. */
  multiple: number;
  /** Bridge: debt repaid. */
  delever: number;
  /** Equity multiple eqT / eq0. */
  moic: number;
  /** IRR = moic^(1/years) − 1 (−1 for a total loss). */
  irr: number;
  /** Bridge bars: equityIn, growth, multiple, delever, equityOut. */
  bridge: BridgeStep[];
  /** True if lev > 6. */
  leverageWarning: boolean;
  /**
   * True if EV at exit is below the debt: equity is floored at 0 and the three drivers then no
   * longer add up to equityOut.
   */
  equityWipedOut: boolean;
}

/** LBO calculation. Exact port of `lbo`; missing parameters take the defaults. */
export function lbo(params: Partial<LboParams> = {}): LboResult {
  const { ebitda0, mIn, lev, g, mOut, years, paydown } = { ...DEFAULT_LBO_PARAMS, ...params };
  const ev0 = ebitda0 * mIn;
  const debt0 = Math.min(lev, mIn - 1) * ebitda0;
  const eq0 = ev0 - debt0;
  const ebitdaT = ebitda0 * (1 + g) ** years;
  const evT = ebitdaT * mOut;
  const debtT = Math.max(debt0 * (1 - paydown * years), 0);
  const eqT = Math.max(evT - debtT, 0);
  const growth = (ebitdaT - ebitda0) * mIn;
  const multiple = (mOut - mIn) * ebitdaT;
  const delever = debt0 - debtT;
  const moic = eqT / eq0;
  return {
    ev0,
    debt0,
    eq0,
    ebitdaT,
    evT,
    debtT,
    eqT,
    growth,
    multiple,
    delever,
    moic,
    irr: annualize(moic, years),
    bridge: [
      { key: 'equityIn', value: eq0 },
      { key: 'growth', value: growth },
      { key: 'multiple', value: multiple },
      { key: 'delever', value: delever },
      { key: 'equityOut', value: eqT },
    ],
    leverageWarning: lev > HIGH_LEVERAGE,
    equityWipedOut: evT < debtT,
  };
}
