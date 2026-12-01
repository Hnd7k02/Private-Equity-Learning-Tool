/**
 * Distribution waterfall: the four tiers (return of capital, hurdle, catch-up, split), a single-deal
 * calculator and the two-deal comparison American (deal by deal) vs. European (whole fund).
 * Port of `WaterfallState`, `distribute`, `single_deal_waterfall` and `american_vs_european` in
 * docs/reference/pm_reference.py.
 */

/** Terms the waterfall tiers need. `FundParams` satisfies this interface. */
export interface WaterfallTerms {
  /** GP share of profit (carried interest), e.g. 0.2. */
  carry: number;
  /** GP share of each dollar in the catch-up tier, e.g. 1 (full catch-up), 0.5 or 0. */
  catchUp: number;
}

/** Running state of a European waterfall. All amounts in USD. */
export interface WaterfallState {
  /** Paid-in capital not yet returned to the LP. */
  unreturned: number;
  /** Accrued but unpaid hurdle (preferred return). */
  pref: number;
  /** Profit paid to the LP so far (hurdle + LP part of catch-up + LP split). */
  lpProfit: number;
  /** Carry paid to the GP so far (catch-up + split). */
  gp: number;
}

/** Amounts paid out by one call of `distribute`. */
export interface Distribution {
  lp: number;
  gp: number;
}

/** Creates a waterfall state, all fields 0 unless given. */
export function createState(init: Partial<WaterfallState> = {}): WaterfallState {
  return { unreturned: 0, pref: 0, lpProfit: 0, gp: 0, ...init };
}

/** Independent copy of a waterfall state (used for the hypothetical liquidation). */
export function copyState(s: WaterfallState): WaterfallState {
  return { unreturned: s.unreturned, pref: s.pref, lpProfit: s.lpProfit, gp: s.gp };
}

/**
 * Runs `cash` through the European waterfall and mutates `state`.
 * Tier 1 returns unreturned capital, tier 2 pays the accrued hurdle, tier 3 (only if
 * catchUp > carry) gives the GP `catchUp` of each dollar until the GP holds `carry` of all profit
 * paid so far, tier 4 splits the rest (1 − carry) / carry. The hurdle must be accrued by the
 * caller (see `simulateFund`).
 * @returns the amounts paid to LP and GP; lp + gp equals cash for cash ≥ 0
 */
export function distribute(
  state: WaterfallState,
  cash: number,
  terms: WaterfallTerms,
): Distribution {
  let lp = 0;
  let gp = 0;
  // Tier 1: return of capital
  const a = Math.min(cash, state.unreturned);
  state.unreturned -= a;
  lp += a;
  cash -= a;
  // Tier 2: hurdle
  const b = Math.min(cash, state.pref);
  state.pref -= b;
  state.lpProfit += b;
  lp += b;
  cash -= b;
  // Tier 3: catch-up until GP = carry of the whole profit paid so far
  if (cash > 0 && terms.catchUp > terms.carry) {
    const c = terms.catchUp;
    const k = terms.carry;
    const targetGap = (k / (1 - k)) * state.lpProfit - state.gp;
    if (targetGap > 0) {
      // With catch-up share c, x dollars give GP c·x and LP (1 − c)·x.
      // Goal: gp + c·x = k · (lpProfit + (1 − c)·x + gp + c·x)
      const xNeeded = (k * (state.lpProfit + state.gp) - state.gp) / (c - k);
      const x = Math.min(cash, Math.max(xNeeded, 0));
      state.gp += c * x;
      gp += c * x;
      state.lpProfit += (1 - c) * x;
      lp += (1 - c) * x;
      cash -= x;
    }
  }
  // Tier 4: split
  if (cash > 0) {
    state.lpProfit += (1 - terms.carry) * cash;
    lp += (1 - terms.carry) * cash;
    state.gp += terms.carry * cash;
    gp += terms.carry * cash;
  }
  return { lp, gp };
}

/** Result of `singleDealWaterfall`; field names are the camelCase of the Python dict. */
export interface SingleDealResult {
  /** Tier 1: return of capital. */
  roc: number;
  /** Tier 2: hurdle actually paid. */
  pref: number;
  /** Full hurdle amount paid_in · ((1 + hurdle)^years − 1). */
  prefFull: number;
  /** Tier 3: total cash flowing through the catch-up tier. */
  catchUp: number;
  /** GP part of the catch-up tier. */
  gpCatchUp: number;
  /** LP part of the catch-up tier. */
  lpCatchUp: number;
  /** Tier 4: LP part of the split. */
  lpSplit: number;
  /** Tier 4: GP part of the split. */
  gpSplit: number;
  /** LP total. */
  lp: number;
  /** GP total (carry). */
  gp: number;
  /** LP multiple on paid-in. */
  lpMoic: number;
  /** LP IRR, annualised over `years`. */
  lpIrr: number;
  /** GP share of total profit (0 if there is no profit). */
  gpShare: number;
  /** True if the proceeds cover capital plus the full hurdle. */
  hurdleMet: boolean;
}

