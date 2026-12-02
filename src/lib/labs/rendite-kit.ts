/**
 * Small pure helpers shared by the labs of the family «Rendite» (waterfall, lbo): the damped
 * spring of the design tokens as an easing function, array interpolation for morphs, text width
 * estimates for label collision checks and two-line category labels.
 */

/**
 * Damped spring 0 → 1 over t ∈ [0, 1], close to `--dp-spring` in src/styles/tokens.css
 * (overshoot of about 4 % near t ≈ 0.45, settled at t = 1). Exactly 0 at t ≤ 0 and 1 at t ≥ 1.
 */
export function springEase(t: number): number {
  if (!(t > 0)) return 0;
  if (t >= 1) return 1;
  const zeta = 0.713;
  const omega = 9.95;
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  const decay = Math.exp(-zeta * omega * t);
  return 1 - decay * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
}

/** Element-wise interpolation a + (b − a) · k (lengths must match; extra elements of b are copied). */
export function lerpArray(a: readonly number[], b: readonly number[], k: number): number[] {
  return b.map((v, i) => {
    const from = a[i];
    return from === undefined ? v : from + (v - from) * k;
  });
}

/** Approximate rendered width of a text in px (mono: 0.6 em per glyph, sans: 0.56 em). */
export function textWidth(text: string, fontSize: number, mono = true): number {
  return [...text].length * fontSize * (mono ? 0.6 : 0.56);
}

/** The first candidate label that fits `maxWidth` px, or null if none does (hide the label). */
export function pickLabel(
  candidates: readonly string[],
  maxWidth: number,
  fontSize: number,
  mono = true,
): string | null {
  return candidates.find((c) => textWidth(c, fontSize, mono) <= maxWidth) ?? null;
}

/** True if two horizontal intervals [a0, a1] and [b0, b1] overlap by more than `gap` px. */
export function overlaps(a0: number, a1: number, b0: number, b1: number, gap = 0): boolean {
  return Math.min(a1, b1) - Math.max(a0, b0) > -gap;
}

/** Horizontal extent of a text anchored at x ('start' | 'middle' | 'end'). */
export function textSpan(
  x: number,
  width: number,
  anchor: 'start' | 'middle' | 'end',
): [number, number] {
  if (anchor === 'start') return [x, x + width];
  if (anchor === 'end') return [x - width, x];
  return [x - width / 2, x + width / 2];
}

/**
 * Splits a label into at most two lines for a slot of `maxWidth` px: at a «|» marker (a soft
 * hyphen for long single words: «Entschul|dung» → «Entschul-» / «dung»), else at the space
 * closest to the middle. Returns the label as one line (marker removed) if it fits.
 */
export function splitLabel(
  label: string,
  maxWidth: number,
  fontSize: number,
  mono = false,
): string[] {
  const clean = label.replace(/\u007c/g, '');
  if (textWidth(clean, fontSize, mono) <= maxWidth) return [clean];
  if (label.includes('|')) {
    const [a = '', ...rest] = label.split('|');
    return [`${a}-`, rest.join('')];
  }
  const spaces = [...label.matchAll(/ /g)].map((m) => m.index ?? 0);
  if (!spaces.length) return [clean];
  const mid = label.length / 2;
  const at = spaces.reduce((best, s) => (Math.abs(s - mid) < Math.abs(best - mid) ? s : best));
  return [label.slice(0, at), label.slice(at + 1)];
}
