/**
 * Numbers of module 08 (Private Credit) for <Num of="m08.…" />: the capital stack of the
 * Kapitalstruktur-Stack (§8.6), the reference coupon and expected loss, the net yield and a loan
 * to the Beispielfirma. Everything is computed by the calculation core (src/lib/pm/credit.ts)
 * with the starting values of the lab (src/lib/labs/kapitalstruktur.ts). Example values, no
 * market data.
 */
import {
  capitalStackLoss,
  coupon,
  DEFAULT_TRANCHES,
  EXAMPLE_COMPANY,
  expectedLoss,
  lbo,
  netYield,
  unitrancheCoupon,
} from '@/lib/pm';
import {
  CS_DEFAULTS,
  CS_SCENARIOS,
  elGrid,
  MEZZ_PREMIUM,
  NET_YIELD_YEARS,
} from '@/lib/labs/kapitalstruktur';
import type { NumTable } from './types';

const d = CS_DEFAULTS;
const [senior, mezz, equity] = DEFAULT_TRANCHES.map(([, size]) => size) as [number, number, number];

/* ---------- Loss per tranche in the three reference scenarios (−20 %, −50 %, −70 %) ---------- */
const drop = (id: 'light' | 'severe' | 'total') => CS_SCENARIOS.find((s) => s.id === id)!.drop;
const losses: NumTable = {};
for (const id of ['light', 'severe', 'total'] as const) {
  const l = capitalStackLoss(drop(id));
  const cap = id[0]!.toUpperCase() + id.slice(1);
  losses[`m08.drop${cap}`] = { value: drop(id), kind: 'pct', digits: 0, note: `EV decline ${id}` };
  losses[`m08.loss${cap}Eq`] = { value: l.Equity ?? 0, kind: 'pct', digits: 0 };
  losses[`m08.loss${cap}Mz`] = { value: l.Mezzanine ?? 0, kind: 'pct', digits: 0 };
  losses[`m08.loss${cap}Sn`] = { value: l.Senior ?? 0, kind: 'pct', digits: 0 };
}

/* ---------- Yield of a loan (reference: 3.75 % + 5.25 % = 9.00 %, EL 2 % × 40 % = 0.80 %) ---------- */
const cpn = coupon(d.base, d.spread);
const el = expectedLoss(d.pd, d.lgd);
const feePa = d.fee / NET_YIELD_YEARS;
const net = netYield({
  base: d.base,
  spread: d.spread,
  upfrontFee: d.fee,
  years: NET_YIELD_YEARS,
  pd: d.pd,
  lgd: d.lgd,
});
const mezzCoupon = cpn + MEZZ_PREMIUM;
const uniCoupon = unitrancheCoupon(
  { size: senior, coupon: cpn },
  { size: mezz, coupon: mezzCoupon },
);
/** The expected-loss grid of the lab (200 loans). */
const grid = elGrid(d.pd, d.lgd);

/* ---------- A loan to the Beispielfirma (debt at entry, module 04) ---------- */
const deal = lbo(EXAMPLE_COMPANY);
const loan = deal.debt0 * 1e6;
const ebitda = EXAMPLE_COMPANY.ebitda0 * 1e6;
const interest = cpn * loan;
/** Maintenance covenant of the example: debt / EBITDA at most 6.5× (example value). */
const COV_LEVERAGE = 6.5;
/** EBITDA decline of the stress example. */
const EBITDA_DROP = 0.25;
const ebitdaStress = ebitda * (1 - EBITDA_DROP);
const levStress = loan / ebitdaStress;
/** PIK example: the mezzanine coupon accrues for the holding period of the Beispielfirma. */
const pikEnd = loan * (1 + mezzCoupon) ** EXAMPLE_COMPANY.years;

export const nums: NumTable = {
  /* stack of the lab (share of enterprise value) */
  'm08.senior': { value: senior, kind: 'pct', digits: 0, note: 'senior share of EV' },
  'm08.mezz': { value: mezz, kind: 'pct', digits: 0, note: 'mezzanine share of EV' },
  'm08.equity': { value: equity, kind: 'pct', digits: 0, note: 'equity share of EV' },
  'm08.cushion': {
    value: equity + mezz,
    kind: 'pct',
    digits: 0,
    note: 'cushion below senior: equity + mezzanine',
  },
  ...losses,

  /* coupon, fee, expected loss, net yield */
  'm08.base': { value: d.base, kind: 'pct', digits: 2, note: 'base rate (example)' },
  'm08.spread': { value: d.spread, kind: 'pct', digits: 2 },
  'm08.coupon': { value: cpn, kind: 'pct', digits: 2, note: 'coupon = base + spread' },
  'm08.fee': { value: d.fee, kind: 'pct', digits: 0, note: 'upfront fee / OID' },
  'm08.price': { value: 1 - d.fee, kind: 'pct', digits: 0, note: 'payout per 100 of nominal' },
  'm08.feeYears': { value: NET_YIELD_YEARS, kind: 'years', note: 'fee spread over' },
  'm08.feePa': { value: feePa, kind: 'pct', digits: 2, note: 'upfront fee per year' },
  'm08.pd': { value: d.pd, kind: 'pct', digits: 0, note: 'probability of default p.a.' },
  'm08.lgd': { value: d.lgd, kind: 'pct', digits: 0, note: 'loss given default' },
  'm08.recovery': { value: 1 - d.lgd, kind: 'pct', digits: 0, note: 'recovery rate = 1 − LGD' },
  'm08.el': { value: el, kind: 'pct', digits: 2, note: 'expected loss = PD × LGD' },
  'm08.net': { value: net, kind: 'pct', digits: 2, note: 'net yield p.a.' },
  'm08.loans': { value: grid.n, kind: 'num', digits: 0, note: 'loans in the EL grid' },
  'm08.defaults': { value: grid.defaults, kind: 'num', digits: 0, note: 'defaults in the grid' },
  'm08.lostLoans': { value: grid.lost, kind: 'num', digits: 1, note: 'loans lost in the grid' },
  'm08.mezzCoupon': { value: mezzCoupon, kind: 'pct', digits: 2, note: 'example of the lab' },
  'm08.uniCoupon': { value: uniCoupon, kind: 'pct', digits: 2, note: 'blended unitranche coupon' },

  /* a loan to the Beispielfirma */
  'm08.interest': { value: interest, kind: 'mio', digits: 0, note: 'interest p.a. on debt0' },
  'm08.payout': { value: (1 - d.fee) * loan, kind: 'mio', digits: 0, note: 'cash paid out' },
  'm08.elAmount': { value: el * loan, kind: 'mio', digits: 1, note: 'expected loss p.a.' },
  'm08.covLev': { value: COV_LEVERAGE, kind: 'multiple', digits: 1, note: 'covenant (example)' },
  'm08.headroom': {
    value: 1 - deal.debt0 / EXAMPLE_COMPANY.ebitda0 / COV_LEVERAGE,
    kind: 'pct',
    digits: 0,
    note: 'EBITDA may fall this much before the covenant breaks',
  },
  'm08.ebitdaDrop': { value: EBITDA_DROP, kind: 'pct', digits: 0, note: 'stress example' },
  'm08.ebitdaStress': { value: ebitdaStress, kind: 'mio', digits: 0 },
  'm08.levStress': {
    value: levStress,
    kind: 'multiple',
    digits: 1,
    note: 'debt / stressed EBITDA',
  },
  'm08.pikEnd': { value: pikEnd, kind: 'mio', digits: 0, note: 'debt after 5 years of PIK' },
};
