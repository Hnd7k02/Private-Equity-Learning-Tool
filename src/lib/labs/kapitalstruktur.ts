/**
 * Pure helpers of the Kapitalstruktur-Stack (docs/MASTER_PROMPT.md §8.6, module 08) on top of the
 * calculation core: stack sizes, loss per tranche, stack geometry, coupons (incl. unitranche),
 * the yield bridge, the expected-loss grid, label spreading and scenarios. No DOM; every number
 * comes from src/lib/pm.
 */
import {
  capitalStackLoss,
  coupon,
  DEFAULT_TRANCHES,
  expectedLoss,
  netYield,
  unitrancheCoupon,
  type Tranche,
} from '@/lib/pm';
import { clamp } from '@/lib/chart';

/**
 * Extra coupon of the mezzanine over senior (2nd lien / mezzanine pays more because it loses
 * first). Example value for the lab, not market data: senior = base + spread, mezzanine = base +
 * spread + 4 Pp. (with the reference 3.75 % + 5.25 %: 9.00 % vs 13.00 %). DECISIONS: changeable
 * here.
 */
export const MEZZ_PREMIUM = 0.04;

/** Years over which the upfront fee is spread in the net yield (netYield of the core). */
export const NET_YIELD_YEARS = 5;

/** Smallest equity cushion the size sliders allow (the stack always keeps some equity). */
export const MIN_EQUITY = 0.05;

const senior0 = DEFAULT_TRANCHES[0]![1];
const mezz0 = DEFAULT_TRANCHES[1]![1];

/** Starting values: the reference stack 40/20/40 and the reference coupon and loss inputs. */
export const CS_DEFAULTS = Object.freeze({
  senior: senior0,
  mezz: mezz0,
  drop: 0,
  base: 0.0375,
  spread: 0.0525,
  fee: 0.02,
  pd: 0.02,
  lgd: 0.4,
  unitranche: false,
});

export const CS_RANGES = Object.freeze({
  senior: { min: 0.1, max: 0.8, step: 0.05 },
  mezz: { min: 0, max: 0.4, step: 0.05 },
  drop: { min: 0, max: 0.9, step: 0.01 },
  base: { min: 0, max: 0.06, step: 0.0025 },
  spread: { min: 0.02, max: 0.12, step: 0.0025 },
  fee: { min: 0, max: 0.03, step: 0.0025 },
  pd: { min: 0, max: 0.1, step: 0.005 },
  lgd: { min: 0, max: 1, step: 0.05 },
});

export type ScenarioId = 'basis' | 'light' | 'severe' | 'total';
export interface Scenario {
  id: ScenarioId;
  drop: number;
}
/** Scenarios of §8.6: Basis · −20 % · −50 % · −70 % (the reference cases). */
export const CS_SCENARIOS: readonly Scenario[] = Object.freeze([
  { id: 'basis', drop: 0 },
  { id: 'light', drop: 0.2 },
  { id: 'severe', drop: 0.5 },
  { id: 'total', drop: 0.7 },
]);

export function matchScenario(drop: number): ScenarioId | null {
  return CS_SCENARIOS.find((s) => Math.abs(s.drop - drop) < 1e-9)?.id ?? null;
}

/* ---------- Stack sizes ---------- */

export interface Stack {
  senior: number;
  mezz: number;
  equity: number;
}

const round6 = (x: number) => Number(x.toFixed(6));

/**
 * Stack from the two sliders. Equity is the rest and keeps at least MIN_EQUITY: when senior +
 * mezzanine would exceed 1 − MIN_EQUITY, the slider that did not move (`moved`) gives way.
 */
export function makeStack(
  senior: number,
  mezz: number,
  moved: 'senior' | 'mezz' = 'senior',
): Stack {
  let s = clamp(senior, 0, 1 - MIN_EQUITY);
  let m = clamp(mezz, 0, 1 - MIN_EQUITY);
  const room = 1 - MIN_EQUITY;
  if (s + m > room + 1e-9) {
    if (moved === 'senior') m = room - s;
    else s = room - m;
  }
  s = round6(s);
  m = round6(m);
  return { senior: s, mezz: m, equity: round6(1 - s - m) };
}

/** Tranches for the core, from the top of the ranking (senior) down. */
export function tranchesOf(stack: Stack, unitranche: boolean): Tranche[] {
  return unitranche
    ? [
        ['Unitranche', stack.senior + stack.mezz],
        ['Equity', stack.equity],
      ]
    : [
        ['Senior', stack.senior],
        ['Mezzanine', stack.mezz],
        ['Equity', stack.equity],
      ];
}

