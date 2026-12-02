/**
 * Models of the section figures (Phase D, «jeder Abschnitt hat ein Bild»). Pure functions: each
 * one takes its numbers from the calculation core (src/lib/pm) or the number registry
 * (src/lib/nums) and returns geometry (shares 0..1) plus labels formatted with src/lib/format.ts.
 * The Astro figures in this folder only lay the model out; tests/unit/secfig.test.ts checks that
 * every label equals the <Num> of the same value in the section text.
 */
import type { Lang } from '@/i18n/types';
import { fmtMio, fmtMoney, fmtMultiple, fmtNumber, fmtPct, fmtYear } from '@/lib/format';
import { formatNum, getNum } from '@/lib/nums';
import {
  EXAMPLE_COMPANY,
  EXAMPLE_FUND,
  coupon,
  denominatorEffect,
  exampleFund,
  expectedLoss,
  lbo,
  singleDealWaterfall,
} from '@/lib/pm';
import { WF_SCENARIOS } from '@/lib/labs/waterfall';

/** Formatted registered number, exactly as <Num of={key} /> renders it. */
export const num = (key: string, lang: Lang = 'de'): string => formatNum(getNum(key), lang);
/** Raw value of a registered number. */
export const val = (key: string): number => getNum(key).value;

const money = (x: number, lang: Lang) => fmtMoney(x, 'USD', 0, false, lang);

/* ------------------------------------------------------------------ 05/2 Vier Becken */

export interface BasinTier {
  id: 'roc' | 'pref' | 'cu' | 'split';
  /** Fill 0..1 per state (all water; for the split LP + GP). */
  fill: number[];
  /** LP part of the fill per state (split only: the blue layer under the orange one). */
  fillLp?: number[];
  /** Amount labels per state; null where the tier pays nobody of that side. */
  lp: (string | null)[];
  gp: (string | null)[];
}

export interface BasinsModel {
  states: string[];
  defaultState: number;
  tiers: BasinTier[];
  /** Spill from tier i into tier i + 1 per state (1 = water flows over the lip). */
  spills: number[][];
  /** Gross proceeds per state. */
  proceeds: string[];
  hurdle: string;
  carry: string;
  lpShare: string;
  catchUp: string;
}

/**
 * Four basins of the European waterfall for one deal (m05): states «Hurdle verfehlt», base
 * case and «Home-Run» of the Waterfall-Rechner. Basin sizes: capital, full hurdle, full catch-up;
 * the split basin holds the home-run split with some headroom (it has no ceiling).
 */
export function basins(lang: Lang = 'de'): BasinsModel {
  const f = EXAMPLE_FUND;
  const paid = val('m05.paidIn');
  const years = val('m05.years');
  /** Halfway through the catch-up tier: between «hurdle covered» and «catch-up full». */
  const midCatchUp = (val('m05.hurdleMultiple') + val('m05.fullCatchUpMultiple')) / 2;
  const moics = [WF_SCENARIOS.miss.moic, midCatchUp, val('m05.moic'), WF_SCENARIOS.homerun.moic];
  const res = moics.map((m) => singleDealWaterfall(paid, m, years, f.hurdle, f.carry, f.catchUp));
  const base = res[2]!;
  const top = res[3]!;
  const cap = {
    roc: paid,
    pref: base.prefFull,
    cu: top.catchUp,
    split: (top.lpSplit + top.gpSplit) * 1.15,
  };
  const amt = (x: number) => (x > 0.5 ? money(x, lang) : money(0, lang));
  const tiers: BasinTier[] = [
    {
      id: 'roc',
      fill: res.map((r) => r.roc / cap.roc),
      lp: res.map((r) => amt(r.roc)),
      gp: res.map(() => null),
    },
    {
      id: 'pref',
      fill: res.map((r) => r.pref / cap.pref),
      lp: res.map((r) => amt(r.pref)),
      gp: res.map(() => null),
    },
    {
      id: 'cu',
      fill: res.map((r) => r.catchUp / cap.cu),
      lp: res.map(() => null),
      gp: res.map((r) => amt(r.gpCatchUp)),
    },
    {
      id: 'split',
      fill: res.map((r) => (r.lpSplit + r.gpSplit) / cap.split),
      fillLp: res.map((r) => r.lpSplit / cap.split),
      lp: res.map((r) => amt(r.lpSplit)),
      gp: res.map((r) => amt(r.gpSplit)),
    },
  ];
  const full = (x: number) => x > 0.999;
  const spills = [0, 1, 2].map((i) =>
    res.map((_, s) => (full(tiers[i]!.fill[s]!) && tiers[i + 1]!.fill[s]! > 0 ? 1 : 0)),
  );
  return {
    states: moics.map((m) => fmtMultiple(m, 2, lang)),
    defaultState: 2,
    tiers,
    spills,
    proceeds: res.map((_, s) => money(paid * moics[s]!, lang)),
    hurdle: num('ex.hurdle', lang),
    carry: num('ex.carry', lang),
    lpShare: num('ex.lpShare', lang),
    catchUp: num('ex.catchUp', lang),
  };
}

