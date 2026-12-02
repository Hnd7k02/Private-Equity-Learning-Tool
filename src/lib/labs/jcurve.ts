/**
 * J-Kurven-Labor (docs/MASTER_PROMPT.md §8.2): inputs, scenarios, chart frames and the gross-to-net
 * bridge on top of `simulateFund`. Pure functions, no DOM.
 */
import { jcurve as jcDict } from '@/i18n/dict/jcurve';
import { translator } from '@/i18n/types';
import { MINUS, fmtMoney, fmtYear } from '@/lib/format';
import { fmtSignedMoney } from './fundchart';
import type { TipData } from './chart-tip';
import { niceStep } from '@/lib/chart';
import { EXAMPLE_FUND, rcSchedule, simulateFund, type FundParams, type FundResult } from '@/lib/pm';
import { cumulativeSeries, valueAxis, yearlySeries } from './fundchart';

/** Longest fund life the lab offers (slider max); chart frames have this fixed length. */
export const JC_MAX_LIFE = 15;

/** What the sliders set. Rates and fees as fractions. */
export interface JcInputs {
  /** Call rate of year 1 (share of the commitment); year 2 calls the same amount. */
  first: number;
  /** Call rate from year 3 on (share of the open commitment). */
  rest: number;
  /** Bow B of the distribution profile. */
  bow: number;
  /** Gross NAV growth G per year. */
  growth: number;
  /** Fund life L in years. */
  life: number;
  /** Management fee in the investment period (on commitment). */
  fee: number;
}

export interface Range {
  min: number;
  max: number;
  step: number;
}

/** Slider ranges (§8.2). */
export const JC_RANGES: Record<keyof JcInputs, Range> = {
  first: { min: 0.1, max: 0.5, step: 0.01 },
  rest: { min: 0.3, max: 0.7, step: 0.01 },
  bow: { min: 1.5, max: 4, step: 0.1 },
  growth: { min: 0, max: 0.25, step: 0.005 },
  life: { min: 8, max: JC_MAX_LIFE, step: 1 },
  fee: { min: 0, max: 0.025, step: 0.001 },
};

/** The example fund as lab inputs (exactly EXAMPLE_FUND, see jcParams). */
export const JC_BASE: Readonly<JcInputs> = Object.freeze({
  first: EXAMPLE_FUND.rc[0]!,
  rest: EXAMPLE_FUND.rc[2]!,
  bow: EXAMPLE_FUND.bow,
  growth: EXAMPLE_FUND.growth,
  life: EXAMPLE_FUND.life,
  fee: EXAMPLE_FUND.feeIp,
});

export type JcScenarioId = 'base' | 'fast' | 'late' | 'nofee' | 'crisis';

export const JC_SCENARIOS: ReadonlyArray<{ id: JcScenarioId; inputs: Readonly<JcInputs> }> = [
  { id: 'base', inputs: JC_BASE },
  { id: 'fast', inputs: { ...JC_BASE, first: 0.45, rest: 0.7 } },
  { id: 'late', inputs: { ...JC_BASE, bow: 4 } },
  { id: 'nofee', inputs: { ...JC_BASE, fee: 0 } },
  { id: 'crisis', inputs: { ...JC_BASE, growth: 0.03 } },
];

/**
 * Second call rate: year 2 calls the same amount as year 1, r₂ = r₁ / (1 − r₁), capped at 1.
 * For the example fund r₁ = 25 % gives r₂ = 1/3, exactly the 33.3 % of MASTER_PROMPT §6.
 */
export function secondRate(first: number): number {
  return first >= 0.5 ? 1 : Math.min(1, first / (1 - first));
}

/**
 * Fund parameters for the lab inputs. The fee slider sets the fee in the investment period; the
 * fee after it scales in proportion (base 2 % → 1.5 % of NAV, so 1 % → 0.75 %).
 */
export function jcParams(i: JcInputs): FundParams {
  const life = Math.round(i.life);
  return {
    ...EXAMPLE_FUND,
    rc: rcSchedule(i.first, secondRate(i.first), i.rest, life),
    bow: i.bow,
    growth: i.growth,
    life,
    feeIp: i.fee,
    feePost: EXAMPLE_FUND.feePost * (i.fee / EXAMPLE_FUND.feeIp),
  };
}

