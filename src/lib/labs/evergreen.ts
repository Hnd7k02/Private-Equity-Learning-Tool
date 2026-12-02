/**
 * Pure logic of the lab «evergreen» (docs/MASTER_PROMPT.md §8.7): Gate-Simulator and
 * Secondary-Rechner. State, scenarios, series from the calculation core (simulateGate,
 * redemptionWave, secondaryDiscount), chart geometry and the text selection for «Was du siehst».
 * No DOM; the island src/components/islands/EvergreenLab.tsx renders it.
 */
import { evergreen as egDict } from '@/i18n/dict/evergreen';
import { translator } from '@/i18n/types';
import type { TipData } from './chart-tip';
import {
  DEFAULT_GATE_SIM,
  redemptionWave,
  secondaryDiscount,
  simulateGate,
  type GateQuarter,
  type GateSimParams,
  type GateSimResult,
  type SecondaryResult,
} from '@/lib/pm';
import { niceTicks } from '@/lib/chart';
import { fmtMultiple, fmtNumber, fmtPct, fmtPp, fmtYears } from '@/lib/format';

/* ------------------------------------------------------------------ Gate */

export type GateProfile = 'flat' | 'wave';

/** State of the gate tab. Shares of NAV as fractions (0.12 = 12 %). */
export interface GateLabState {
  /** flat: the same requests every quarter; wave: «Rücknahmewelle» (redemptionWave). */
  profile: GateProfile;
  /** flat: requests per quarter; wave: requests in the wave quarters (peak). */
  requests: number;
  /** Gate per quarter (share of NAV before payouts). */
  gate: number;
  /** «ohne Gate»: every request is paid (gate 100 %). */
  noGate: boolean;
  /** Liquidity reserve at the start (share of the start NAV). */
  reserve: number;
  /** Number of quarters shown. */
  quarters: number;
}

/** Slider ranges of the gate tab (§8.7). */
export const GATE_RANGES = {
  requests: { min: 0, max: 0.25, step: 0.01 },
  gate: { min: 0.02, max: 0.1, step: 0.005 },
  reserve: { min: 0, max: 0.2, step: 0.01 },
  quarters: { min: 4, max: 8, step: 1 },
} as const;

const WAVE_DEFAULT = redemptionWave();
/** Normal requests per quarter outside the wave (redemptionWave default). */
export const CALM_REQUESTS = Math.min(...WAVE_DEFAULT);
/** Requests in the wave quarters (redemptionWave default). */
export const WAVE_PEAK = Math.max(...WAVE_DEFAULT);

function num(v: number | readonly number[]): number {
  return typeof v === 'number' ? v : (v[0] ?? 0);
}

export type GateScenarioId = 'basis' | 'ruhig' | 'welle' | 'ohneGate';

const GATE_BASIS: GateLabState = {
  profile: 'flat',
  requests: num(DEFAULT_GATE_SIM.requestsPct),
  gate: num(DEFAULT_GATE_SIM.gatePct),
  noGate: false,
  reserve: DEFAULT_GATE_SIM.reservePct,
  quarters: DEFAULT_GATE_SIM.quarters,
};

/** Scenarios: Basis (12 % / 5 %), Ruhig (3 %), Rücknahmewelle, Rücknahmewelle ohne Gate. */
export const GATE_SCENARIOS: Readonly<Record<GateScenarioId, Readonly<GateLabState>>> = {
  basis: GATE_BASIS,
  ruhig: { ...GATE_BASIS, requests: CALM_REQUESTS },
  welle: { ...GATE_BASIS, profile: 'wave', requests: WAVE_PEAK },
  ohneGate: { ...GATE_BASIS, profile: 'wave', requests: WAVE_PEAK, noGate: true },
};

export const GATE_SCENARIO_IDS = Object.keys(GATE_SCENARIOS) as GateScenarioId[];

const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;

