/**
 * Pure logic of the LBO-Labor (docs/MASTER_PROMPT.md §8.3, docs/design/C-Labor.dc.html):
 * scenarios, the value-creation bridge in USD Mio. or as share of the value creation, the chart
 * geometry with label placement, and the sentences of «Was du siehst».
 *
 * Every amount comes from `lbo()` of the calculation core; this file only arranges it.
 */
import {
  EXAMPLE_COMPANY,
  HIGH_LEVERAGE,
  lbo,
  type BridgeKey,
  type LboParams,
  type LboResult,
} from '@/lib/pm';
import { niceTicks, scaleLinear, type Scale } from '@/lib/chart';
import { fmtMio, fmtMultiple, fmtNumber, fmtPct, fmtYears } from '@/lib/format';
import { lbo as lboDict } from '@/i18n/dict/lbo';
import { translator } from '@/i18n/types';
import { textWidth } from './rendite-kit';
import {
  derive,
  deriveSum,
  pickCallout,
  type Box,
  type CalloutLayout,
  type TipData,
} from './chart-tip';
import type { StoryLine } from './waterfall';

/** Slider ranges (growth and paydown as fractions; the sliders show percent). */
export const LBO_RANGES = {
  mIn: { min: 6, max: 14, step: 0.5 },
  lev: { min: 0, max: 7, step: 0.5 },
  g: { min: -0.05, max: 0.15, step: 0.01 },
  mOut: { min: 6, max: 14, step: 0.5 },
  paydown: { min: 0, max: 0.15, step: 0.01 },
  years: { min: 3, max: 8, step: 1 },
} as const;

export const LBO_SCENARIO_IDS = ['base', 'multipleDown', 'noGrowth', 'moreLeverage'] as const;
export type LboScenarioId = (typeof LBO_SCENARIO_IDS)[number];

/** Leverage of the scenario «Mehr Hebel». */
export const MORE_LEVERAGE = 6.5;

/** Basisfall · Multiple −2× · Nullwachstum · Mehr Hebel (6.5×), all from the example company. */
export const LBO_SCENARIOS: Readonly<Record<LboScenarioId, Readonly<LboParams>>> = {
  base: EXAMPLE_COMPANY,
  multipleDown: { ...EXAMPLE_COMPANY, mOut: EXAMPLE_COMPANY.mIn - 2 },
  noGrowth: { ...EXAMPLE_COMPANY, g: 0 },
  moreLeverage: { ...EXAMPLE_COMPANY, lev: MORE_LEVERAGE },
};

const PARAM_KEYS = ['ebitda0', 'mIn', 'lev', 'g', 'mOut', 'years', 'paydown'] as const;

/** The scenario whose parameters equal `p`, or null. */
export function matchLboScenario(p: LboParams): LboScenarioId | null {
  const same = (a: number, b: number) => Math.abs(a - b) < 1e-9;
  return (
    LBO_SCENARIO_IDS.find((id) => PARAM_KEYS.every((k) => same(LBO_SCENARIOS[id][k], p[k]))) ?? null
  );
}

/** Effective leverage (debt / EBITDA at entry): the core caps it at mIn − 1. */
export function effectiveLeverage(p: LboParams, r: LboResult = lbo(p)): number {
  return r.debt0 / p.ebitda0;
}

/** True if the leverage slider is above the cap mIn − 1. */
export function leverageCapped(p: LboParams, r: LboResult = lbo(p)): boolean {
  return effectiveLeverage(p, r) < p.lev - 1e-9;
}

/** True if the warning chip «hoher Hebel: kleiner Puffer» shows (leverage above 6×). */
export function highLeverage(r: LboResult): boolean {
  return r.leverageWarning;
}
export { HIGH_LEVERAGE };

/* ---------- Value creation ---------- */

export interface ValueCreation {
  /** growth + multiple + delever (= equityOut − equityIn unless equity is wiped out). */
  total: number;
  /** Shares of the three drivers in the total; null if the total is ≤ 0 or equity is wiped out. */
  shares: { growth: number; multiple: number; delever: number } | null;
}

