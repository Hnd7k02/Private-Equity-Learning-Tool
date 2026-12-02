/**
 * Pure logic of the Waterfall-Rechner (docs/MASTER_PROMPT.md §8.4): scenarios, the four tiers
 * as basins on the proceeds axis («das Wasser fliesst»), the geometry of the cascade chart and
 * the two-deal example European vs. American with clawback.
 *
 * Every amount comes from the calculation core (singleDealWaterfall, americanVsEuropean);
 * this file only arranges it for the chart, the table and the texts.
 */
import {
  EXAMPLE_FUND,
  TWO_DEAL_DEFAULTS,
  americanVsEuropean,
  annualize,
  singleDealWaterfall,
  type AmericanVsEuropeanResult,
  type SingleDealResult,
  type TwoDealParams,
} from '@/lib/pm';
import { niceTicks, scaleLinear, type Scale } from '@/lib/chart';
import { fmtMoney, fmtNumber, fmtPct, fmtYear } from '@/lib/format';
import { waterfall as wfDict } from '@/i18n/dict/waterfall';
import { translator } from '@/i18n/types';
import { derive, type TipData } from './chart-tip';
import { textSpan, textWidth } from './rendite-kit';

/** Paid-in capital of the calculator: the commitment of the example LP (USD 1’000’000). */
export const PAID_IN = EXAMPLE_FUND.commitment;

export interface WaterfallInputs {
  /** Gross multiple of the deal (proceeds / paid-in). */
  moic: number;
  /** Holding period in years. */
  years: number;
  /** Hurdle p.a. (fraction). */
  hurdle: number;
  /** Carried interest (fraction of profit). */
  carry: number;
  /** GP share of each dollar in the catch-up tier: 0, 0.5 or 1. */
  catchUp: number;
}

/** Slider ranges (hurdle and carry as fractions; the sliders show percent). */
export const WF_RANGES = {
  moic: { min: 0.5, max: 4, step: 0.05 },
  years: { min: 1, max: 10, step: 1 },
  hurdle: { min: 0, max: 0.12, step: 0.01 },
  carry: { min: 0, max: 0.3, step: 0.01 },
} as const;

/** The segmented catch-up choice. */
export const CATCH_UP_OPTIONS = [0, 0.5, 1] as const;

/** Base case: 2.0× in 5 years with the terms of the example fund (8 % / 20 % / 100 %). */
export const WF_BASE: Readonly<WaterfallInputs> = Object.freeze({
  moic: 2,
  years: 5,
  hurdle: EXAMPLE_FUND.hurdle,
  carry: EXAMPLE_FUND.carry,
  catchUp: EXAMPLE_FUND.catchUp,
});

export const WF_SCENARIO_IDS = ['base', 'miss', 'homerun', 'noCatchUp'] as const;
export type WfScenarioId = (typeof WF_SCENARIO_IDS)[number];

/** Scenario chips: Basis · Hurdle verfehlt (1.3×) · Home-Run (3.0×) · Ohne Catch-up. */
export const WF_SCENARIOS: Readonly<Record<WfScenarioId, Readonly<WaterfallInputs>>> = {
  base: WF_BASE,
  miss: { ...WF_BASE, moic: 1.3 },
  homerun: { ...WF_BASE, moic: 3 },
  noCatchUp: { ...WF_BASE, catchUp: 0 },
};

const INPUT_KEYS = ['moic', 'years', 'hurdle', 'carry', 'catchUp'] as const;

/** The scenario whose inputs equal `x`, or null (no chip pressed). */
export function matchWfScenario(x: WaterfallInputs): WfScenarioId | null {
  const same = (a: number, b: number) => Math.abs(a - b) < 1e-9;
  return (
    WF_SCENARIO_IDS.find((id) => INPUT_KEYS.every((k) => same(WF_SCENARIOS[id][k], x[k]))) ?? null
  );
}

export type TierId = 'capital' | 'hurdle' | 'catchUp' | 'split';

