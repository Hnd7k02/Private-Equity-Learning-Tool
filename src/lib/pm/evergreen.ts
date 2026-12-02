/**
 * Evergreen funds: redemption gate for one quarter (port of `gate` in
 * docs/reference/pm_reference.py) and a deterministic multi-quarter gate simulator.
 */

/** Result of `gate`: shares of NAV. */
export interface GateResult {
  /** Paid out (share of NAV). */
  paid: number;
  /** Fill rate paid / requested. */
  fill: number;
  /** Not paid, waits in the queue (share of NAV). */
  queued: number;
}

/**
 * One quarter: requests of `requestsPct` of NAV against a gate of `gatePct` of NAV.
 * Exact port of `gate`; for requests of 0 the fill rate is 1 (the Python divides by zero).
 */
export function gate(requestsPct = 0.12, gatePct = 0.05): GateResult {
  const paid = Math.min(requestsPct, gatePct);
  return { paid, fill: requestsPct > 0 ? paid / requestsPct : 1, queued: requestsPct - paid };
}

/** A value per quarter: one number for all quarters, or a list (missing entries repeat the last). */
export type PerQuarter = number | readonly number[];

/** Inputs of `simulateGate`. */
export interface GateSimParams {
  /** Number of quarters (4–8 in the UI; any integer ≥ 1 works). */
  quarters: number;
  /** New redemption requests per quarter as a share of the NAV before payouts. */
  requestsPct: PerQuarter;
  /** Gate per quarter as a share of the NAV before payouts (1 = no gate). */
  gatePct: PerQuarter;
  /** Liquidity reserve (cash) at the start as a share of the start NAV. */
  reservePct: number;
  /** NAV at the start. */
  startNav: number;
  /** Growth of the invested (non-cash) assets per quarter. */
  navGrowthPerQuarter: number;
}

/** Defaults: one reference quarter (12 % requests, 5 % gate) repeated, 10 % reserve, NAV 100. */
export const DEFAULT_GATE_SIM: Readonly<GateSimParams> = Object.freeze({
  quarters: 8,
  requestsPct: 0.12,
  gatePct: 0.05,
  reservePct: 0.1,
  startNav: 100,
  navGrowthPerQuarter: 0,
});

/** One simulated quarter. Amounts in NAV units (start NAV = 100 by default). */
export interface GateQuarter {
  /** Quarter 1..quarters. */
  q: number;
  /** NAV before payouts (after growth of the quarter). */
  navBefore: number;
  /** New requests this quarter. */
  newRequests: number;
  /** New requests plus the queue carried over. */
  requested: number;
  /** Gate amount: gatePct · navBefore. */
  cap: number;
  /** Paid out: min(requested, cap). */
  paid: number;
  /** Not paid, carried to the next quarter. */
  queued: number;
  /** paid / requested (1 if nothing was requested). */
  fill: number;
  /** Part of the payout funded from the liquidity reserve. */
  fromReserve: number;
  /** Part of the payout funded by selling assets. */
  fromSales: number;
  /** NAV after payouts. */
  nav: number;
  /** Liquidity reserve after payouts. */
  reserve: number;
}

/** Result of `simulateGate`. */
export interface GateSimResult {
  quarters: GateQuarter[];
  summary: {
    /** Sum of new requests. */
    totalRequested: number;
    /** Sum of payouts. */
    totalPaid: number;
    /** Queue after the last quarter. */
    finalQueue: number;
    /** First quarter in which assets had to be sold (reserve exhausted), null if never. */
    firstSaleQuarter: number | null;
  };
}

function valueAt(v: PerQuarter, q: number): number {
  if (typeof v === 'number') return v;
  if (v.length === 0) return 0;
  return v[Math.min(q - 1, v.length - 1)]!;
}

/**
 * Multi-quarter gate simulation. Assumptions (simple and deterministic):
 * - Each quarter the invested assets grow by navGrowthPerQuarter; the cash reserve does not.
 * - Requests are made on the NAV before payouts: new = requestsPct · navBefore; requested = new +
 *   the queue from the last quarter (queued requests keep their amount, they are not revalued).
 * - Paid = min(requested, gatePct · navBefore); the rest waits in the queue. Gate 100 % pays all.
 * - Payouts come from the reserve first, then from asset sales; the reserve is not refilled.
 * With one quarter and NAV 100 the first quarter equals `gate(requestsPct, gatePct)` · 100.
 */
export function simulateGate(params: Partial<GateSimParams> = {}): GateSimResult {
  const p: GateSimParams = { ...DEFAULT_GATE_SIM, ...params };
  let reserve = p.reservePct * p.startNav;
  let invested = p.startNav - reserve;
  let queue = 0;
  let totalRequested = 0;
  let totalPaid = 0;
  let firstSaleQuarter: number | null = null;
  const quarters: GateQuarter[] = [];
  for (let q = 1; q <= p.quarters; q++) {
    invested *= 1 + p.navGrowthPerQuarter;
    const navBefore = invested + reserve;
    const newRequests = valueAt(p.requestsPct, q) * navBefore;
    const requested = newRequests + queue;
    const cap = valueAt(p.gatePct, q) * navBefore;
    const paid = Math.min(requested, cap);
    queue = requested - paid;
    const fromReserve = Math.min(paid, reserve);
    const fromSales = paid - fromReserve;
    reserve -= fromReserve;
    invested -= fromSales;
    if (fromSales > 0 && firstSaleQuarter === null) firstSaleQuarter = q;
    totalRequested += newRequests;
    totalPaid += paid;
    quarters.push({
      q,
      navBefore,
      newRequests,
      requested,
      cap,
      paid,
      queued: queue,
      fill: requested > 0 ? paid / requested : 1,
      fromReserve,
      fromSales,
      nav: invested + reserve,
      reserve,
    });
  }
  return {
    quarters,
    summary: { totalRequested, totalPaid, finalQueue: queue, firstSaleQuarter },
  };
}

/** Inputs of `redemptionWave`. */
export interface WaveParams {
  quarters: number;
  /** Normal requests per quarter. */
  base: number;
  /** Requests during the wave. */
  peak: number;
  /** First wave quarter (1-based). */
  from: number;
  /** Last wave quarter (inclusive). */
  to: number;
}

/**
 * Request profile for the scenario «Rücknahmewelle»: `base` per quarter, `peak` from quarter
 * `from` to `to`. Default: 3 % normal, 20 % in quarters 2–3, 8 quarters.
 */
export function redemptionWave(params: Partial<WaveParams> = {}): number[] {
  const { quarters, base, peak, from, to } = {
    quarters: 8,
    base: 0.03,
    peak: 0.2,
    from: 2,
    to: 3,
    ...params,
  };
  const out: number[] = [];
  for (let q = 1; q <= quarters; q++) out.push(q >= from && q <= to ? peak : base);
  return out;
}