export function valueCreation(r: LboResult): ValueCreation {
  const total = r.growth + r.multiple + r.delever;
  const valid = total > 1e-9 && !r.equityWipedOut;
  return {
    total,
    shares: valid
      ? { growth: r.growth / total, multiple: r.multiple / total, delever: r.delever / total }
      : null,
  };
}

export type BridgeMode = 'abs' | 'share';

/** One bar of the bridge: a total (from 0) or a step (from the running total). */
export interface BridgeBar {
  key: BridgeKey;
  kind: 'total' | 'delta';
  from: number;
  to: number;
  /** Signed value shown on the label (to − from for steps). */
  value: number;
}

export interface Bridge {
  /** Mode actually drawn: 'share' falls back to 'abs' when shares are not defined. */
  mode: BridgeMode;
  bars: BridgeBar[];
  /** Equity wiped out: the gap between the running total (< 0) and equity out (0). */
  gap: { from: number; to: number } | null;
}

/**
 * Bars of the value-creation bridge. Absolute: USD Mio., Equity rein → drivers → Equity raus.
 * Share: Equity rein collapses to 0, the drivers add up to the total value creation (= 1).
 */
export function bridge(r: LboResult, mode: BridgeMode): Bridge {
  const vc = valueCreation(r);
  if (mode === 'share' && vc.shares) {
    const s = vc.shares;
    const a = s.growth;
    const b = a + s.multiple;
    return {
      mode: 'share',
      bars: [
        { key: 'equityIn', kind: 'total', from: 0, to: 0, value: 0 },
        { key: 'growth', kind: 'delta', from: 0, to: a, value: s.growth },
        { key: 'multiple', kind: 'delta', from: a, to: b, value: s.multiple },
        { key: 'delever', kind: 'delta', from: b, to: b + s.delever, value: s.delever },
        { key: 'equityOut', kind: 'total', from: 0, to: 1, value: 1 },
      ],
      gap: null,
    };
  }
  const r1 = r.eq0 + r.growth;
  const r2 = r1 + r.multiple;
  const r3 = r2 + r.delever;
  return {
    mode: 'abs',
    bars: [
      { key: 'equityIn', kind: 'total', from: 0, to: r.eq0, value: r.eq0 },
      { key: 'growth', kind: 'delta', from: r.eq0, to: r1, value: r.growth },
      { key: 'multiple', kind: 'delta', from: r1, to: r2, value: r.multiple },
      { key: 'delever', kind: 'delta', from: r2, to: r3, value: r.delever },
      { key: 'equityOut', kind: 'total', from: 0, to: r.eqT, value: r.eqT },
    ],
    gap: r.equityWipedOut ? { from: r3, to: 0 } : null,
  };
}

/* ---------- Geometry of the bridge chart ---------- */

export const BRIDGE_NARROW = 560;

export interface BarGeometry {
  x: number;
  w: number;
  /** Top and bottom in px (top ≤ bottom). */
  top: number;
  bottom: number;
  /** Label above the top or below the bottom. */
  labelSide: 'above' | 'below';
}

export interface BridgeGeometry {
  width: number;
  height: number;
  narrow: boolean;
  padL: number;
  plotTop: number;
  plotBottom: number;
  slot: number;
  y: Scale;
  ticks: number[];
  zeroY: number;
  bars: BarGeometry[];
  gap: { top: number; bottom: number } | null;
  /** Category labels baseline. */
  catY: number;
  /** Outline of the base case in the same scale (null at base or without a ghost). */
  ghost: { top: number; bottom: number }[] | null;
}

/** Minimum bar height in px (a zero bar stays visible as a line). */
const MIN_BAR = 2;
/** Space a value label needs between a bar and the plot edge. */
const LABEL_ROOM = 20;

/**
 * y domain of the bridge: covers 0, every bar and the gap, with 12 % head room for labels. With
 * `ghost` (the base case drawn as an outline) the domain covers its bars too.
 */
