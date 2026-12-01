/**
 * Numbers of module 09 (Secondaries, Co-Invest & Evergreen) for <Num of="m09.…" />.
 * Example values, no market data. Everything is computed by the calculation core
 * (src/lib/pm/secondaries.ts, evergreen.ts, fund.ts, waterfall.ts, lbo.ts).
 * - Secondary-Rechner: reference case of the Python reference (85 % of NAV, +8 % p.a., 3 years).
 * - The Beispiel-LP sells its stake in the example fund at the end of year 4.
 * - Co-invest: the Beispielfirma deal without fees and carry vs. through the fund's waterfall.
 * - Gate-Simulator: reference quarter (12 % requests, 5 % gate) and the lab scenarios.
 */
import {
  DEFAULT_GATE_SIM,
  EXAMPLE_COMPANY,
  EXAMPLE_FUND,
  exampleFund,
  gate,
  irr,
  lbo,
  redemptionWave,
  secondaryDiscount,
  simulateGate,
  singleDealWaterfall,
} from '@/lib/pm';
import type { NumTable } from './types';

/* ---------- Secondary-Rechner: reference case ---------- */
const PRICE = 0.85;
const GROWTH = 0.08;
const YEARS = 3;
const LONG_YEARS = 8;
const sec = secondaryDiscount(PRICE, GROWTH, YEARS);
const sec1 = secondaryDiscount(PRICE, GROWTH, 1);
const secLong = secondaryDiscount(PRICE, GROWTH, LONG_YEARS);

/* ---------- The Beispiel-LP sells its stake at the end of year 4 ---------- */
const { rows } = exampleFund();
const f = EXAMPLE_FUND;
const SALE_YEAR = 4;
const atSale = rows[SALE_YEAR - 1]!;
const saleNav = atSale.netNav;
const later = rows.slice(SALE_YEAR);
const earlier = rows.slice(0, SALE_YEAR);

/** Buyer: pays price · NAV at the end of the sale year, then pays later calls, gets later distributions. */
function buyer(price: number) {
  const paid = price * saleNav;
  const flows = [-paid, ...later.map((r) => r.lpDist - r.call)];
  let cum = 0;
  let breakEven: number | null = null;
  flows.forEach((cf, i) => {
    cum += cf;
    if (breakEven === null && i > 0 && cum >= 0) breakEven = i;
  });
  const dists = later.reduce((a, r) => a + r.lpDist, 0);
  const calls = later.reduce((a, r) => a + r.call, 0);
  return { paid, irr: irr(flows) ?? 0, tvpi: dists / (paid + calls), breakEven: breakEven ?? 0 };
}

/** Seller: its own cash flows of years 1..SALE_YEAR plus the price at the end of the sale year. */
function seller(price: number) {
  const flows = earlier.map((r) => r.lpDist - r.call);
  flows[flows.length - 1]! += price * saleNav;
  return irr(flows) ?? 0;
}

const buyDisc = buyer(PRICE);
const buyPar = buyer(1);

/** Years until the Beispiel-LP (first investor, from year 0) has its money back. */
const lpBreakEven = (() => {
  let cum = 0;
  for (const r of rows) {
    cum += r.lpDist - r.call;
    if (cum >= 0) return r.t;
  }
  return 0;
})();

/* ---------- Co-invest in the Beispielfirma ---------- */
const deal = lbo(EXAMPLE_COMPANY);
const viaFund = singleDealWaterfall(
  1,
  deal.moic,
  EXAMPLE_COMPANY.years,
  f.hurdle,
  f.carry,
  f.catchUp,
);

/* ---------- Gate-Simulator ---------- */
const REQ = 0.12;
const CAP = 0.05;
const g = gate(REQ, CAP);
const nav0 = DEFAULT_GATE_SIM.startNav;
const basis = simulateGate({ requestsPct: REQ, gatePct: CAP });
const wave = redemptionWave();
const waveRun = simulateGate({ requestsPct: wave, gatePct: CAP });
const noGateRun = simulateGate({ requestsPct: wave, gatePct: 1 });
const waveMaxQueue = waveRun.quarters.reduce((m, q) => Math.max(m, q.queued), 0);
const noGateSales = noGateRun.quarters.reduce((a, q) => a + q.fromSales, 0);

