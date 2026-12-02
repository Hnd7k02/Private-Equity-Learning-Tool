/**
 * Pure geometry of the lab slider (LabSlider.tsx): position of a value on the rail, automatic
 * ruler ticks and the layout of the mark labels under the rail. No DOM, unit-tested.
 *
 * The thumb of a native range input travels from hit/2 to width − hit/2 (hit = the native thumb
 * width). Every visual part of the slider (fill, ticks, base notch, bubble, labels, the drawn
 * thumb) uses the same rule, so the fill ends exactly under the thumb centre at min, mid and max.
 */

/** Width of the drawn thumb in px. */
export const THUMB = 22;

/**
 * Width of the invisible native thumb in px: the touch target and the value mapping. iOS WebKit
 * starts a drag only on the native thumb, so it is 44 px wide (the project's touch rule, review
 * I6, D-49); the drawn 22 px thumb sits at its centre.
 */
export const HIT = 44;

/** Share 0..1 of a value between min and max (clamped; 0 for an empty range). */
export function sliderShare(value: number, min: number, max: number): number {
  const span = max - min;
  if (!(span > 0) || !Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, (value - min) / span));
}

/** Centre of the thumb in px for a rail of `width` px at share `p`. */
export function thumbCenter(p: number, width: number, hit = HIT): number {
  return hit / 2 + Math.max(0, width - hit) * p;
}

/**
 * The value under a point `x` px from the left edge of the rail (the inverse of `thumbCenter`),
 * on the step grid and inside min..max. Used for a tap on the rail outside the thumb, which iOS
 * WebKit ignores.
 */
export function valueAt(
  x: number,
  width: number,
  min: number,
  max: number,
  step: number,
  hit = HIT,
): number {
  const travel = Math.max(1, width - hit);
  const share = Math.min(1, Math.max(0, (x - hit / 2) / travel));
  const raw = min + share * (max - min);
  if (!(step > 0)) return raw;
  const snapped = min + Math.round((raw - min) / step) * step;
  const digits = (String(step).split('.')[1] ?? '').length;
  return Math.min(max, Math.max(min, Number(snapped.toFixed(digits))));
}

/**
 * Evenly spaced ruler ticks on multiples of `step`: the smallest «nice» multiple of the step
 * (1, 2, 2.5, 5, 10, … × step) that gives at most `maxTicks` intervals. Always includes min and,
 * when it lies on the grid, max. Returns the tick values.
 */
export function autoTicks(min: number, max: number, step: number, maxTicks = 10): number[] {
  const span = max - min;
  if (!(span > 0) || !(step > 0)) return [];
  const steps = Math.round(span / step);
  const nice = [1, 2, 2.5, 5];
  let k = 1;
  for (let mag = 1; mag <= 1e6; mag *= 10) {
    const hit = nice.map((n) => n * mag).find((m) => Number.isInteger(m) && steps / m <= maxTicks);
    if (hit !== undefined) {
      k = hit;
      break;
    }
  }
  const out: number[] = [];
  for (let i = 0; i * k <= steps + 1e-9; i++) {
    out.push(Number((min + i * k * step).toFixed(10)));
  }
  return out;
}

export interface MarkLabel {
  /** Desired centre in px (usually the thumb centre at the mark's value). */
  x: number;
  /** Estimated width in px. */
  w: number;
  /** Higher keeps its place first and survives when the row is too narrow. */
  prio: number;
}

/**
 * Places labels on one row under the rail: no overlap (at least `gap` px apart), all inside
 * [0, width]. Labels of lower priority are dropped when they do not fit. Returns the left edge of
 * each label in px, or null for a dropped one (original order).
 */
export function layoutMarkLabels(
  items: readonly MarkLabel[],
  width: number,
  gap = 8,
): (number | null)[] {
  const out: (number | null)[] = items.map(() => null);
  const byPrio = items.map((it, i) => ({ ...it, i })).sort((a, b) => b.prio - a.prio || a.x - b.x);
  const placed: { l: number; r: number }[] = [];
  for (const it of byPrio) {
    if (it.w > width) continue;
    let l = Math.min(Math.max(0, it.x - it.w / 2), width - it.w);
    // slide right of or left of a placed neighbour if it overlaps
    for (let tries = 0; tries < 3; tries++) {
      const hit = placed.find((p) => l < p.r + gap && l + it.w > p.l - gap);
      if (!hit) break;
      const right = hit.r + gap;
      const left = hit.l - gap - it.w;
      l = it.x >= (hit.l + hit.r) / 2 ? right : left;
    }
    const clash = placed.some((p) => l < p.r + gap && l + it.w > p.l - gap);
    if (clash || l < 0 || l + it.w > width) continue;
    placed.push({ l, r: l + it.w });
    out[it.i] = l;
  }
  return out;
}

/** Rough width of a mono label of `chars` characters at 10.5 px. */
export function monoWidth(text: string, px = 10.5): number {
  return Math.ceil(text.length * px * 0.62) + 2;
}