/** One tier of the waterfall as a basin on the proceeds axis (USD). */
export interface Tier {
  id: TierId;
  n: 1 | 2 | 3 | 4;
  /** Proceeds at which the tier starts to fill. */
  start: number;
  /** Proceeds at which the tier is full (the split tier ends at the chart domain). */
  end: number;
  /** Capacity of the basin (Infinity for the split tier). */
  capacity: number;
  /** Paid to the LP / to the GP in this tier. */
  lp: number;
  gp: number;
  /** lp + gp. */
  amount: number;
  /** Shares of the exit proceeds. */
  lpShare: number;
  gpShare: number;
  /** Rule of the tier: the LP and GP part of each dollar (0 … 1); null = tier not agreed. */
  rule: { lp: number; gp: number } | null;
  /** True if the tier is full and money flows on to the next tier. */
  overflows: boolean;
}

export interface WaterfallModel {
  inputs: WaterfallInputs;
  paidIn: number;
  /** Exit proceeds paidIn · moic. */
  proceeds: number;
  /** Proceeds − paid-in (may be negative). */
  profit: number;
  result: SingleDealResult;
  /** Gross IRR of the deal (before carry). */
  grossIrr: number;
  tiers: Tier[];
  /** Right end of the proceeds axis. */
  domain: number;
}

/** The proceeds axis reaches at least this multiple of paid-in (stable while sliding below). */
export const AXIS_MIN_MOIC = 3;

/** Multiple large enough that every capped tier is full (used to read the basin sizes). */
const PROBE_MOIC = 1e6;

/** Model for the cascade: the core result split into four basins. */
export function waterfallModel(inputs: WaterfallInputs, paidIn: number = PAID_IN): WaterfallModel {
  const { moic, years, hurdle, carry, catchUp } = inputs;
  const result = singleDealWaterfall(paidIn, moic, years, hurdle, carry, catchUp);
  // Basin sizes from the core itself: with very large proceeds every capped tier is full.
  const probe = singleDealWaterfall(paidIn, PROBE_MOIC, years, hurdle, carry, catchUp);
  const proceeds = paidIn * moic;
  const cap = [paidIn, probe.prefFull, probe.catchUp] as const;
  const c1 = cap[0];
  const c2 = c1 + cap[1];
  const c3 = c2 + cap[2];
  // Stable axis up to 3.0× (the water line moves with the slider); beyond, it follows the
  // proceeds; it always leaves room for the split basin.
  const domain = Math.max(AXIS_MIN_MOIC * paidIn, proceeds * 1.04, c3 * 1.12);
  const eps = 0.5;
  const share = (v: number) => (proceeds > 0 ? v / proceeds : 0);
  const tier = (
    id: TierId,
    n: Tier['n'],
    start: number,
    end: number,
    capacity: number,
    lp: number,
    gp: number,
    rule: Tier['rule'],
  ): Tier => ({
    id,
    n,
    start,
    end,
    capacity,
    lp,
    gp,
    amount: lp + gp,
    lpShare: share(lp),
    gpShare: share(gp),
    rule,
    overflows: n < 4 && proceeds > end + eps,
  });
  const tiers = [
    tier('capital', 1, 0, c1, cap[0], result.roc, 0, { lp: 1, gp: 0 }),
    tier('hurdle', 2, c1, c2, cap[1], result.pref, 0, cap[1] > 0 ? { lp: 1, gp: 0 } : null),
    tier(
      'catchUp',
      3,
      c2,
      c3,
      cap[2],
      result.lpCatchUp,
      result.gpCatchUp,
      cap[2] > 0 ? { lp: 1 - catchUp, gp: catchUp } : null,
    ),
    tier('split', 4, c3, domain, Number.POSITIVE_INFINITY, result.lpSplit, result.gpSplit, {
      lp: 1 - carry,
      gp: carry,
    }),
  ];
  return {
    inputs: { ...inputs },
    paidIn,
    proceeds,
    profit: proceeds - paidIn,
    result,
    grossIrr: annualize(moic, years),
    tiers,
    domain,
  };
}