/**
 * Waterfall for one deal: `paidIn` invested at t = 0, `paidIn · moic` received after `years`.
 * The hurdle compounds yearly. Exact port of `single_deal_waterfall`.
 */
export function singleDealWaterfall(
  paidIn: number,
  moic: number,
  years: number,
  hurdle: number,
  carry: number,
  catchUp: number,
): SingleDealResult {
  const total = paidIn * moic;
  const roc = Math.min(total, paidIn);
  let rest = total - roc;
  const prefFull = paidIn * ((1 + hurdle) ** years - 1);
  const pref = Math.min(rest, prefFull);
  rest -= pref;
  const x = catchUp > carry ? (carry * pref) / (catchUp - carry) : 0;
  const cu = Math.min(rest, x);
  rest -= cu;
  const gp3 = catchUp * cu;
  const lp3 = (1 - catchUp) * cu;
  const lp4 = (1 - carry) * rest;
  const gp4 = carry * rest;
  const lp = roc + pref + lp3 + lp4;
  const gp = gp3 + gp4;
  return {
    roc,
    pref,
    prefFull,
    catchUp: cu,
    gpCatchUp: gp3,
    lpCatchUp: lp3,
    lpSplit: lp4,
    gpSplit: gp4,
    lp,
    gp,
    lpMoic: lp / paidIn,
    lpIrr: (lp / paidIn) ** (1 / years) - 1,
    gpShare: total > paidIn ? gp / (total - paidIn) : 0,
    hurdleMet: total >= paidIn + prefFull,
  };
}

/** Parameters of the two-deal example (defaults = Python reference). */
export interface TwoDealParams {
  /** Deal A: invested at t = 0. */
  aIn: number;
  /** Deal A: exit proceeds. */
  aOut: number;
  /** Deal A: exit year (Python `a_t`). */
  aYear: number;
  /** Deal B: invested at t = 0. */
  bIn: number;
  /** Deal B: exit proceeds. */
  bOut: number;
  /** Deal B: exit year (Python `b_t`). */
  bYear: number;
  hurdle: number;
  carry: number;
  catchUp: number;
}

/** Python defaults: A 500'000 → 1'000'000 in year 2, B 500'000 → 300'000 in year 5. */
export const TWO_DEAL_DEFAULTS: Readonly<TwoDealParams> = Object.freeze({
  aIn: 500_000,
  aOut: 1_000_000,
  aYear: 2,
  bIn: 500_000,
  bOut: 300_000,
  bYear: 5,
  hurdle: 0.08,
  carry: 0.2,
  catchUp: 1,
});

/** Result of `americanVsEuropean`. */
export interface AmericanVsEuropeanResult {
  /** American: carry paid on deal A at its exit (year `aYear`). */
  americanGpYear2: number;
  /** Fund profit over both deals (may be negative). */
  fundProfit: number;
  /** Carry the GP may keep over the whole fund: max(0, carry · fundProfit). */
  allowed: number;
  /** Carry the GP must return at the end: max(0, americanGpYear2 − allowed). */
  clawback: number;
  /** European: total carry. */
  europeanGp: number;
  /** European: carry by year (only years with carry > 0). */
  europeanGpByYear: Record<number, number>;
  /** European: total profit paid to the LP (hurdle + split). */
  europeanPrefPaid: number;
}

/**
 * American (deal by deal) vs. European (whole fund) waterfall for two deals, both invested at
 * t = 0. Port of `american_vs_european` with overridable parameters.
 * Interpretation for overrides: the European loop runs to max(aYear, bYear) and pays both deals
 * in the same year if their exit years coincide (the Python fixes aYear < bYear; identical there).
 */
export function americanVsEuropean(params: Partial<TwoDealParams> = {}): AmericanVsEuropeanResult {
  const p: TwoDealParams = { ...TWO_DEAL_DEFAULTS, ...params };
  const terms: WaterfallTerms = { carry: p.carry, catchUp: p.catchUp };
  const a = singleDealWaterfall(p.aIn, p.aOut / p.aIn, p.aYear, p.hurdle, p.carry, p.catchUp);
  const americanGpYear2 = a.gp;
  const fundProfit = p.aOut + p.bOut - (p.aIn + p.bIn);
  const allowed = Math.max(0, p.carry * fundProfit);
  const clawback = Math.max(0, americanGpYear2 - allowed);
  const st = createState({ unreturned: p.aIn + p.bIn });
  const europeanGpByYear: Record<number, number> = {};
  let europeanGp = 0;
  const lastYear = Math.max(p.aYear, p.bYear);
  for (let t = 1; t <= lastYear; t++) {
    st.pref += (st.unreturned + st.pref) * p.hurdle;
    const cash = (t === p.aYear ? p.aOut : 0) + (t === p.bYear ? p.bOut : 0);
    const { gp } = distribute(st, cash, terms);
    if (gp > 0) {
      europeanGpByYear[t] = gp;
      europeanGp += gp;
    }
  }
  return {
    americanGpYear2,
    fundProfit,
    allowed,
    clawback,
    europeanGp,
    europeanGpByYear,
    europeanPrefPaid: st.lpProfit,
  };
}