/* ------------------------------------------------------------------ 02/3 Zusage-Speicher */

export interface CommitYear {
  year: string;
  /** Shares of the commitment: invested, fees, open (sum 1). */
  invested: number;
  fees: number;
  open: number;
  /** Call of this year as a share of the largest call (column strip). */
  call: number;
  labels: { invested: string; fees: string; open: string; pic: string; call: string };
}

export interface CommitModel {
  commitment: string;
  years: CommitYear[];
  defaultState: number;
}

/** Commitment as a tank: invested, fees and open commitment after each year of the IP (m02). */
export function commitment(lang: Lang = 'de'): CommitModel {
  const f = EXAMPLE_FUND;
  const { rows } = exampleFund();
  const ip = rows.slice(0, f.investPeriod);
  const maxCall = Math.max(...ip.map((r) => r.call));
  let inv = 0;
  let fee = 0;
  const years = ip.map((r) => {
    inv += r.invest;
    fee += r.fee;
    const open = f.commitment - r.pic;
    return {
      year: fmtYear(r.t, true, lang),
      invested: inv / f.commitment,
      fees: fee / f.commitment,
      open: open / f.commitment,
      call: r.call / maxCall,
      labels: {
        invested: money(inv, lang),
        fees: money(fee, lang),
        open: money(open, lang),
        pic: money(r.pic, lang),
        call: money(r.call, lang),
      },
    };
  });
  return { commitment: num('ex.commitment', lang), years, defaultState: 2 };
}

/* ------------------------------------------------------------------ 04/1 Kaufpreis-Stapel */

export interface PriceStackModel {
  /** Number of EBITDA blocks in the EV column (= entry multiple). */
  blocks: number;
  /** Blocks financed with debt (= leverage). */
  debtBlocks: number;
  ebitda: string;
  multiple: string;
  leverage: string;
  ev: string;
  debt: string;
  equity: string;
  equityShare: string;
  debtShare: string;
}

/** Purchase price of the example company as EBITDA blocks: EV = EBITDA × multiple (ex, m04). */
export function priceStack(lang: Lang = 'de'): PriceStackModel {
  const c = EXAMPLE_COMPANY;
  const r = lbo(c);
  return {
    blocks: Math.round(c.mIn),
    debtBlocks: Math.round(r.debt0 / c.ebitda0),
    ebitda: num('ex.ebitda', lang),
    multiple: num('ex.entryMultiple', lang),
    leverage: num('ex.leverage', lang),
    ev: num('ex.ev0', lang),
    debt: num('ex.debt0', lang),
    equity: num('ex.eq0', lang),
    equityShare: num('ex.equityShare', lang),
    debtShare: num('m04.debtShare', lang),
  };
}

/* ------------------------------------------------------------------ 04/2 Hebel-Puffer */