export function simulateJc(i: JcInputs): FundResult {
  return simulateFund(jcParams(i));
}

const same = (a: number, b: number) => Math.abs(a - b) < 1e-9;

export function sameInputs(a: JcInputs, b: JcInputs): boolean {
  return (Object.keys(JC_RANGES) as Array<keyof JcInputs>).every((k) => same(a[k], b[k]));
}

/** Scenario whose inputs match the sliders, or null. */
export function matchScenario(i: JcInputs): JcScenarioId | null {
  return JC_SCENARIOS.find((s) => sameInputs(s.inputs, i))?.id ?? null;
}

export type JcView = 'net' | 'gross';

/** Yearly series of one view: net = LP view (calls, LP distributions, cumNet), gross = portfolio. */
export interface ViewSeries {
  /** Cumulative flow at the end of year 1..life (the J-curve). */
  cum: number[];
  /** Money out per year (calls or invested capital), positive. */
  out: number[];
  /** Money back per year (LP distributions or gross distributions). */
  back: number[];
}

export function viewSeries(r: FundResult, view: JcView): ViewSeries {
  const net = view === 'net';
  return {
    cum: r.rows.map((x) => (net ? x.cumNet : x.grossCum)),
    out: r.rows.map((x) => (net ? x.call : x.invest)),
    back: r.rows.map((x) => (net ? x.lpDist : x.distGross)),
  };
}

/** Trough and break-even of a cumulative series (same rule as the core: first min, first > 0). */
export interface CurveStats {
  troughYear: number;
  troughValue: number;
  breakEvenYear: number | null;
}

export function curveStats(cum: readonly number[]): CurveStats {
  let troughYear = 0;
  let troughValue = 0;
  let breakEvenYear: number | null = null;
  cum.forEach((v, i) => {
    if (troughYear === 0 || v < troughValue) {
      troughYear = i + 1;
      troughValue = v;
    }
    if (breakEvenYear === null && v > 0) breakEvenYear = i + 1;
  });
  return { troughYear, troughValue, breakEvenYear };
}

export type BridgeId = 'gross' | 'fees' | 'feeDrag' | 'carry' | 'navEnd' | 'rest' | 'net';

export interface BridgeStep {
  id: BridgeId;
  /** Contribution in multiples of paid-in (totals: the level itself). */
  value: number;
  /** Level before and after the step (totals start at 0). */
  from: number;
  to: number;
  total: boolean;
  /** False for an optional step that is (almost) zero; it is not drawn. */
  visible: boolean;
}

/** Steps below this size (in multiples) are not drawn: they would round to 0.00×. */
export const BRIDGE_MIN = 0.0005;

/**
 * Gross-to-net bridge: gross MOIC → fees → fee money without return → carry → (NAV at the end)
 * → (rest) → net TVPI. Every step is a multiple of paid-in P, so the steps add up exactly.
 *
 * Decomposition. Let I = Σ invested, D = Σ gross distributions, FC = Σ fees paid out of calls,
 * FR = Σ fees paid out of distributions, F = FC + FR, C = Σ carry, P = I + FC (paid-in),
 * V = net NAV at the end, G = D / I (gross MOIC), N = net TVPI. As long as no fee has to be taken
 * from the NAV, LP distributions = D − FR − C, so
 *   N = (D − FR − C + V) / P = G·(P − FC)/P − FR/P − C/P + V/P
 *     = G − F/P − (G − 1)·FC/P − C/P + V/P.
 * Steps: fees = −F/P; fee drag = −(G − 1)·FC/P (fee money is called but never invested, so it
 * earns no gross return – the timing cost of paying fees from the calls); carry = −C/P;
 * NAV at the end = +V/P. «Rest» is the remainder N − (all of the above): zero unless fees were
 * taken from the NAV in a year without enough distributions; it is labelled as such.
 */