/** Id of the scenario that equals the state, or null. */
export function matchGateScenario(s: GateLabState): GateScenarioId | null {
  for (const id of GATE_SCENARIO_IDS) {
    const c = GATE_SCENARIOS[id];
    if (
      c.profile === s.profile &&
      c.noGate === s.noGate &&
      close(c.requests, s.requests) &&
      (s.noGate || close(c.gate, s.gate)) &&
      close(c.reserve, s.reserve) &&
      c.quarters === s.quarters
    ) {
      return id;
    }
  }
  return null;
}

/** New requests per quarter (share of NAV) for the state. */
export function requestProfile(s: GateLabState): number[] {
  if (s.profile === 'wave') return redemptionWave({ quarters: s.quarters, peak: s.requests });
  return Array.from({ length: s.quarters }, () => s.requests);
}

/** Quarters of the wave (1-based) for the wave profile, [] for the flat profile. */
export function waveQuarters(s: GateLabState): number[] {
  if (s.profile !== 'wave') return [];
  const base = redemptionWave({ quarters: s.quarters, peak: s.requests, base: -1 });
  return base.flatMap((v, i) => (v >= 0 ? [i + 1] : []));
}

/** Parameters of simulateGate for the state (NAV 100, no growth). */
export function gateParams(s: GateLabState): Partial<GateSimParams> {
  return {
    quarters: s.quarters,
    requestsPct: requestProfile(s),
    gatePct: s.noGate ? 1 : s.gate,
    reservePct: s.reserve,
    startNav: DEFAULT_GATE_SIM.startNav,
    navGrowthPerQuarter: 0,
  };
}

/** One quarter with the queue carried in from the quarter before. */
export interface GateRow extends GateQuarter {
  /** Queue carried in from the previous quarter (requested − newRequests). */
  carried: number;
}

export interface GateRun {
  sim: GateSimResult;
  rows: GateRow[];
  startNav: number;
  /** Reserve at the start (NAV units). */
  reserveStart: number;
}

/** Runs simulateGate for the state. */
export function runGate(s: GateLabState): GateRun {
  const params = gateParams(s);
  const sim = simulateGate(params);
  const startNav = params.startNav ?? DEFAULT_GATE_SIM.startNav;
  return {
    sim,
    rows: sim.quarters.map((q) => ({ ...q, carried: q.requested - q.newRequests })),
    startNav,
    reserveStart: s.reserve * startNav,
  };
}

/** KPIs of the gate tab (NAV units; start NAV = 100). */
export interface GateKpis {
  totalPaid: number;
  totalRequested: number;
  fillQ1: number;
  finalQueue: number;
  maxQueue: number;
  reserveLeft: number;
  firstSaleQuarter: number | null;
  /** Quarter in which the reserve is used up (null if some is left). */
  reserveEmptyQuarter: number | null;
  /** Total payouts funded by asset sales. */
  totalSales: number;
}

export function gateKpis(run: GateRun): GateKpis {
  const rows = run.rows;
  const last = rows[rows.length - 1];
  const empty = rows.find((r) => r.reserve <= 1e-9);
  return {
    totalPaid: run.sim.summary.totalPaid,
    totalRequested: run.sim.summary.totalRequested,
    fillQ1: rows[0]?.fill ?? 1,
    finalQueue: run.sim.summary.finalQueue,
    maxQueue: rows.reduce((m, r) => Math.max(m, r.queued), 0),
    reserveLeft: last ? last.reserve : run.reserveStart,
    firstSaleQuarter: run.sim.summary.firstSaleQuarter,
    reserveEmptyQuarter: run.reserveStart > 0 && empty ? empty.q : null,
    totalSales: rows.reduce((m, r) => m + r.fromSales, 0),
  };
}

/** Amount in NAV units as a share of the start NAV: 5 → «5.0 %». */
export function navPct(x: number, startNav = DEFAULT_GATE_SIM.startNav, digits = 1): string {
  return fmtPct(x / startNav, digits);
}

/** Quarter label «Q3». */
export function qLabel(q: number): string {
  return `Q${q}`;
}

/* Gate chart geometry -------------------------------------------------- */