/* ---------- Geometry of the cascade chart ---------- */

/** Below this chart width the labels move above each bar (phones, narrow columns). */
export const CASCADE_NARROW = 600;

export interface CascadeRow {
  tier: Tier;
  /** Top of the row. */
  y: number;
  /** Baselines of the first and second text line. */
  line1: number;
  line2: number;
  /** Bar (basin) top and height. */
  barY: number;
  barH: number;
}

export interface CascadeGeometry {
  width: number;
  height: number;
  narrow: boolean;
  /** Track (basin) range in px. */
  x0: number;
  x1: number;
  /** x of the tier names (anchor start) and of the amounts (anchor end). */
  labelX: number;
  amountX: number;
  /** Proceeds → px. */
  x: Scale;
  /** Top of the water line (under the pill) and the axis line. */
  waterTop: number;
  axisY: number;
  rows: CascadeRow[];
  ticks: number[];
}

/** Layout of the four rows: label column, track, amount column (wide) or labels above (narrow). */
export function cascadeGeometry(model: WaterfallModel, width: number): CascadeGeometry {
  const w = Math.max(280, width);
  const narrow = w < CASCADE_NARROW;
  const top = 40;
  const rowH = narrow ? 74 : 62;
  const x0 = narrow ? 2 : 178;
  const x1 = narrow ? w - 2 : w - 140;
  const x = scaleLinear([0, model.domain], [x0, x1]);
  const rows = model.tiers.map((tier, i): CascadeRow => {
    const y = top + i * rowH;
    return narrow
      ? { tier, y, line1: y + 14, line2: y + 31, barY: y + 40, barH: 20 }
      : { tier, y, line1: y + 27, line2: y + 44, barY: y + 16, barH: 30 };
  });
  const axisY = top + 4 * rowH + (narrow ? 0 : 6);
  const ticks = niceTicks(0, model.domain, narrow ? 3 : 4).filter((v) => v <= model.domain);
  return {
    width: w,
    height: axisY + 26,
    narrow,
    x0,
    x1,
    labelX: 0,
    amountX: w,
    x,
    waterTop: 30,
    axisY,
    rows,
    ticks,
  };
}

export interface TickLabel {
  v: number;
  x: number;
  text: string;
  anchor: 'start' | 'middle' | 'end';
}

/**
 * Axis labels that fit: centred on the tick, pushed inward at the track ends, and dropped
 * (greedy, left to right) when they would touch the previous label.
 */
export function axisLabels(
  g: CascadeGeometry,
  label: (v: number) => string,
  fontSize = 11,
  minGap = 10,
): TickLabel[] {
  const out: TickLabel[] = [];
  let lastEnd = Number.NEGATIVE_INFINITY;
  for (const v of g.ticks) {
    const text = label(v);
    const w = textWidth(text, fontSize);
    const x = g.x(v);
    const anchor = x - w / 2 < g.x0 ? 'start' : x + w / 2 > g.x1 ? 'end' : 'middle';
    const [a, b] = textSpan(x, w, anchor);
    if (a < lastEnd + minGap) continue;
    out.push({ v, x, text, anchor });
    lastEnd = b;
  }
  return out;
}

/** Vertical stream between a full tier and the next one (x in px, from y0 down to y1). */
export interface Stream {
  /** Index of the upper tier (0 … 2). */
  i: number;
  x: number;
  y0: number;
  y1: number;
}

/** Streams of the cascade: money overflowing from one basin into the next. */
export function cascadeStreams(g: CascadeGeometry): Stream[] {
  const out: Stream[] = [];
  for (let i = 0; i < 3; i++) {
    const row = g.rows[i]!;
    const next = g.rows[i + 1]!;
    if (!row.tier.overflows) continue;
    out.push({ i, x: g.x(row.tier.end), y0: row.barY + row.barH, y1: next.barY });
  }
  return out;
}