export interface LeverColumn {
  key: 'lev0' | 'lev5' | 'lev65';
  lev: string;
  /** Debt and equity at entry as shares of the chart height. */
  debt: number;
  equity: number;
  /** EV change as a share of the chart height: gain (base case) and loss (downside). */
  gain: number;
  loss: number;
  buffer: string;
  eq0: string;
  up: string;
  down: string;
}

export interface LeverModel {
  columns: LeverColumn[];
  /** EV at entry as a share of the chart height. */
  ev0: number;
  evUp: string;
  evDown: string;
  evUpChange: string;
  evDownChange: string;
  /** States: 0 = base case, 1 = downside. */
  defaultState: number;
}

/** Three leverage levels, same EV move, different equity move (m04 section 2). */
export function leverBuffer(lang: Lang = 'de'): LeverModel {
  const c = EXAMPLE_COMPANY;
  const levs = [
    ['lev0', val('m04.lev0.lev')],
    ['lev5', val('m04.lev5.lev')],
    ['lev65', val('m04.lev65.lev')],
  ] as const;
  const up = lbo({ ...c, paydown: 0 });
  const down = lbo({ ...c, g: 0, mOut: c.mIn - 2, paydown: 0 });
  const H = up.evT;
  const columns = levs.map(([key, lev]) => {
    const r = lbo({ ...c, lev, paydown: 0 });
    return {
      key,
      lev: num(`m04.${key}.lev`, lang),
      debt: r.debt0 / H,
      equity: r.eq0 / H,
      gain: (up.evT - r.ev0) / H,
      loss: (r.ev0 - down.evT) / H,
      buffer: num(`m04.${key}.buffer`, lang),
      eq0: num(`m04.${key}.eq0`, lang),
      up: num(`m04.${key}.up`, lang),
      down: num(`m04.${key}.down`, lang),
    };
  });
  return {
    columns,
    ev0: up.ev0 / H,
    evUp: num('m04.upEvT', lang),
    evDown: num('m04.downEvT', lang),
    evUpChange: num('m04.upEvChange', lang),
    evDownChange: num('m04.downEvChange', lang),
    defaultState: 1,
  };
}

/* ------------------------------------------------------------------ 05/1 Wohin der Gewinn geht */

export interface ProfitSplitModel {
  gross: string;
  parts: { id: 'lp' | 'carry' | 'fees'; share: number; pct: string; amount: string }[];
  gpPct: string;
  /** Carry rate of the contract, as a share from the right edge (marker). */
  carryRate: number;
  carryRatePct: string;
}

/** Gross profit of the example fund split into LP net profit, carry and fees (m05 section 1). */
export function profitSplit(lang: Lang = 'de'): ProfitSplitModel {
  const { rows, summary: s } = exampleFund();
  const gross = rows.reduce((a, r) => a + r.distGross - r.invest, 0);
  const lp = s.lpDistributions - s.paidIn;
  return {
    gross: num('m05.grossProfit', lang),
    parts: [
      {
        id: 'lp',
        share: lp / gross,
        pct: num('m05.lpShareGross', lang),
        amount: num('ex.netProfit', lang),
      },
      {
        id: 'carry',
        share: s.carry / gross,
        pct: num('m05.carryShareGross', lang),
        amount: num('ex.carryTotal', lang),
      },
      {
        id: 'fees',
        share: s.fees / gross,
        pct: num('m05.feeShareGross', lang),
        amount: num('ex.fees', lang),
      },
    ],
    gpPct: num('m05.gpShareGross', lang),
    carryRate: EXAMPLE_FUND.carry,
    carryRatePct: num('ex.carry', lang),
  };
}

/* ------------------------------------------------------------------ 07/1 Potenzgesetz */

export type VcGroup = 'loss' | 'back' | 'good' | 'top';

export interface PowerLawModel {
  /** One entry per company, in portfolio order. */
  companies: { group: VcGroup; multiple: string }[];
  groups: {
    id: VcGroup;
    count: number;
    countLabel: string;
    proceeds: number;
    share: string;
    amount: string;
  }[];
  /** Largest proceeds of the bar scale (with the top company). */
  scale: number;
  invested: number;
  investedLabel: string;
  proceedsLabel: string;
  moic: string;
  moicWithoutTop: string;
  ticket: string;
}