export function bridgeDomain(b: Bridge, ghost: Bridge | null = null): [number, number] {
  const vals = [0];
  for (const x of ghost ? [b, ghost] : [b]) {
    for (const bar of x.bars) vals.push(bar.from, bar.to);
    if (x.gap) vals.push(x.gap.from, x.gap.to);
  }
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const span = hi - lo || 1;
  return [lo < 0 ? lo - span * 0.12 : 0, hi + span * 0.12];
}

/**
 * Layout of the bridge: five slots, y scale with nice ticks, label sides without collisions.
 * The left padding fits the widest tick label (`tickLabel`, mono 11 px).
 */
export function bridgeGeometry(
  b: Bridge,
  width: number,
  tickLabel: (v: number) => string = (v) => String(v),
  ghost: Bridge | null = null,
): BridgeGeometry {
  const w = Math.max(280, width);
  const narrow = w < BRIDGE_NARROW;
  const height = narrow ? 290 : 320;
  const [lo, hi] = bridgeDomain(b, ghost);
  const ticks = niceTicks(lo, hi, narrow ? 4 : 5);
  const widest = Math.max(0, ...ticks.map((v) => textWidth(tickLabel(v), 11)));
  const padL = Math.min(64, Math.max(30, Math.ceil(widest + 10)));
  const padR = 6;
  const plotTop = 30;
  const plotBottom = height - (narrow ? 46 : 34);
  const d0 = Math.min(lo, ticks[0] ?? lo);
  const d1 = Math.max(hi, ticks[ticks.length - 1] ?? hi);
  const y = scaleLinear([d0, d1], [plotBottom, plotTop]);
  const slot = (w - padL - padR) / b.bars.length;
  const bw = Math.min(slot * 0.62, 96);
  const bars = b.bars.map((bar, i): BarGeometry => {
    let top = y(Math.max(bar.from, bar.to));
    let bottom = y(Math.min(bar.from, bar.to));
    if (bottom - top < MIN_BAR) {
      const mid = (top + bottom) / 2;
      top = mid - MIN_BAR / 2;
      bottom = mid + MIN_BAR / 2;
    }
    const down = bar.kind === 'delta' && bar.to < bar.from;
    // a falling step labels below its bottom unless the plot ends there
    const labelSide = down && bottom + LABEL_ROOM <= plotBottom ? 'below' : 'above';
    return { x: padL + slot * i + (slot - bw) / 2, w: bw, top, bottom, labelSide };
  });
  const gap = b.gap
    ? {
        top: y(Math.max(b.gap.from, b.gap.to)),
        bottom: y(Math.min(b.gap.from, b.gap.to)),
      }
    : null;
  return {
    width: w,
    height,
    narrow,
    padL,
    plotTop,
    plotBottom,
    slot,
    y,
    ticks,
    zeroY: y(0),
    bars,
    gap,
    catY: plotBottom + 18,
    ghost: ghost
      ? ghost.bars.map((bar) => ({
          top: y(Math.max(bar.from, bar.to)),
          bottom: y(Math.min(bar.from, bar.to)),
        }))
      : null,
  };
}

/** Flattens the moving parts of the geometry (for the spring morph) and back. */
export function geometryToArray(g: BridgeGeometry): number[] {
  const out = [g.zeroY];
  for (const b of g.bars) out.push(b.top, b.bottom);
  out.push(g.gap?.top ?? g.zeroY, g.gap?.bottom ?? g.zeroY);
  return out;
}

export interface BridgeFrame {
  zeroY: number;
  bars: { top: number; bottom: number }[];
  gap: { top: number; bottom: number };
}

export function arrayToFrame(a: readonly number[], n = 5): BridgeFrame {
  const at = (i: number) => a[i] ?? 0;
  const bars = Array.from({ length: n }, (_, i) => ({ top: at(1 + 2 * i), bottom: at(2 + 2 * i) }));
  return { zeroY: at(0), bars, gap: { top: at(1 + 2 * n), bottom: at(2 + 2 * n) } };
}

/* ---------- «Was du siehst» ---------- */