/* ---------- Two deals: European vs. American ---------- */

export type WaterfallType = 'european' | 'american';
export const WATERFALL_TYPES: readonly WaterfallType[] = ['european', 'american'];

export type TwoDealEvent = 'invest' | 'exitA' | 'exitB' | 'carry' | 'clawback';

/** Cash flows of one year in both waterfall types. Negative LP = capital paid in. */
export interface TwoDealYear {
  year: number;
  /** Exit proceeds of the year (both deals). */
  cash: number;
  lp: Record<WaterfallType, number>;
  gp: Record<WaterfallType, number>;
  events: TwoDealEvent[];
}

export interface TwoDealModel {
  params: TwoDealParams;
  result: AmericanVsEuropeanResult;
  /** Year of the last exit (end of the example). */
  lastYear: number;
  /** Carry held by the GP at the end of each year 0 … lastYear. */
  carryPath: Record<WaterfallType, number[]>;
  /** Years with a cash flow (investment, exits, carry, clawback). */
  rows: TwoDealYear[];
  /** Net totals over all years. */
  totals: { lp: Record<WaterfallType, number>; gp: Record<WaterfallType, number> };
  /** Multiples of the two deals. */
  moicA: number;
  moicB: number;
}

/**
 * The two-deal example of the reference (A: 2.0× in year 2, B: 0.6× in year 5), year by year.
 * American: carry on deal A at its exit, clawback of the excess at the end. European: carry only
 * after capital and hurdle of the whole fund.
 */
export function twoDealModel(params: Partial<TwoDealParams> = {}): TwoDealModel {
  const p: TwoDealParams = { ...TWO_DEAL_DEFAULTS, ...params };
  const r = americanVsEuropean(p);
  const lastYear = Math.max(p.aYear, p.bYear);
  const carryPath: Record<WaterfallType, number[]> = { european: [], american: [] };
  const rows: TwoDealYear[] = [];
  const totals = { lp: { european: 0, american: 0 }, gp: { european: 0, american: 0 } };
  let cumE = 0;
  let cumA = 0;
  for (let t = 0; t <= lastYear; t++) {
    const exitA = t === p.aYear;
    const exitB = t === p.bYear;
    const cash = (exitA ? p.aOut : 0) + (exitB ? p.bOut : 0);
    const gpA = (exitA ? r.americanGpYear2 : 0) - (t === lastYear ? r.clawback : 0);
    const gpE = r.europeanGpByYear[t] ?? 0;
    const invest = t === 0 ? p.aIn + p.bIn : 0;
    cumA += gpA;
    cumE += gpE;
    carryPath.american.push(cumA);
    carryPath.european.push(cumE);
    if (invest === 0 && cash === 0 && gpA === 0 && gpE === 0) continue;
    const events: TwoDealEvent[] = [];
    if (invest > 0) events.push('invest');
    if (exitA) events.push('exitA');
    if (exitB) events.push('exitB');
    if (gpA > 0 || gpE > 0) events.push('carry');
    if (t === lastYear && r.clawback > 0) events.push('clawback');
    const row: TwoDealYear = {
      year: t,
      cash,
      lp: { american: cash - gpA - invest, european: cash - gpE - invest },
      gp: { american: gpA, european: gpE },
      events,
    };
    for (const k of WATERFALL_TYPES) {
      totals.lp[k] += row.lp[k];
      totals.gp[k] += row.gp[k];
    }
    rows.push(row);
  }
  return {
    params: p,
    result: r,
    lastYear,
    carryPath,
    rows,
    totals,
    moicA: p.aOut / p.aIn,
    moicB: p.bOut / p.bIn,
  };
}

/* ---------- «Was du siehst»: text selection ---------- */

export type WfStoryKey =
  | 'wf.story.flow'
  | 'wf.story.loss'
  | 'wf.story.miss'
  | 'wf.story.noCarry'
  | 'wf.story.catchUpFull'
  | 'wf.story.catchUpPartial'
  | 'wf.story.noCatchUp'
  | 'wf.story.irr';

