/**
 * Numbers of module 07 (Spektrum) for <Num of="m07.…" />: a financing round (pre-money,
 * post-money, stake) and a thought experiment on the power law of venture returns (ten companies,
 * one big winner). Example values, no market data; the multiples come from the core (moic).
 */
import { moic } from '@/lib/pm';
import type { NumTable } from './types';

/* ---------- A financing round (Series A, example values) ---------- */
const PRE_MONEY = 20e6;
const ROUND = 5e6;
const postMoney = PRE_MONEY + ROUND;
const stake = ROUND / postMoney;

/* ---------- Power law: ten companies with USD 1 Mio. each (thought experiment) ---------- */
const TICKET = 1e6;
/** Outcome groups: number of companies and the multiple each one returns. */
const VC = {
  loss: { count: 5, multiple: 0 },
  back: { count: 2, multiple: 1 },
  good: { count: 2, multiple: 3 },
  top: { count: 1, multiple: 20 },
} as const;
type Group = keyof typeof VC;
const groups = Object.keys(VC) as Group[];
const count = groups.reduce((a, g) => a + VC[g].count, 0);
const invested = count * TICKET;
const proceedsOf = (g: Group) => VC[g].count * VC[g].multiple * TICKET;
const proceeds = groups.reduce((a, g) => a + proceedsOf(g), 0);
const withoutTop = proceeds - proceedsOf('top');

const perGroup: NumTable = {};
for (const g of groups) {
  perGroup[`m07.vc.${g}.count`] = { value: VC[g].count, kind: 'num', digits: 0 };
  perGroup[`m07.vc.${g}.multiple`] = { value: VC[g].multiple, kind: 'multiple', digits: 0 };
  perGroup[`m07.vc.${g}.proceeds`] = { value: proceedsOf(g), kind: 'mio', digits: 0 };
  perGroup[`m07.vc.${g}.share`] = {
    value: proceedsOf(g) / proceeds,
    kind: 'pct',
    digits: 0,
    note: 'share of all proceeds',
  };
}

export const nums: NumTable = {
  'm07.preMoney': { value: PRE_MONEY, kind: 'mio', digits: 0, note: 'valuation before the round' },
  'm07.round': { value: ROUND, kind: 'mio', digits: 0, note: 'new money in the round' },
  'm07.postMoney': { value: postMoney, kind: 'mio', digits: 0, note: 'pre-money + round' },
  'm07.roundStake': { value: stake, kind: 'pct', digits: 0, note: 'stake of the new investor' },
  'm07.oldStake': { value: 1 - stake, kind: 'pct', digits: 0, note: 'stake of the old owners' },

  ...perGroup,
  'm07.vcCount': { value: count, kind: 'num', digits: 0, note: 'companies in the portfolio' },
  'm07.vcTicket': { value: TICKET, kind: 'mio', digits: 0, note: 'invested per company' },
  'm07.vcInvested': { value: invested, kind: 'mio', digits: 0 },
  'm07.vcProceeds': { value: proceeds, kind: 'mio', digits: 0 },
  'm07.vcMoic': { value: moic(proceeds, invested), kind: 'multiple', digits: 1 },
  'm07.vcWithoutTop': {
    value: moic(withoutTop, invested),
    kind: 'multiple',
    digits: 1,
    note: 'portfolio multiple without the top company',
  },
};