export type LboStoryKey =
  | 'lbo.story.equity'
  | 'lbo.story.wipedOut'
  | 'lbo.story.driverGrowth'
  | 'lbo.story.driverMultiple'
  | 'lbo.story.driverDelever'
  | 'lbo.story.multipleUp'
  | 'lbo.story.multipleDown'
  | 'lbo.story.multipleFlat'
  | 'lbo.story.highLeverage'
  | 'lbo.story.delever'
  | 'lbo.story.noDebt';

const DRIVERS = ['growth', 'multiple', 'delever'] as const;
export type Driver = (typeof DRIVERS)[number];

const DRIVER_STORY: Record<Driver, LboStoryKey> = {
  growth: 'lbo.story.driverGrowth',
  multiple: 'lbo.story.driverMultiple',
  delever: 'lbo.story.driverDelever',
};

/** The driver with the largest positive contribution, or null if none is positive. */
export function largestDriver(r: LboResult): Driver | null {
  let best: Driver | null = null;
  for (const d of DRIVERS) if (r[d] > 1e-9 && (best === null || r[d] > r[best])) best = d;
  return best;
}

/** 2–4 sentences that follow the lab state (keys of src/i18n/dict/lbo.ts). */
export function lboStory(p: LboParams, r: LboResult): StoryLine<LboStoryKey>[] {
  const mio = (v: number, sign = false) => fmtMio(v * 1e6, 'USD', 1, sign);
  const out: StoryLine<LboStoryKey>[] = [];
  if (r.equityWipedOut) {
    out.push({
      key: 'lbo.story.wipedOut',
      vars: { ev: mio(r.evT), debt: mio(r.debtT), eq0: mio(r.eq0) },
    });
  } else {
    out.push({
      key: 'lbo.story.equity',
      vars: {
        eq0: mio(r.eq0),
        eqT: mio(r.eqT),
        moic: fmtMultiple(r.moic),
        irr: fmtPct(r.irr),
        years: fmtYears(p.years),
      },
    });
    const best = largestDriver(r);
    if (best) out.push({ key: DRIVER_STORY[best], vars: { value: mio(r[best], true) } });
  }
  if (r.multiple > 1e-9) {
    // already named as the largest driver: no second sentence about it
    if (largestDriver(r) !== 'multiple' || r.equityWipedOut) {
      out.push({ key: 'lbo.story.multipleUp', vars: { value: mio(r.multiple, true) } });
    }
  } else if (r.multiple < -1e-9) {
    out.push({ key: 'lbo.story.multipleDown', vars: { value: mio(-r.multiple) } });
  } else {
    out.push({ key: 'lbo.story.multipleFlat', vars: { m: fmtMultiple(p.mIn, 1) } });
  }
  const lev = fmtMultiple(effectiveLeverage(p, r), 1);
  if (r.leverageWarning) {
    out.push({ key: 'lbo.story.highLeverage', vars: { lev } });
  } else if (r.debt0 <= 1e-9) {
    out.push({ key: 'lbo.story.noDebt', vars: {} });
  } else if (!r.equityWipedOut) {
    out.push({ key: 'lbo.story.delever', vars: { value: mio(r.delever) } });
  }
  return out;
}

/* ---------- Tooltips with the derivation, callouts ---------- */

const tt = translator(lboDict, 'de');
const n1 = (v: number, sign = false) => fmtNumber(v, 'de', { digits: 1, sign });
const n2 = (v: number) => fmtNumber(v, 'de', { digits: 2 });

/** The base case of the lab (Basisfall chip). */
export const LBO_BASE: Readonly<LboParams> = LBO_SCENARIOS.base;

/** True if `p` is the base case: then no ghost and no «Basisfall» row. */
export function isLboBase(p: LboParams): boolean {
  return matchLboScenario(p) === 'base';
}

/**
 * Tooltip of bar `i` of the bridge (0 Equity rein … 4 Equity raus): the inputs of the bar and
 * the formula with the actual values. Values equal the tables below the stage (same result).
 * `base`: the base-case result for a «Basisfall» row (omit at base).
 */
