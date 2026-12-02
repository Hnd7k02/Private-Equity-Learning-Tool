/**
 * Inline custom properties for the CSS-only states of the section figures (secfig.css):
 * `--k0 … --kN` drive a scale (fill share), `--o0 … --oN` an opacity. Values are rounded to four
 * decimals so the markup stays short.
 */
const r4 = (x: number) => Math.round(x * 1e4) / 1e4;

export function kVars(values: readonly number[]): string {
  return values.map((v, i) => `--k${i}:${r4(Math.max(0, Math.min(1, v)))}`).join(';');
}

export function oVars(values: readonly number[]): string {
  return values.map((v, i) => `--o${i}:${r4(v)}`).join(';');
}

/** A single static share as `--k0`, for parts without states. */
export function k(value: number): string {
  return kVars([value]);
}
