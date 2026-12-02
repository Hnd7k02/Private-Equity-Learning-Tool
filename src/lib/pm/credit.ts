/**
 * Private credit: loss distribution in the capital stack, coupon, expected loss, a simple net
 * yield and the unitranche blended coupon. Port of `capital_stack_loss`, `coupon` and
 * `expected_loss` in docs/reference/pm_reference.py plus UI helpers.
 */

/** A tranche of the capital stack: name and size as a share of EV, from top (senior) down. */
export type Tranche = readonly [name: string, size: number];

/** Reference stack: Senior 40 %, Mezzanine 20 %, Equity 40 %. */
export const DEFAULT_TRANCHES: readonly Tranche[] = Object.freeze([
  ['Senior', 0.4],
  ['Mezzanine', 0.2],
  ['Equity', 0.4],
] as const);

/**
 * Loss share per tranche when EV falls by `evDrop` (share of EV). The loss eats from the last
 * tranche (equity) upward. A tranche of size 0 reports 0 (the Python would divide by zero).
 * @returns record name → loss as a share of that tranche (0..1)
 */
export function capitalStackLoss(
  evDrop: number,
  tranches: readonly Tranche[] = DEFAULT_TRANCHES,
): Record<string, number> {
  let loss = evDrop;
  const out: Record<string, number> = {};
  for (let i = tranches.length - 1; i >= 0; i--) {
    const [name, size] = tranches[i]!;
    const hit = Math.min(loss, size);
    out[name] = size !== 0 ? hit / size : 0;
    loss -= hit;
  }
  return out;
}

/** Floating coupon = base rate + spread. */
export function coupon(base = 0.0375, spread = 0.0525): number {
  return base + spread;
}

/** Expected loss per year = probability of default × loss given default. */
export function expectedLoss(pd = 0.02, lgd = 0.4): number {
  return pd * lgd;
}

/** Inputs of `netYield`. */
export interface NetYieldParams {
  base: number;
  spread: number;
  /** Upfront fee (OID) as a share of the loan. */
  upfrontFee: number;
  /** Years over which the fee is spread. */
  years: number;
  pd: number;
  lgd: number;
}

/**
 * Simple approximation of the yearly loss-adjusted yield:
 * coupon + upfrontFee / years − pd · lgd (no compounding, no prepayment, linear fee amortisation).
 */
export function netYield(p: NetYieldParams): number {
  return coupon(p.base, p.spread) + p.upfrontFee / p.years - expectedLoss(p.pd, p.lgd);
}

/** A loan layer for the unitranche blend. */
export interface Layer {
  /** Size (any unit, e.g. share of EV). */
  size: number;
  /** Coupon of the layer. */
  coupon: number;
}

/**
 * Blended coupon of a unitranche replacing senior and mezzanine: average of both coupons
 * weighted by size. Returns 0 if both sizes are 0.
 */
export function unitrancheCoupon(senior: Layer, mezz: Layer): number {
  const total = senior.size + mezz.size;
  return total > 0 ? (senior.size * senior.coupon + mezz.size * mezz.coupon) / total : 0;
}