export const nums: NumTable = {
  /* Secondary-Rechner */
  'm09.secPrice': { value: PRICE, kind: 'pct', digits: 0, note: 'price in % of NAV' },
  'm09.secPricePer100': {
    value: 100 * PRICE,
    kind: 'num',
    digits: 0,
    note: 'price per 100 of NAV',
  },
  'm09.secDiscount': { value: 1 - PRICE, kind: 'pct', digits: 0, note: 'discount to NAV' },
  'm09.secGrowth': { value: GROWTH, kind: 'pct', digits: 0, note: 'NAV growth p.a.' },
  'm09.secYears': { value: YEARS, kind: 'years' },
  'm09.secNavPer100': {
    value: 100 / PRICE,
    kind: 'num',
    digits: 1,
    note: 'NAV received for 100 invested',
  },
  'm09.secUplift': { value: 1 / PRICE - 1, kind: 'pct', digits: 1, note: 'day-one NAV uplift' },
  'm09.secMoic': { value: sec.moic, kind: 'multiple', digits: 3 },
  'm09.secIrr': { value: sec.irr, kind: 'pct', digits: 2 },
  'm09.secMoicPar': { value: sec.proceeds, kind: 'multiple', digits: 3, note: 'bought at NAV' },
  'm09.secIrrPar': { value: sec.irrAtPar, kind: 'pct', digits: 2, note: 'bought at NAV' },
  'm09.secIrr1': { value: sec1.irr, kind: 'pct', digits: 2, note: 'held 1 year' },
  'm09.secYearsLong': { value: LONG_YEARS, kind: 'years' },
  'm09.secIrrLong': { value: secLong.irr, kind: 'pct', digits: 2, note: 'held 8 years' },

  /* Beispiel-LP sells in year 4 */
  'm09.saleYear': { value: SALE_YEAR, kind: 'year' },
  'm09.saleNav': { value: saleNav, kind: 'money', note: 'net NAV of the stake, end of year 4' },
  'm09.saleUnfunded': {
    value: f.commitment - atSale.pic,
    kind: 'money',
    note: 'open commitment the buyer takes over',
  },
  'm09.salePrice': { value: buyDisc.paid, kind: 'money', note: 'price at 85 % of NAV' },
  'm09.sellerIrr': { value: seller(PRICE), kind: 'pct', digits: 1, note: 'seller, at 85 %' },
  'm09.sellerIrrPar': { value: seller(1), kind: 'pct', digits: 1, note: 'seller, at NAV' },
  'm09.buyerIrr': { value: buyDisc.irr, kind: 'pct', digits: 1, note: 'buyer, at 85 %' },
  'm09.buyerIrrPar': { value: buyPar.irr, kind: 'pct', digits: 1, note: 'buyer, at NAV' },
  'm09.buyerTvpi': { value: buyDisc.tvpi, kind: 'multiple', note: 'buyer, at 85 %' },
  'm09.buyerTvpiPar': { value: buyPar.tvpi, kind: 'multiple', note: 'buyer, at NAV' },
  'm09.buyerBreakEven': {
    value: buyDisc.breakEven,
    kind: 'years',
    note: 'years until the buyer has its money back, at 85 %',
  },
  'm09.lpBreakEven': {
    value: lpBreakEven,
    kind: 'years',
    note: 'years until the Beispiel-LP has its money back, as first investor',
  },
  'm09.buyerBreakEvenPar': {
    value: buyPar.breakEven,
    kind: 'years',
    note: 'years until the buyer has its money back, at NAV',
  },

  /* Co-invest */
  'm09.coLpMoic': {
    value: viaFund.lpMoic,
    kind: 'multiple',
    note: 'deal via the fund, after carry',
  },
  'm09.coLpIrr': { value: viaFund.lpIrr, kind: 'pct', digits: 1, note: 'deal via the fund' },

  /* Gate: one quarter (reference) */
  'm09.gateReq': { value: REQ, kind: 'pct', digits: 0, note: 'requests, share of NAV' },
  'm09.gateCap': { value: CAP, kind: 'pct', digits: 0, note: 'gate per quarter' },
  'm09.gatePaid': { value: g.paid, kind: 'pct', digits: 1, note: 'paid, share of NAV' },
  'm09.gateFill': { value: g.fill, kind: 'pct', digits: 1, note: 'paid / requested' },
  'm09.gateFillPer100': {
    value: 100 * g.fill,
    kind: 'num',
    digits: 1,
    note: 'paid per 100 requested',
  },
  'm09.gateQueue': { value: g.queued, kind: 'pct', digits: 1, note: 'queue, share of NAV' },

  /* Gate: eight quarters, scenario Basis (12 % every quarter, 10 % reserve) */
  'm09.gateReserve': { value: DEFAULT_GATE_SIM.reservePct, kind: 'pct', digits: 0 },
  'm09.gateQuarters': { value: DEFAULT_GATE_SIM.quarters, kind: 'num', digits: 0 },
  'm09.gateSaleQ': {
    value: basis.summary.firstSaleQuarter ?? 0,
    kind: 'num',
    digits: 0,
    note: 'first quarter with asset sales',
  },
  'm09.gateQueue8': {
    value: basis.summary.finalQueue / nav0,
    kind: 'pct',
    digits: 1,
    note: 'queue after 8 quarters, share of start NAV',
  },

  /* Gate: scenario Rücknahmewelle and Ohne Gate */
  'm09.waveCalm': { value: Math.min(...wave), kind: 'pct', digits: 0, note: 'normal requests' },
  'm09.wavePeak': {
    value: Math.max(...wave),
    kind: 'pct',
    digits: 0,
    note: 'requests in the wave',
  },
  'm09.waveMaxQueue': { value: waveMaxQueue / nav0, kind: 'pct', digits: 1 },
  'm09.noGatePaid': { value: noGateRun.summary.totalPaid / nav0, kind: 'pct', digits: 1 },
  'm09.noGateSales': {
    value: noGateSales / nav0,
    kind: 'pct',
    digits: 1,
    note: 'paid from asset sales, share of start NAV',
  },
};
