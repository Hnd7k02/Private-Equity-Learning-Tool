/**
 * Net present value, internal rate of return and annualisation.
 * Port of `npv` and `irr` in docs/reference/pm_reference.py (the specification).
 * Convention: cfs[t] is the cash flow at the end of year t, t = 0..n.
 */

/**
 * Net present value of yearly cash flows at `rate`.
 * @param rate yearly discount rate as a decimal (0.08 = 8 %)
 * @param cfs cash flows, index = year
 */
export function npv(rate: number, cfs: readonly number[]): number {
  let sum = 0;
  for (let t = 0; t < cfs.length; t++) sum += cfs[t]! / (1 + rate) ** t;
  return sum;
}

/**
 * Internal rate of return by bisection on [lo, hi], exactly as the Python reference:
 * 300 halvings, returns `lo` if npv(lo) is exactly zero (e.g. all-zero flows) and `null` when
 * npv(lo) and npv(hi) have the same sign (no sign change, so no root in the bracket).
 */
export function irr(cfs: readonly number[], lo = -0.99, hi = 10): number | null {
  let fLo = npv(lo, cfs);
  const fHi = npv(hi, cfs);
  if (fLo === 0) return lo;
  if (fLo * fHi > 0) return null;
  for (let i = 0; i < 300; i++) {
    const mid = (lo + hi) / 2;
    const fMid = npv(mid, cfs);
    if (fLo * fMid <= 0) {
      hi = mid;
    } else {
      lo = mid;
      fLo = fMid;
    }
  }
  return (lo + hi) / 2;
}

/**
 * Converts a total multiple earned over `years` into a yearly rate: multiple^(1/years) − 1.
 * A multiple of 0 (total loss) gives −1; negative multiples are treated as total loss.
 * @throws RangeError if years is not positive
 */
export function annualize(multiple: number, years: number): number {
  if (!(years > 0)) throw new RangeError(`annualize: years must be > 0, got ${years}`);
  if (multiple <= 0) return -1;
  return multiple ** (1 / years) - 1;
}