export function lboTip(
  p: LboParams,
  r: LboResult,
  mode: BridgeMode,
  i: number,
  base: LboResult | null = null,
): TipData {
  const b = bridge(r, mode);
  const bar = b.bars[i]!;
  const title = tt(`lbo.bar.${bar.key}`);
  const baseRow = (v: number, sign = false) =>
    base ? [{ label: tt('lbo.tip.base'), value: n1(v, sign), tone: 'muted' as const }] : [];
  if (b.mode === 'share' && bar.key !== 'equityIn') {
    const vc = valueCreation(r);
    if (bar.key === 'equityOut') {
      return {
        title: tt('lbo.tip.total'),
        rows: [{ label: tt('lbo.tip.contribution'), value: n1(vc.total, true) }],
        derivation: deriveSum([r.growth, r.multiple, r.delever], (v) => n1(v), n1(vc.total, true)),
      };
    }
    return {
      title,
      rows: [
        { label: tt('lbo.tip.contribution'), value: n1(r[bar.key], true) },
        { label: tt('lbo.tip.total'), value: n1(vc.total, true) },
      ],
      derivation: derive(n1(r[bar.key], true), '/', n1(vc.total, true), '=', fmtPct(bar.value)),
    };
  }
  const head = tt('lbo.tip.unit', { title });
  switch (bar.key) {
    case 'equityIn':
      return {
        title: head,
        rows: [
          { label: tt('lbo.tip.ev0'), value: n1(r.ev0) },
          { label: tt('lbo.tip.debt0'), value: n1(r.debt0) },
          ...baseRow(base?.eq0 ?? 0),
        ],
        derivation: derive(n1(r.ev0), '-', n1(r.debt0), '=', n1(r.eq0)),
      };
    case 'growth':
      return {
        title: head,
        rows: [
          { label: tt('lbo.tip.ebitda0'), value: n2(p.ebitda0) },
          { label: tt('lbo.tip.ebitdaT'), value: n2(r.ebitdaT) },
          { label: tt('lbo.tip.mIn'), value: fmtMultiple(p.mIn, 1) },
          ...baseRow(base?.growth ?? 0, true),
        ],
        derivation: derive(
          `(${n2(r.ebitdaT)}`,
          '-',
          `${n2(p.ebitda0)})`,
          'x',
          fmtMultiple(p.mIn, 1),
          '=',
          n1(r.growth, true),
        ),
      };
    case 'multiple':
      return {
        title: head,
        rows: [
          { label: tt('lbo.tip.mOut'), value: fmtMultiple(p.mOut, 1) },
          { label: tt('lbo.tip.mIn'), value: fmtMultiple(p.mIn, 1) },
          { label: tt('lbo.tip.ebitdaT'), value: n2(r.ebitdaT) },
          ...baseRow(base?.multiple ?? 0, true),
        ],
        derivation: derive(
          `(${fmtMultiple(p.mOut, 1)}`,
          '-',
          `${fmtMultiple(p.mIn, 1)})`,
          'x',
          n2(r.ebitdaT),
          '=',
          n1(r.multiple, true),
        ),
      };
    case 'delever':
      return {
        title: head,
        rows: [
          { label: tt('lbo.tip.debt0'), value: n1(r.debt0) },
          { label: tt('lbo.tip.debtT'), value: n1(r.debtT) },
          ...baseRow(base?.delever ?? 0, true),
        ],
        derivation: derive(n1(r.debt0), '-', n1(r.debtT), '=', n1(r.delever, true)),
      };
    default:
      return {
        title: head,
        rows: [
          { label: tt('lbo.tip.evT'), value: n1(r.evT) },
          { label: tt('lbo.tip.debtT'), value: n1(r.debtT) },
          { label: tt('lbo.tip.moic'), value: fmtMultiple(r.moic) },
          ...baseRow(base?.eqT ?? 0),
        ],
        derivation: r.equityWipedOut
          ? tt('lbo.tip.floor', { ev: n1(r.evT), debt: n1(r.debtT), eq: n1(r.eqT) })
          : derive(n1(r.evT), '-', n1(r.debtT), '=', n1(r.eqT)),
      };
  }
}