export interface StoryLine<K extends string> {
  key: K;
  vars: Record<string, string>;
}

/** 2–3 sentences that follow the state of the calculator (keys of src/i18n/dict/waterfall.ts). */
export function waterfallStory(m: WaterfallModel): StoryLine<WfStoryKey>[] {
  const r = m.result;
  const money = (v: number) => fmtMoney(v);
  const out: StoryLine<WfStoryKey>[] = [
    {
      key: 'wf.story.flow',
      vars: { proceeds: money(m.proceeds), lp: money(r.lp), gp: money(r.gp) },
    },
  ];
  const catchUpTier = m.tiers[2]!;
  if (m.proceeds < m.paidIn) {
    out.push({ key: 'wf.story.loss', vars: { lp: money(r.lp), paidIn: money(m.paidIn) } });
  } else if (!r.hurdleMet) {
    out.push({
      key: 'wf.story.miss',
      vars: { proceeds: money(m.proceeds), need: money(m.paidIn + r.prefFull) },
    });
  } else if (m.inputs.carry <= 0) {
    out.push({ key: 'wf.story.noCarry', vars: {} });
  } else if (catchUpTier.capacity <= 0) {
    out.push({
      key: 'wf.story.noCatchUp',
      vars: { share: fmtPct(r.gpShare), carry: fmtPct(m.inputs.carry, 0) },
    });
  } else if (catchUpTier.overflows) {
    out.push({ key: 'wf.story.catchUpFull', vars: { carry: fmtPct(m.inputs.carry, 0) } });
  } else {
    out.push({
      key: 'wf.story.catchUpPartial',
      vars: { share: fmtPct(r.gpShare), carry: fmtPct(m.inputs.carry, 0) },
    });
  }
  if (r.gp > 0) {
    out.push({
      key: 'wf.story.irr',
      vars: { lpIrr: fmtPct(r.lpIrr), grossIrr: fmtPct(m.grossIrr) },
    });
  }
  return out;
}

export type TwoDealStoryKey = 'wf.two.american' | 'wf.two.clawback' | 'wf.two.european';

/** Explanation of the selected waterfall type in the two-deal example (clawback included). */
export function twoDealStory(d: TwoDealModel, type: WaterfallType): StoryLine<TwoDealStoryKey>[] {
  const r = d.result;
  if (type === 'american') {
    return [
      {
        key: 'wf.two.american',
        vars: { year: fmtYear(d.params.aYear), carry: fmtMoney(r.americanGpYear2) },
      },
      {
        key: 'wf.two.clawback',
        vars: {
          rate: fmtPct(d.params.carry, 0),
          profit: fmtMoney(r.fundProfit),
          allowed: fmtMoney(r.allowed),
          clawback: fmtMoney(r.clawback),
        },
      },
    ];
  }
  const years = Object.keys(r.europeanGpByYear).map(Number);
  const year = years.length ? Math.max(...years) : d.lastYear;
  return [{ key: 'wf.two.european', vars: { carry: fmtMoney(r.europeanGp), year: fmtYear(year) } }];
}

/* ---------- Geometry of the two-deal timeline ---------- */

export const TIMELINE_NARROW = 520;

export interface TimelineLayout {
  width: number;
  height: number;
  narrow: boolean;
  /** Year → px. */
  x: Scale;
  /** Carry (USD) → px in the carry lane. */
  y: Scale;
  /** Baselines of the lane titles and centre lines of the deal bars. */
  titleA: number;
  laneA: number;
  titleB: number;
  laneB: number;
  titleCarry: number;
  /** Zero line of the carry lane and baseline of the year ticks. */
  base: number;
  tickY: number;
}