/** Ten companies, one big winner (m07 power law thought experiment). */
export function powerLaw(lang: Lang = 'de'): PowerLawModel {
  const ids: VcGroup[] = ['loss', 'back', 'good', 'top'];
  const groups = ids.map((id) => ({
    id,
    count: val(`m07.vc.${id}.count`),
    countLabel: num(`m07.vc.${id}.count`, lang),
    proceeds: val(`m07.vc.${id}.proceeds`),
    share: num(`m07.vc.${id}.share`, lang),
    amount: num(`m07.vc.${id}.proceeds`, lang),
  }));
  const companies = ids.flatMap((id) =>
    Array.from({ length: val(`m07.vc.${id}.count`) }, () => ({
      group: id,
      multiple: num(`m07.vc.${id}.multiple`, lang),
    })),
  );
  return {
    companies,
    groups,
    scale: val('m07.vcProceeds'),
    invested: val('m07.vcInvested'),
    investedLabel: num('m07.vcInvested', lang),
    proceedsLabel: num('m07.vcProceeds', lang),
    moic: num('m07.vcMoic', lang),
    moicWithoutTop: num('m07.vcWithoutTop', lang),
    ticket: num('m07.vcTicket', lang),
  };
}

/** Proceeds without the largest single company, as used by the «ohne Treffer» state. */
export function proceedsWithoutTop(m: PowerLawModel): number {
  const top = m.groups.find((g) => g.id === 'top')!;
  return m.scale - top.proceeds / top.count;
}

/* ------------------------------------------------------------------ 08/3 Renditetreppe */

export interface YieldStep {
  id: 'base' | 'spread' | 'coupon' | 'fee' | 'el' | 'net';
  /** Bottom and top of the bar as shares of the scale. */
  from: number;
  to: number;
  kind: 'up' | 'down' | 'total';
  label: string;
}

/** Bridge base rate + spread = coupon + fee/T − EL = net yield (m08 section 3). */
export function yieldStairs(lang: Lang = 'de'): {
  steps: YieldStep[];
  pd: string;
  lgd: string;
  feeYears: string;
} {
  const base = val('m08.base');
  const spread = val('m08.spread');
  const cpn = coupon(base, spread);
  const feePa = val('m08.feePa');
  const el = expectedLoss(val('m08.pd'), val('m08.lgd'));
  const top = cpn + feePa;
  const s = (x: number) => x / top;
  return {
    steps: [
      { id: 'base', from: 0, to: s(base), kind: 'up', label: num('m08.base', lang) },
      { id: 'spread', from: s(base), to: s(cpn), kind: 'up', label: num('m08.spread', lang) },
      { id: 'coupon', from: 0, to: s(cpn), kind: 'total', label: num('m08.coupon', lang) },
      { id: 'fee', from: s(cpn), to: s(top), kind: 'up', label: num('m08.feePa', lang) },
      { id: 'el', from: s(top - el), to: s(top), kind: 'down', label: num('m08.el', lang) },
      { id: 'net', from: 0, to: s(top - el), kind: 'total', label: num('m08.net', lang) },
    ],
    pd: num('m08.pd', lang),
    lgd: num('m08.lgd', lang),
    feeYears: num('m08.feeYears', lang),
  };
}

/* ------------------------------------------------------------------ 10/3 Denominator-Effekt */

export interface DenomState {
  drop: string;
  /** Portfolio size after the drop, per 100 before (as a share of 1). */
  total: number;
  /** Private share of the portfolio after the drop. */
  share: number;
  shareLabel: string;
  restLabel: string;
  totalLabel: string;
}

export interface DenomModel {
  before: number;
  beforeLabel: string;
  pm: string;
  hundred: string;
  restBefore: string;
  states: DenomState[];
  defaultState: number;
}

/**
 * Denominator effect for three market drops; the middle one is the m10 example. Amounts per 100
 * of portfolio, private NAV unchanged.
 */
