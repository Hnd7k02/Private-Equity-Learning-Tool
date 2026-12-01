/**
 * Geometry of the learning path as a J-curve (§8.11, docs/design/C-Start.dc.html): ten stations
 * on a curve that first falls (Mechanik) and then rises (Rendite, Strategien, Praxis).
 * Pure functions in a 0..1 coordinate space; the island scales them to its width.
 */

/** Height of the J-curve at x ∈ [0, 1] (0 = top, 1 = bottom of the drawing area). */
export function jCurveY(x: number): number {
  // trough at x ≈ 0.3, steep fall, long rise: a smooth sum of two exponentials
  const fall = 1 - Math.exp(-x * 7);
  const rise = Math.max(0, x - 0.2) ** 1.35 * 1.07;
  const raw = 0.12 + fall * 0.72 - rise;
  return Math.min(1, Math.max(0, raw));
}

export interface StationPoint {
  x: number;
  y: number;
}

/** Positions of n stations, evenly spaced in x between `pad` and 1 − pad. */
export function stationPoints(n: number, pad = 0.05): StationPoint[] {
  if (n <= 0) return [];
  if (n === 1) return [{ x: 0.5, y: jCurveY(0.5) }];
  return Array.from({ length: n }, (_, i) => {
    const x = pad + ((1 - 2 * pad) * i) / (n - 1);
    return { x, y: jCurveY(x) };
  });
}

/** SVG path of the curve between x0 and x1 in a w × h box, sampled at `steps` points. */
export function curvePath(x0: number, x1: number, w: number, h: number, steps = 24): string {
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps;
    pts.push(`${(x * w).toFixed(1)},${(jCurveY(x) * h).toFixed(1)}`);
  }
  return `M${pts.join('L')}`;
}

/** Overall progress label in hours (rounded to a quarter hour), e.g. 155 min → 2.5. */
export function hoursLabel(minutes: number): number {
  return Math.round((minutes / 60) * 4) / 4;
}