/** Per quarter values the chart draws (possibly tweened). */
export interface GateBarValues {
  requested: number;
  paid: number;
  carried: number;
  cap: number;
  /** Part of the payout funded from the liquidity reserve (default 0). */
  fromReserve?: number;
}

export interface GateBarGeom {
  /** Left edge and width of the bar. */
  x: number;
  w: number;
  /** Centre of the quarter slot. */
  cx: number;
  /** y of the top of the requested bar, of the paid fill, of the carried divider, of the gate. */
  yReq: number;
  yPaid: number;
  yCarried: number;
  yCap: number;
  /** y of the top of the part paid from the reserve (= base when nothing came from it). */
  yRes: number;
}

export interface GateGeom {
  /** Plot box: left, right, top, baseline. */
  left: number;
  right: number;
  top: number;
  base: number;
  slot: number;
  yMax: number;
  ticks: Array<{ v: number; y: number }>;
  bars: GateBarGeom[];
  /** Ribbons «queue carried to the next quarter» as SVG polygon points. */
  ribbons: string[];
}

export interface GateGeomOptions {
  width: number;
  left: number;
  right: number;
  top: number;
  base: number;
  /** Gate off: the cap is not part of the y domain. */
  noGate: boolean;
  /** Bar width as a share of the slot. */
  barShare?: number;
  /** More values the y domain must cover (the base-case ghost). */
  domain?: readonly GateBarValues[];
}

/** y domain maximum: a nice tick above the largest bar (at least 5 units). */
export function gateYMax(values: readonly GateBarValues[], noGate: boolean): number {
  let m = 5;
  for (const v of values) {
    m = Math.max(m, v.requested, noGate ? 0 : v.cap);
  }
  const ticks = niceTicks(0, m * 1.08, 4);
  const top = ticks[ticks.length - 1]!;
  return top >= m ? top : top + (ticks[1]! - ticks[0]!);
}

const f1 = (x: number) => x.toFixed(1);

/** Bars, gate lids and queue ribbons of the gate chart. */
export function gateGeom(values: readonly GateBarValues[], o: GateGeomOptions): GateGeom {
  const n = Math.max(1, values.length);
  const slot = (o.right - o.left) / n;
  const w = Math.max(6, Math.min(56, slot * (o.barShare ?? 0.56)));
  const yMax = gateYMax(o.domain ? [...values, ...o.domain] : values, o.noGate);
  const y = (v: number) => o.base - (Math.max(0, v) / yMax) * (o.base - o.top);
  const bars = values.map((v, i) => {
    const cx = o.left + slot * (i + 0.5);
    return {
      x: cx - w / 2,
      w,
      cx,
      yReq: y(v.requested),
      yPaid: y(Math.min(v.paid, v.requested)),
      yCarried: y(Math.min(v.carried, v.requested)),
      yCap: y(Math.min(v.cap, yMax)),
      yRes: y(Math.min(v.fromReserve ?? 0, v.paid, v.requested)),
    };
  });
  const ribbons: string[] = [];
  for (let i = 0; i + 1 < bars.length; i++) {
    const a = bars[i]!;
    const b = bars[i + 1]!;
    const nextCarried = values[i + 1]!.carried;
    if (nextCarried <= 1e-9) {
      ribbons.push('');
      continue;
    }
    const xa = a.x + a.w;
    const xb = b.x;
    ribbons.push(
      `${f1(xa)},${f1(a.yPaid)} ${f1(xa)},${f1(a.yReq)} ${f1(xb)},${f1(b.yCarried)} ${f1(xb)},${f1(o.base)}`,
    );
  }
  const ticks = niceTicks(0, yMax, 4).map((v) => ({ v, y: y(v) }));
  return {
    left: o.left,
    right: o.right,
    top: o.top,
    base: o.base,
    slot,
    yMax,
    ticks,
    bars,
    ribbons,
  };
}

/* Gate text («Was du siehst») ----------------------------------------- */