export interface Losses {
  equity: number;
  mezz: number;
  senior: number;
  /** Loss of the merged senior + mezzanine tranche (also filled without the toggle). */
  unitranche: number;
  /** Cushion below the senior tranche: equity + mezzanine (attachment point of senior). */
  seniorCushion: number;
}

/** Loss share per tranche for an EV drop (capitalStackLoss of the core). */
export function stackLosses(stack: Stack, drop: number): Losses {
  const split = capitalStackLoss(drop, tranchesOf(stack, false));
  const merged = capitalStackLoss(drop, tranchesOf(stack, true));
  return {
    equity: split.Equity ?? 0,
    mezz: split.Mezzanine ?? 0,
    senior: split.Senior ?? 0,
    unitranche: merged.Unitranche ?? 0,
    seniorCushion: round6(stack.equity + stack.mezz),
  };
}

/** Loss share of one tranche over EV drops 0..maxDrop (sparklines and the table). */
export function lossSeries(
  stack: Stack,
  key: 'equity' | 'mezz' | 'senior' | 'unitranche',
  maxDrop = CS_RANGES.drop.max,
  step = 0.05,
): number[] {
  const out: number[] = [];
  const n = Math.round(maxDrop / step);
  for (let i = 0; i <= n; i++) out.push(stackLosses(stack, round6(i * step))[key]);
  return out;
}

/* ---------- Stack geometry ---------- */

export type BlockKey = 'equity' | 'mezz' | 'senior';

export interface Block {
  key: BlockKey;
  /** Top edge in px. */
  y: number;
  /** Height in px. */
  h: number;
  /** Size as a share of EV. */
  size: number;
  /** Height of the lost part inside this block (from its top edge), px. */
  lossH: number;
}

/**
 * Vertical stack of the EV from `top` over `height` px: equity on top, then mezzanine, senior at
 * the bottom. The loss eats `drop` × height from the top down.
 */
export function stackBlocks(stack: Stack, drop: number, top: number, height: number): Block[] {
  const lossBottom = top + clamp(drop, 0, 1) * height;
  const order: [BlockKey, number][] = [
    ['equity', stack.equity],
    ['mezz', stack.mezz],
    ['senior', stack.senior],
  ];
  let y = top;
  return order.map(([key, size]) => {
    const h = size * height;
    const lossH = clamp(lossBottom - y, 0, h);
    const b: Block = { key, y, h, size, lossH };
    y += h;
    return b;
  });
}

/**
 * Spreads label centres so neighbours keep at least `minGap` px, inside [lo, hi], keeping the
 * order and staying as close as possible to the wanted positions (simple two-pass relaxation).
 */
export function spreadLabels(
  wanted: readonly number[],
  minGap: number,
  lo: number,
  hi: number,
): number[] {
  const n = wanted.length;
  if (n === 0) return [];
  const out = wanted.map((v) => clamp(v, lo, hi));
  for (let iter = 0; iter < 4; iter++) {
    for (let i = 1; i < n; i++) out[i] = Math.max(out[i]!, out[i - 1]! + minGap);
    if (out[n - 1]! > hi) out[n - 1] = hi;
    for (let i = n - 2; i >= 0; i--) out[i] = Math.min(out[i]!, out[i + 1]! - minGap);
    if (out[0]! < lo) out[0] = lo;
  }
  return out;
}

/* ---------- Coupons and yield ---------- */

export interface Coupons {
  /** Senior coupon = base + spread (coupon of the core). */
  senior: number;
  /** Mezzanine coupon = base + spread + MEZZ_PREMIUM. */
  mezz: number;
  /** Blended unitranche coupon, weighted by the sizes of senior and mezzanine. */
  unitranche: number;
}

export function coupons(base: number, spread: number, stack: Stack): Coupons {
  const senior = coupon(base, spread);
  const mezz = coupon(base, spread + MEZZ_PREMIUM);
  return {
    senior,
    mezz,
    unitranche: unitrancheCoupon(
      { size: stack.senior, coupon: senior },
      { size: stack.mezz, coupon: mezz },
    ),
  };
}

export interface YieldInput {
  base: number;
  spread: number;
  fee: number;
  pd: number;
  lgd: number;
  unitranche: boolean;
  stack: Stack;
}