export function grossToNetBridge(r: FundResult): BridgeStep[] {
  const s = r.summary;
  const P = s.paidIn;
  const G = s.grossMoic;
  const N = s.netTvpi;
  if (!(P > 0)) {
    return (['gross', 'fees', 'feeDrag', 'carry', 'navEnd', 'rest', 'net'] as const).map((id) => ({
      id,
      value: 0,
      from: 0,
      to: 0,
      total: id === 'gross' || id === 'net',
      visible: true,
    }));
  }
  let feeFromCalls = 0;
  for (const row of r.rows) feeFromCalls += Math.min(row.call, row.fee);
  const last = r.rows[r.rows.length - 1];
  const fees = -s.fees / P;
  const feeDrag = (-(G - 1) * feeFromCalls) / P;
  const carry = -s.carry / P;
  const navEnd = (last ? last.netNav : 0) / P;
  const rest = N - (G + fees + feeDrag + carry + navEnd);
  const steps: BridgeStep[] = [];
  let level = 0;
  const push = (id: BridgeId, value: number, total: boolean, optional: boolean) => {
    const from = total ? 0 : level;
    const to = total ? value : level + value;
    level = to;
    steps.push({ id, value, from, to, total, visible: !optional || Math.abs(value) >= BRIDGE_MIN });
  };
  push('gross', G, true, false);
  push('fees', fees, false, false);
  push('feeDrag', feeDrag, false, false);
  push('carry', carry, false, false);
  push('navEnd', navEnd, false, true);
  push('rest', rest, false, true);
  push('net', N, true, false);
  return steps;
}

/**
 * Everything the chart and the bridge draw, as one flat number array of fixed length, so a
 * scenario change can tween it (useTween over arrays): life, value axis lo/hi, the J-curve and the
 * base ghost line at t = 0..15 (flat after the fund end), out and back per year 1..15 (0 after the
 * end), the bridge levels (from/to per step) and the bridge axis maximum.
 */
export interface JcFrame {
  life: number;
  lo: number;
  hi: number;
  cum: number[];
  ghost: number[];
  out: number[];
  back: number[];
  /** [from, to] of the 7 bridge steps. */
  bridge: Array<[number, number]>;
  bridgeMax: number;
}

const N_CUM = JC_MAX_LIFE + 1;
const N_BRIDGE = 7;
export const FRAME_LENGTH = 3 + 2 * N_CUM + 2 * JC_MAX_LIFE + 2 * N_BRIDGE + 1;

/** Upper end of the bridge axis: the next half multiple above the largest level (at least 2.5×). */
export function bridgeAxisMax(steps: readonly BridgeStep[]): number {
  let m = 0;
  for (const s of steps) m = Math.max(m, s.from, s.to);
  return Math.max(2.5, Math.ceil(m / 0.5 - 1e-9) * 0.5);
}

export function jcFrame(r: FundResult, base: FundResult, view: JcView): JcFrame {
  const v = viewSeries(r, view);
  const b = viewSeries(base, view);
  const cum = cumulativeSeries(v.cum, JC_MAX_LIFE);
  const ghost = cumulativeSeries(b.cum, JC_MAX_LIFE);
  const out = yearlySeries(v.out, JC_MAX_LIFE);
  const back = yearlySeries(v.back, JC_MAX_LIFE);
  const axis = valueAxis([...cum, ...ghost, ...out.map((x) => -x), ...back], 4);
  const steps = grossToNetBridge(r);
  return {
    life: r.rows.length,
    lo: axis.lo,
    hi: axis.hi,
    cum,
    ghost,
    out,
    back,
    bridge: steps.map((s) => [s.from, s.to] as [number, number]),
    bridgeMax: bridgeAxisMax(steps),
  };
}

export function packFrame(f: JcFrame): number[] {
  return [
    f.life,
    f.lo,
    f.hi,
    ...f.cum,
    ...f.ghost,
    ...f.out,
    ...f.back,
    ...f.bridge.flat(),
    f.bridgeMax,
  ];
}

export function unpackFrame(a: readonly number[]): JcFrame {
  let i = 0;
  const take = (n: number) => {
    const out = a.slice(i, i + n);
    i += n;
    return out;
  };
  const [life = 0, lo = 0, hi = 0] = take(3);
  const cum = take(N_CUM);
  const ghost = take(N_CUM);
  const out = take(JC_MAX_LIFE);
  const back = take(JC_MAX_LIFE);
  const flat = take(2 * N_BRIDGE);
  const bridge: Array<[number, number]> = [];
  for (let k = 0; k < N_BRIDGE; k++) bridge.push([flat[2 * k] ?? 0, flat[2 * k + 1] ?? 0]);
  const [bridgeMax = 0] = take(1);
  return { life, lo, hi, cum, ghost, out, back, bridge, bridgeMax };
}