export type GateTextKey =
  | 'eg.gate.see.q1Gated'
  | 'eg.gate.see.q1Full'
  | 'eg.gate.see.noGate'
  | 'eg.gate.see.wave'
  | 'eg.gate.see.queueGrows'
  | 'eg.gate.see.queueNone'
  | 'eg.gate.see.reserveEmpty'
  | 'eg.gate.see.reserveOk'
  | 'eg.gate.see.noReserve';

export interface TextLine<K extends string> {
  key: K;
  vars?: Record<string, string>;
}

/** Sentences for «Was du siehst» on the gate tab (2–4 lines, numbers from the run). */
export function gateText(s: GateLabState, run: GateRun): Array<TextLine<GateTextKey>> {
  const k = gateKpis(run);
  const q1 = run.rows[0];
  const out: Array<TextLine<GateTextKey>> = [];
  if (s.noGate) {
    out.push({
      key: 'eg.gate.see.noGate',
      vars: { paid: navPct(k.totalPaid), sales: navPct(k.totalSales) },
    });
  } else if (q1 && q1.fill < 1 - 1e-9) {
    out.push({
      key: 'eg.gate.see.q1Gated',
      vars: {
        req: navPct(q1.requested),
        gate: fmtPct(s.gate, 1),
        fill: fmtPct(q1.fill, 1),
        queued: navPct(q1.queued),
      },
    });
  } else {
    out.push({ key: 'eg.gate.see.q1Full', vars: { gate: fmtPct(s.gate, 1) } });
  }
  const wave = waveQuarters(s);
  if (wave.length > 0 && !s.noGate) {
    out.push({
      key: 'eg.gate.see.wave',
      vars: {
        from: qLabel(wave[0]!),
        to: qLabel(wave[wave.length - 1]!),
        peak: navPct(k.maxQueue),
      },
    });
  } else if (!s.noGate) {
    out.push(
      k.finalQueue > 0.05
        ? {
            key: 'eg.gate.see.queueGrows',
            vars: { queue: navPct(k.finalQueue), q: qLabel(s.quarters) },
          }
        : { key: 'eg.gate.see.queueNone' },
    );
  }
  if (run.reserveStart <= 1e-9) {
    out.push({ key: 'eg.gate.see.noReserve' });
  } else if (k.firstSaleQuarter !== null) {
    out.push({
      key: 'eg.gate.see.reserveEmpty',
      vars: {
        reserve: navPct(run.reserveStart, run.startNav, 0),
        q: qLabel(k.firstSaleQuarter),
      },
    });
  } else {
    out.push({ key: 'eg.gate.see.reserveOk', vars: { left: navPct(k.reserveLeft) } });
  }
  return out;
}

/* ------------------------------------------------------------- Secondary */

export interface SecLabState {
  /** Purchase price as a share of NAV (0.85 = 15 % discount). */
  price: number;
  /** NAV growth per year. */
  growth: number;
  /** Holding period in years. */
  years: number;
}

export const SEC_RANGES = {
  price: { min: 0.6, max: 1.1, step: 0.01 },
  growth: { min: -0.05, max: 0.15, step: 0.005 },
  years: { min: 1, max: 8, step: 1 },
} as const;

export type SecScenarioId = 'referenz' | 'tief' | 'praemie' | 'lang';

/** Reference (85 %, 8 %, 3 years, REFERENCE_VALUES.md) and three variations. */
export const SEC_SCENARIOS: Readonly<Record<SecScenarioId, Readonly<SecLabState>>> = {
  referenz: { price: 0.85, growth: 0.08, years: 3 },
  tief: { price: 0.7, growth: 0.08, years: 3 },
  praemie: { price: 1.05, growth: 0.08, years: 3 },
  lang: { price: 0.85, growth: 0.08, years: 8 },
};

export const SEC_SCENARIO_IDS = Object.keys(SEC_SCENARIOS) as SecScenarioId[];

