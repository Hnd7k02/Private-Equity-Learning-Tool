/**
 * Label collision avoidance on one axis (used by the gate, secondary and pacing labs): labels
 * keep their order, keep at least `minGap` px between each other and stay inside [lo, hi].
 */

/**
 * Moves the positions `ys` (px, any order) apart so that neighbours are at least `minGap` apart
 * and all stay inside [lo, hi]. Returns the new positions in the original order. If the labels
 * do not fit, they are spread evenly over [lo, hi].
 */
export function spreadLabels(
  ys: readonly number[],
  minGap: number,
  lo: number,
  hi: number,
): number[] {
  const n = ys.length;
  if (n === 0) return [];
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y || a.i - b.i);
  const out = new Array<number>(n);
  if ((n - 1) * minGap > hi - lo) {
    const step = n > 1 ? (hi - lo) / (n - 1) : 0;
    order.forEach((o, k) => (out[o.i] = lo + k * step));
    return out;
  }
  const pos = order.map((o) => Math.min(hi, Math.max(lo, o.y)));
  // push down (larger y) from the top, then back up from the bottom
  for (let k = 1; k < n; k++) pos[k] = Math.max(pos[k]!, pos[k - 1]! + minGap);
  if (pos[n - 1]! > hi) pos[n - 1] = hi;
  for (let k = n - 2; k >= 0; k--) pos[k] = Math.min(pos[k]!, pos[k + 1]! - minGap);
  order.forEach((o, k) => (out[o.i] = pos[k]!));
  return out;
}

/**
 * Parts of a polyline that lie above a horizontal `level` (in data units, y up), as closed
 * polygons between the line and the level, with the exact crossing points. Used to shade the
 * share above the target.
 */
export function segmentsAbove(
  xs: readonly number[],
  ys: readonly number[],
  level: number,
): Array<Array<[number, number]>> {
  const n = Math.min(xs.length, ys.length);
  const out: Array<Array<[number, number]>> = [];
  let cur: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const x = xs[i]!;
    const y = ys[i]!;
    const xp = i > 0 ? xs[i - 1]! : x;
    const yp = i > 0 ? ys[i - 1]! : level;
    if (y > level) {
      if (cur.length === 0) {
        // start at the crossing (or at the previous point when it lies on the level)
        const t = yp < level ? (level - yp) / (y - yp) : 0;
        cur.push([i > 0 ? xp + (x - xp) * t : x, level]);
      }
      cur.push([x, y]);
    } else if (cur.length > 0) {
      const t = y < level ? (yp - level) / (yp - y) : 1;
      cur.push([xp + (x - xp) * t, level]);
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length > 0) {
    cur.push([cur[cur.length - 1]![0], level]);
    out.push(cur);
  }
  return out;
}