/** Ticks of the bridge axis (0, 0.5, 1, …) up to `max`. */
export function bridgeTicks(max: number): number[] {
  const step = max <= 3 ? 0.5 : max <= 6 ? 1 : niceStep(max, 5);
  const out: number[] = [];
  for (let v = 0; v <= max + 1e-9; v += step) out.push(Number(v.toFixed(6)));
  return out;
}

/** One sentence of «Was du siehst»: a dictionary key and its placeholders (raw numbers). */
export type StoryLine =
  | { key: 'trough'; year: number; value: number }
  | { key: 'breakEven'; year: number }
  | { key: 'noBreakEven' }
  | { key: 'grossNet'; gross: number; net: number; fees: number; carry: number }
  | { key: 'noCarry'; gross: number; net: number; fees: number }
  | { key: 'vsBase'; delta: number; deeper: boolean };

/**
 * «Was du siehst» (2–4 sentences) for the current state: trough, break-even, gross vs. net and,
 * away from the base scenario, how much deeper or shallower the trough is than the grey line.
 */
export function jcStory(r: FundResult, base: FundResult, view: JcView): StoryLine[] {
  const st = curveStats(viewSeries(r, view).cum);
  const bs = curveStats(viewSeries(base, view).cum);
  const s = r.summary;
  const out: StoryLine[] = [{ key: 'trough', year: st.troughYear, value: st.troughValue }];
  out.push(
    st.breakEvenYear === null
      ? { key: 'noBreakEven' }
      : { key: 'breakEven', year: st.breakEvenYear },
  );
  out.push(
    s.carry > 0.5
      ? { key: 'grossNet', gross: s.grossMoic, net: s.netTvpi, fees: s.fees, carry: s.carry }
      : { key: 'noCarry', gross: s.grossMoic, net: s.netTvpi, fees: s.fees },
  );
  const delta = st.troughValue - bs.troughValue;
  if (Math.abs(delta) >= 500)
    out.push({ key: 'vsBase', delta: Math.abs(delta), deeper: delta < 0 });
  return out;
}

/* ---------- Tooltip per year with the derivation ---------- */

const tj = translator(jcDict, 'de');

/**
 * Tooltip of fund year `i` (0-based): money out, money back, the cumulative flow and the NAV of
 * that year, with «kumuliert Vorjahr + zurück − raus = kumuliert». Net view: LP calls and LP
 * distributions; gross view: invested capital and gross distributions. Values from simulateFund.
 */
export function jcYearTip(r: FundResult, view: JcView, i: number): TipData {
  const row = r.rows[i]!;
  const v = viewSeries(r, view);
  const net = view === 'net';
  const prev = i > 0 ? v.cum[i - 1]! : 0;
  const out = v.out[i]!;
  const back = v.back[i]!;
  const cum = v.cum[i]!;
  const m = (x: number) => fmtSignedMoney(x);
  const tail = `${back >= 0 ? '+' : MINUS} ${fmtMoney(Math.abs(back))} ${MINUS} ${fmtMoney(Math.abs(out))} = ${m(cum)}`;
  return {
    title: tj(net ? 'jc.tip.titleNet' : 'jc.tip.titleGross', { year: fmtYear(row.t) }),
    rows: [
      { label: tj(net ? 'jc.tip.call' : 'jc.tip.invest'), value: m(-out), tone: 'warn' },
      { label: tj(net ? 'jc.tip.dist' : 'jc.tip.distGross'), value: m(back), tone: 'blue' },
      { label: tj('jc.tip.cum'), value: m(cum) },
      {
        label: tj(net ? 'jc.tip.netNav' : 'jc.tip.nav'),
        value: m(net ? row.netNav : row.nav),
        tone: 'muted',
      },
    ],
    derivation: `${m(prev)} ${tail}`,
  };
}