/** True if the multiple bar is (almost) zero: drawn as a dashed «0» capsule with a callout. */
export function multipleFlat(r: LboResult): boolean {
  return Math.abs(r.multiple) < 0.005 * Math.max(1, r.eq0);
}

export interface LboCallout {
  id: 'flat' | 'leverage' | 'lessEquity';
  c: CalloutLayout;
  tone: 'default' | 'warn';
}

/**
 * At most two callouts that point into the bridge: the flat multiple bar («Ein- = Exit-Multiple:
 * kein Beitrag») and, with high leverage, the equity-in bar. Each one is placed clear of the bars
 * and value labels (`obstacles`) or left out.
 */
export function lboCallouts(
  r: LboResult,
  mode: BridgeMode,
  g: BridgeGeometry,
  frame: { bars: { top: number; bottom: number }[] },
  obstacles: Box[],
  base: LboResult | null,
): LboCallout[] {
  const out: LboCallout[] = [];
  const bounds = { x0: 4, x1: g.width - 4, y0: 2, y1: g.plotBottom - 2 };
  const taken = [...obstacles];
  const add = (id: LboCallout['id'], tone: LboCallout['tone'], c: CalloutLayout | null) => {
    if (!c) return;
    out.push({ id, c, tone });
    taken.push(c.box);
  };
  if (mode === 'abs' && multipleFlat(r) && !r.equityWipedOut) {
    const geo = g.bars[2]!;
    const fr = frame.bars[2]!;
    // below the capsule first (the empty room under a floating step); on a narrow chart the
    // short text, so the box fits between the neighbouring bars instead of over the labels
    const below = [
      ['s', 34],
      ['s', 60],
    ] as const;
    const x = geo.x + geo.w / 2;
    const y = fr.bottom + 4;
    const long = tt('lbo.co.flat');
    const short = tt('lbo.co.flatShort');
    add(
      'flat',
      'default',
      g.narrow
        ? (pickCallout(x, y, short, below, bounds, taken, 124) ??
            pickCallout(x, y, long, below, bounds, taken))
        : (pickCallout(x, y, long, below, bounds, taken) ??
            pickCallout(x, y, short, below, bounds, taken, 124) ??
            pickCallout(x, y, long, [['n', 34]], bounds, taken)),
    );
  }
  const lessEquity = base !== null && r.eq0 < base.eq0 - 1e-9;
  if (mode === 'abs' && (r.leverageWarning || lessEquity)) {
    const geo = g.bars[0]!;
    const fr = frame.bars[0]!;
    add(
      r.leverageWarning ? 'leverage' : 'lessEquity',
      r.leverageWarning ? 'warn' : 'default',
      pickCallout(
        geo.x + geo.w - 6,
        fr.top + 2,
        tt(r.leverageWarning ? 'lbo.co.leverage' : 'lbo.co.lessEquity'),
        [
          ['n', 40],
          ['n', 70],
          ['n', 100],
          ['e', 24],
        ],
        bounds,
        taken,
      ),
    );
  }
  return out;
}

/** Boxes of the bars and their value labels (callouts keep clear of them). */
export function bridgeObstacles(
  g: BridgeGeometry,
  frame: { bars: { top: number; bottom: number }[] },
  labels: (string | null)[],
  fontSize: number,
): Box[] {
  const out: Box[] = [];
  g.bars.forEach((geo, i) => {
    const fr = frame.bars[i]!;
    out.push({ x: geo.x, y: fr.top, w: geo.w, h: Math.max(2, fr.bottom - fr.top) });
    const label = labels[i];
    if (label) {
      const w = textWidth(label, fontSize);
      const ly = geo.labelSide === 'above' ? fr.top - 8 : fr.bottom + 16;
      out.push({ x: geo.x + geo.w / 2 - w / 2, y: ly - fontSize, w, h: fontSize + 3 });
    }
  });
  return out;
}