export function denominator(lang: Lang = 'de'): DenomModel {
  const s = val('m10.denomBefore');
  const d = val('m10.denomDrop');
  const drops = [d / 2, d, d * 2];
  const per100 = (x: number) => fmtNumber(x, lang, { digits: 0 });
  return {
    before: s,
    beforeLabel: num('m10.denomBefore', lang),
    pm: num('m10.denomPm', lang),
    hundred: fmtNumber(100, lang),
    restBefore: num('m10.denomRestBefore', lang),
    states: drops.map((x) => {
      const rest = (1 - s) * (1 - x);
      return {
        drop: fmtPct(-x, 0, false, lang),
        total: s + rest,
        share: denominatorEffect(s, x),
        shareLabel: fmtPct(denominatorEffect(s, x), 1, false, lang),
        restLabel: per100(100 * rest),
        totalLabel: per100(100 * (s + rest)),
      };
    }),
    defaultState: 1,
  };
}

/* ------------------------------------------------------------------ 03/2 Kassenbuch, 01/1 */

export interface CashYear {
  t: number;
  year: string;
  /** Call (down) and distribution (up) as shares of the largest absolute yearly flow. */
  call: number;
  dist: number;
  /** Cumulative net cash flow (J-curve) as a share of the largest |cum| (signed). */
  cum: number;
  /** Capital still tied up: max(0, −cum) as a share of the trough. */
  tied: number;
  labels: { call: string; dist: string; cum: string };
}

export interface CashbookModel {
  years: CashYear[];
  troughYear: number;
  breakEvenYear: number;
  trough: string;
  troughYearLabel: string;
  troughAbs: string;
  breakEvenLabel: string;
  life: string;
  /** Scale of the J-curve: largest |cum| over the largest flow (both panels share zero). */
  cumScale: number;
}

/** Twelve years of the example fund: calls, distributions and the J-curve (m03, ex). */
export function cashbook(lang: Lang = 'de'): CashbookModel {
  const { rows, summary: s } = exampleFund();
  const maxFlow = Math.max(...rows.map((r) => Math.max(r.call, r.lpDist)));
  const maxCum = Math.max(...rows.map((r) => Math.abs(r.cumNet)));
  const trough = -s.trough.value;
  return {
    years: rows.map((r) => ({
      t: r.t,
      year: fmtYear(r.t, true, lang),
      call: r.call / maxFlow,
      dist: r.lpDist / maxFlow,
      cum: r.cumNet / maxCum,
      tied: Math.max(0, -r.cumNet) / trough,
      labels: {
        call: money(r.call, lang),
        dist: money(r.lpDist, lang),
        cum: money(r.cumNet, lang),
      },
    })),
    troughYear: s.trough.year,
    breakEvenYear: s.breakEvenYear ?? rows.length,
    trough: num('ex.trough', lang),
    troughYearLabel: num('ex.troughYear', lang),
    troughAbs: num('m03.troughAbs', lang),
    breakEvenLabel: num('ex.breakEvenYear', lang),
    life: num('ex.life', lang),
    cumScale: maxCum / maxFlow,
  };
}

/* ------------------------------------------------------------------ 03/4 Frühe IRR täuscht */

export interface IrrYear {
  year: string;
  /** Interim IRR (null in year 1), DPI and TVPI. */
  irr: number | null;
  irrLabel: string;
  dpi: number;
  tvpi: number;
  dpiLabel: string;
  tvpiLabel: string;
}

/** Interim IRR, DPI and TVPI per year of the example fund (03/4). */
export function interimIrr(lang: Lang = 'de'): {
  years: IrrYear[];
  /** Largest |IRR| and largest TVPI, for the two scales. */
  irrScale: number;
  multScale: number;
  netIrr: string;
  netIrrValue: number;
} {
  const { rows, summary: s } = exampleFund();
  const years = rows.map((r) => ({
    year: fmtYear(r.t, true, lang),
    irr: r.irr,
    irrLabel: r.irr === null ? '–' : fmtPct(r.irr, 1, false, lang),
    dpi: r.dpi,
    tvpi: r.tvpi,
    dpiLabel: fmtMultiple(r.dpi, 2, lang),
    tvpiLabel: fmtMultiple(r.tvpi, 2, lang),
  }));
  return {
    years,
    irrScale: Math.max(...rows.map((r) => Math.abs(r.irr ?? 0))),
    multScale: Math.max(...rows.map((r) => r.tvpi)),
    netIrr: num('ex.netIrr', lang),
    netIrrValue: s.netIrr ?? 0,
  };
}