export type BridgeKind = 'base' | 'add' | 'sub' | 'total';
export interface BridgeStep {
  key: 'base' | 'spread' | 'blend' | 'coupon' | 'fee' | 'el' | 'net';
  kind: BridgeKind;
  from: number;
  to: number;
}

export interface YieldModel {
  /** Coupon of the loan shown: senior coupon, or the blended unitranche coupon. */
  coupon: number;
  /** Upfront fee per year (fee / NET_YIELD_YEARS). */
  feePa: number;
  /** Expected loss per year = PD × LGD. */
  el: number;
  /** netYield of the core (with the blended spread for a unitranche). */
  net: number;
  steps: BridgeStep[];
  coupons: Coupons;
}

/** Bridge base rate → + spread (→ + unitranche blend) → coupon → + fee p.a. → − EL → net. */
export function yieldModel(p: YieldInput): YieldModel {
  const c = coupons(p.base, p.spread, p.stack);
  const cpn = p.unitranche ? c.unitranche : c.senior;
  const spread = cpn - p.base;
  const net = netYield({
    base: p.base,
    spread,
    upfrontFee: p.fee,
    years: NET_YIELD_YEARS,
    pd: p.pd,
    lgd: p.lgd,
  });
  const el = expectedLoss(p.pd, p.lgd);
  const feePa = p.fee / NET_YIELD_YEARS;
  const steps: BridgeStep[] = [
    { key: 'base', kind: 'base', from: 0, to: p.base },
    { key: 'spread', kind: 'add', from: p.base, to: c.senior },
  ];
  if (p.unitranche) steps.push({ key: 'blend', kind: 'add', from: c.senior, to: cpn });
  steps.push(
    { key: 'coupon', kind: 'total', from: 0, to: cpn },
    { key: 'fee', kind: 'add', from: cpn, to: cpn + feePa },
    { key: 'el', kind: 'sub', from: cpn + feePa, to: cpn + feePa - el },
    { key: 'net', kind: 'total', from: 0, to: net },
  );
  return { coupon: cpn, feePa, el, net, steps, coupons: c };
}

/* ---------- Expected-loss grid ---------- */

export interface ElGrid {
  /** Number of loans in the grid. */
  n: number;
  /** Loans that default (PD × n, rounded). */
  defaults: number;
  /** Share of each defaulted loan that is lost (LGD). */
  lgd: number;
  /** Loans lost in total = defaults × LGD. */
  lost: number;
}

/** 200 loans: PD steps of 0.5 % are whole loans. */
export function elGrid(pd: number, lgd: number, n = 200): ElGrid {
  const defaults = Math.round(clamp(pd, 0, 1) * n);
  const l = clamp(lgd, 0, 1);
  return { n, defaults, lgd: l, lost: defaults * l };
}

/**
 * Order in which the loans of the grid default: a stride permutation (j · stride + offset) mod n,
 * so defaults spread over the grid instead of filling the first row. `stride` must be coprime
 * to n (73 and 200 are).
 */
export function scatterOrder(n: number, stride = 73, offset = 11): number[] {
  const out: number[] = [];
  for (let j = 0; j < n; j++) out.push((j * stride + offset) % n);
  return out;
}

/** SVG pie slice for the share f (0..1) of a circle, from 12 o'clock clockwise. */
export function piePath(cx: number, cy: number, r: number, f: number): string {
  const k = clamp(f, 0, 1);
  if (k <= 0) return '';
  if (k >= 1) {
    return `M${cx},${cy - r}A${r},${r} 0 1 1 ${cx},${cy + r}A${r},${r} 0 1 1 ${cx},${cy - r}Z`;
  }
  const a = 2 * Math.PI * k;
  const x = cx + r * Math.sin(a);
  const y = cy - r * Math.cos(a);
  const large = k > 0.5 ? 1 : 0;
  return `M${cx},${cy}L${cx},${cy - r}A${r},${r} 0 ${large} 1 ${x.toFixed(2)},${y.toFixed(2)}Z`;
}

/**
 * Drops at which the tranches start to lose (attachment points, from the top): equity at 0,
 * mezzanine after the equity is gone, senior after equity and mezzanine; plus 1 at the bottom.
 * Duplicates (a tranche of size 0) are removed.
 */
export function rulerTicks(stack: Stack, unitranche = false): number[] {
  const raw = unitranche
    ? [0, stack.equity, 1]
    : [0, stack.equity, round6(stack.equity + stack.mezz), 1];
  return raw.filter((v, i) => raw.findIndex((w) => Math.abs(w - v) < 1e-9) === i);
}