export function matchSecScenario(s: SecLabState): SecScenarioId | null {
  for (const id of SEC_SCENARIO_IDS) {
    const c = SEC_SCENARIOS[id];
    if (close(c.price, s.price) && close(c.growth, s.growth) && c.years === s.years) return id;
  }
  return null;
}

/** Value paths of an investment of 100 over years 0..years. */
export interface SecPaths {
  /** Years 0..years. */
  t: number[];
  /** Value of 100 invested at the price (NAV bought = 100 / price, then growth). */
  disc: number[];
  /** Value of 100 invested at NAV. */
  par: number[];
  /** 100 · (1 + IRR)^t: the same end value, spread evenly (the IRR view). */
  irrPath: number[];
  result: SecondaryResult;
}

const INVEST = 100;

/**
 * Value paths from secondaryDiscount (MOIC after t years · 100) at t = 0, 1, …, years. A
 * fractional holding period (during a scenario morph) ends with an extra point at `years`.
 */
export function secPaths(s: SecLabState): SecPaths {
  const result = secondaryDiscount(s.price, s.growth, s.years);
  const t: number[] = [];
  for (let k = 0; k <= s.years + 1e-9; k++) t.push(k);
  if (s.years - t[t.length - 1]! > 1e-9) t.push(s.years);
  const disc = t.map((k) => INVEST * secondaryDiscount(s.price, s.growth, k).moic);
  const par = t.map((k) => INVEST * secondaryDiscount(1, s.growth, k).moic);
  const irrPath = t.map((k) => INVEST * (1 + result.irr) ** k);
  return { t, disc, par, irrPath, result };
}

/** IRR when sold after 1..maxYears years, bought at the price and at NAV. */
export function irrByHolding(
  price: number,
  growth: number,
  maxYears: number = SEC_RANGES.years.max,
): Array<{ n: number; irr: number; irrPar: number; moic: number; moicPar: number }> {
  const out = [];
  for (let n = 1; n <= maxYears; n++) {
    const r = secondaryDiscount(price, growth, n);
    out.push({ n, irr: r.irr, irrPar: r.irrAtPar, moic: r.moic, moicPar: r.proceeds });
  }
  return out;
}

/**
 * Nice domain [lo, hi] with ticks that covers all values (and `include`) with a little room:
 * the data never sits exactly on the frame (a value on the lower edge gets one more tick).
 */
export function niceDomain(
  values: readonly number[],
  include: readonly number[] = [],
  count = 4,
): { lo: number; hi: number; ticks: number[] } {
  const all = [...values, ...include].filter(Number.isFinite);
  let lo = Math.min(...all);
  let hi = Math.max(...all);
  if (!(hi > lo)) {
    lo -= 1;
    hi += 1;
  }
  const pad = (hi - lo) * 0.06;
  const first = niceTicks(lo - pad, hi + pad, count);
  const step = first.length > 1 ? first[1]! - first[0]! : 1;
  // no room is added across zero: a series that starts at 0 keeps 0 as its frame
  const tLo =
    lo >= 0
      ? Math.max(0, Math.floor((lo - pad) / step + 1e-9) * step)
      : Math.floor((lo - pad) / step + 1e-9) * step;
  const tHi =
    hi <= 0
      ? Math.min(0, Math.ceil((hi + pad) / step - 1e-9) * step)
      : Math.ceil((hi + pad) / step - 1e-9) * step;
  return { lo: tLo, hi: tHi, ticks: niceTicks(tLo, tHi, count) };
}

export type SecTextKey =
  | 'eg.sec.see.discount'
  | 'eg.sec.see.premium'
  | 'eg.sec.see.par'
  | 'eg.sec.see.result'
  | 'eg.sec.see.fade'
  | 'eg.sec.see.loss'
  | 'eg.sec.see.caveat';