/* ------------------------------------------------------------------ 05/4 Zwei Deals */

/** American vs. European carry on the two-deal example (m05 section 4). */
export function twoDeals(lang: Lang = 'de') {
  return {
    years: val('m05.bYear'),
    aYear: val('m05.aYear'),
    bYear: val('m05.bYear'),
    euYear: val('m05.euCarryYear'),
    aYearLabel: num('m05.aYear', lang),
    bYearLabel: num('m05.bYear', lang),
    aOut: num('m05.aOut', lang),
    aMoic: num('m05.aMoic', lang),
    bOut: num('m05.bOut', lang),
    bMoic: num('m05.bMoic', lang),
    dealIn: num('m05.dealIn', lang),
    amCarry: num('m05.amCarry', lang),
    clawback: num('m05.clawback', lang),
    allowed: num('m05.allowed', lang),
    euCarry: num('m05.euCarry', lang),
    gross: num('ex.grossMoic', lang),
    net: num('ex.netTvpi', lang),
    grossIrr: num('ex.grossIrr', lang),
    netIrr: num('ex.netIrr', lang),
    gap: num('m05.moicGap', lang),
  };
}

/* ------------------------------------------------------------------ 06/4 IRR-Kosmetik */

/** Subscription line: same deal, later payment, higher IRR, lower multiple (m06 section 4). */
export function subLineModel(lang: Lang = 'de') {
  const years = val('m06.slYears');
  return {
    years,
    delay: val('m06.slDelay'),
    yearsLabel: num('m06.slYears', lang),
    yearLabels: Array.from({ length: years + 1 }, (_, t) => fmtYear(t, true, lang)),
    base: num('m06.base', lang),
    paid: num('m06.slPaidIn', lang),
    back: num('m06.back', lang),
    delayLabel: num('m06.slDelay', lang),
    irrWithout: num('m06.slIrrWithout', lang),
    irrWith: num('m06.slIrrWith', lang),
    moicWithout: num('m06.slMoicWithout', lang),
    moicWith: num('m06.slMoicWith', lang),
    /** IRR bar lengths relative to the larger one. */
    irrShare: [val('m06.slIrrWithout') / val('m06.slIrrWith'), 1],
    /** Holding period of the LP money with and without the line, as shares of the deal. */
    hold: [1, (years - val('m06.slDelay')) / years],
  };
}

/* ------------------------------------------------------------------ 08/4 PIK-Schneeball */

/** Debt with cash interest (flat) vs. PIK interest (compounding), per year (m08, ex). */
export function pikSnowball(lang: Lang = 'de') {
  const loan = val('ex.debt0');
  const rate = val('m08.mezzCoupon');
  const years = val('ex.holding');
  const balances = Array.from({ length: years + 1 }, (_, t) => loan * (1 + rate) ** t);
  const top = balances[years]!;
  return {
    years: balances.map((b, t) => ({
      year: fmtYear(t, true, lang),
      pik: b / top,
      cash: loan / top,
      label: fmtMio(b, 'USD', 0, false, lang),
    })),
    loan: num('ex.debt0', lang),
    rate: num('m08.mezzCoupon', lang),
    end: num('m08.pikEnd', lang),
    holding: num('ex.holding', lang),
    endValue: top,
  };
}

/** Mio. label used by figures that show USD millions from the LBO core. */
export const mio = (usdMio: number, lang: Lang = 'de', digits = 0): string =>
  fmtMio(usdMio * 1e6, 'USD', digits, false, lang);