/** Layout of the timeline year 0 … lastYear: two deal lanes and the carry lane. */
export function timelineLayout(d: TwoDealModel, width: number): TimelineLayout {
  const w = Math.max(280, width);
  const maxCarry = Math.max(1, ...d.carryPath.american, ...d.carryPath.european, d.result.allowed);
  const base = 226;
  return {
    width: w,
    height: 254,
    narrow: w < TIMELINE_NARROW,
    x: scaleLinear([0, d.lastYear], [16, w - 16]),
    y: scaleLinear([0, maxCarry], [base, 140]),
    titleA: 14,
    laneA: 30,
    titleB: 60,
    laneB: 76,
    titleCarry: 110,
    base,
    tickY: 246,
  };
}

/** SVG path of a step line through cumulative values c[0 … n] at years 0 … n (step at each year). */
export function stepPath(c: readonly number[], x: Scale, y: Scale): string {
  if (!c.length) return '';
  let d = `M${x(0).toFixed(1)},${y(c[0]!).toFixed(1)}`;
  for (let t = 1; t < c.length; t++) d += `H${x(t).toFixed(1)}V${y(c[t]!).toFixed(1)}`;
  return d;
}

/** Year-by-year changes of a cumulative path: [year, delta] for every non-zero step. */
export function pathSteps(c: readonly number[]): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let t = 1; t < c.length; t++) {
    const delta = c[t]! - c[t - 1]!;
    if (Math.abs(delta) > 0.5) out.push([t, delta]);
  }
  return out;
}

/* ---------- Tooltips with the derivation, base ghost ---------- */

const tw = translator(wfDict, 'de');

/** True if the calculator shows the base case (then no ghost). */
export function isWfBase(x: WaterfallInputs): boolean {
  return matchWfScenario(x) === 'base';
}

/**
 * Tooltip of tier `i`: what the LP and the GP get there and how the size of the tier comes
 * about, with the actual values of the core (singleDealWaterfall).
 */
export function tierTip(m: WaterfallModel, i: number): TipData {
  const tr = m.tiers[i]!;
  const { hurdle, years, carry, catchUp } = m.inputs;
  const money = (v: number) => fmtMoney(v);
  const rows: TipData['rows'] = [
    { label: tw('wf.tip.lp'), value: money(tr.lp), tone: 'lp' },
    { label: tw('wf.tip.gp'), value: money(tr.gp), tone: 'gp' },
  ];
  const title = tw(`wf.tip.${tr.id}`);
  switch (tr.id) {
    case 'capital':
      return {
        title,
        rows,
        derivation: tw('wf.tip.dCapital', {
          proceeds: money(m.proceeds),
          paidIn: money(m.paidIn),
          v: money(tr.amount),
        }),
      };
    case 'hurdle':
      if (!tr.rule) return { title, rows, derivation: tw('wf.rule.noHurdle') };
      rows.push({ label: tw('wf.tip.capacity'), value: money(tr.capacity), tone: 'muted' });
      return {
        title,
        rows,
        derivation: derive(
          money(m.paidIn),
          'x',
          `(${fmtNumber(1 + hurdle, 'de', { digits: 2 })}^${years}`,
          '-',
          '1)',
          '=',
          money(tr.capacity),
        ),
      };
    case 'catchUp':
      if (!tr.rule) return { title, rows, derivation: tw('wf.rule.noCatchUp') };
      rows.push({ label: tw('wf.tip.capacity'), value: money(tr.capacity), tone: 'muted' });
      return {
        title,
        rows,
        derivation: derive(
          fmtPct(carry, 0),
          'x',
          money(m.result.pref),
          '/',
          `(${fmtPct(catchUp, 0)}`,
          '-',
          `${fmtPct(carry, 0)})`,
          '=',
          money(m.result.catchUp),
        ),
      };
    default: {
      const rest = tr.amount;
      return {
        title,
        rows,
        derivation: tw('wf.tip.dSplit', {
          rest: money(rest),
          lpPct: fmtPct(1 - carry, 0),
          gpPct: fmtPct(carry, 0),
          lp: money(tr.lp),
          gp: money(tr.gp),
        }),
      };
    }
  }
}