/** Sentences for «Was du siehst» on the secondary tab. */
export function secText(s: SecLabState): Array<TextLine<SecTextKey>> {
  const r = secondaryDiscount(s.price, s.growth, s.years);
  const out: Array<TextLine<SecTextKey>> = [];
  const navPer100 = fmtNumber(INVEST / s.price, 'de', { digits: 1 });
  if (s.price < 1 - 1e-9) {
    out.push({
      key: 'eg.sec.see.discount',
      vars: { price: fmtPct(s.price, 0), nav: navPer100, uplift: fmtPct(1 / s.price - 1, 1) },
    });
  } else if (s.price > 1 + 1e-9) {
    out.push({ key: 'eg.sec.see.premium', vars: { price: fmtPct(s.price, 0), nav: navPer100 } });
  } else {
    out.push({ key: 'eg.sec.see.par', vars: { growth: fmtPct(s.growth, 1) } });
  }
  out.push({
    key: r.moic < 1 ? 'eg.sec.see.loss' : 'eg.sec.see.result',
    vars: {
      years: fmtYears(s.years),
      moic: fmtMultiple(r.moic),
      irr: fmtPct(r.irr, 1),
      irrPar: fmtPct(r.irrAtPar, 1),
    },
  });
  if (Math.abs(s.price - 1) > 1e-9) {
    const h = irrByHolding(s.price, s.growth);
    const first = h[0]!;
    const lastH = h[h.length - 1]!;
    out.push({
      key: 'eg.sec.see.fade',
      vars: {
        n1: fmtYears(first.n),
        gap1: fmtPp(first.irr - first.irrPar, 1),
        gapN: fmtPp(lastH.irr - lastH.irrPar, 1),
        n: fmtYears(lastH.n),
      },
    });
  }
  if (s.price < 1 - 1e-9) out.push({ key: 'eg.sec.see.caveat' });
  return out;
}

/* Tooltip with the derivation, base ghost, callout ----------------------- */

const te = translator(egDict, 'de');

/** The base case of the gate tab (Basis chip). */
export const GATE_BASE: Readonly<GateLabState> = GATE_SCENARIOS.basis;

/** True if the gate state is the base case: then no ghost. */
export function isGateBase(s: GateLabState): boolean {
  return matchGateScenario(s) === 'basis';
}

/**
 * Tooltip of quarter `i`: new requests, the queue carried in, the gate and how the payout was
 * funded, with the derivation «Antrag + Warteschlange = beantragt · min(beantragt, Gate) =
 * ausbezahlt, Quote». All amounts as a share of the start NAV, from simulateGate.
 */
export function gateTip(run: GateRun, i: number, noGate: boolean): TipData {
  const r = run.rows[i]!;
  const p = (x: number) => navPct(x, run.startNav);
  const rows: TipData['rows'] = [
    { label: te('eg.tip.new'), value: p(r.newRequests) },
    {
      label: te('eg.tip.carried'),
      value: p(r.carried),
      tone: r.carried > 1e-9 ? 'warn' : undefined,
    },
  ];
  if (!noGate) rows.push({ label: te('eg.tip.cap'), value: p(r.cap) });
  rows.push({ label: te('eg.tip.paid'), value: p(r.paid), tone: 'blue' });
  if (r.fromReserve > 1e-9)
    rows.push({ label: te('eg.tip.fromReserve'), value: p(r.fromReserve), tone: 'teal' });
  if (r.fromSales > 1e-9)
    rows.push({ label: te('eg.tip.fromSales'), value: p(r.fromSales), tone: 'warn' });
  rows.push({ label: te('eg.tip.queued'), value: p(r.queued) });
  const vars = {
    new: p(r.newRequests),
    carried: p(r.carried),
    req: p(r.requested),
    cap: p(r.cap),
    paid: p(r.paid),
    fill: fmtPct(r.fill, 0),
  };
  return {
    title: te('eg.tip.title', { q: qLabel(r.q) }),
    rows,
    derivation: te(noGate ? 'eg.tip.deriveNoGate' : 'eg.tip.derive', vars),
  };
}

/** Quarter in which the reserve no longer covers the payout and sales start (index), or −1. */
export function firstSaleIndex(run: GateRun): number {
  return run.rows.findIndex((r) => r.fromSales > 1e-9);
}
