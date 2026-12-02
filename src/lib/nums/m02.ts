/**
 * Numbers of module 02 (Fondsstruktur) for <Num of="m02.…" />: the first five fund years of
 * the example fund, computed by the calculation core. Example values, no market data.
 */
import { EXAMPLE_FUND, exampleFund } from '@/lib/pm';
import type { NumTable } from './types';

const f = EXAMPLE_FUND;
const { rows } = exampleFund();
const ip = rows.slice(0, f.investPeriod);

/** Per year t = 1..5: call, fee, invested, paid in (cumulative), open commitment. */
const perYear: NumTable = {};
for (const r of ip) {
  perYear[`m02.y${r.t}.call`] = { value: r.call, kind: 'money', note: `call in year ${r.t}` };
  perYear[`m02.y${r.t}.fee`] = { value: r.fee, kind: 'money', note: `fee in year ${r.t}` };
  perYear[`m02.y${r.t}.invest`] = { value: r.invest, kind: 'money', note: `invested in ${r.t}` };
  perYear[`m02.y${r.t}.pic`] = { value: r.pic, kind: 'money', note: `paid in after ${r.t}` };
  perYear[`m02.y${r.t}.open`] = {
    value: f.commitment - r.pic,
    kind: 'money',
    note: `open commitment after year ${r.t}`,
  };
}

const sum = (n: number, k: 'fee' | 'invest') => rows.slice(0, n).reduce((a, r) => a + r[k], 0);

export const nums: NumTable = {
  ...perYear,
  'm02.investedBy3': { value: sum(3, 'invest'), kind: 'money', note: 'invested after year 3' },
  'm02.feesBy3': { value: sum(3, 'fee'), kind: 'money', note: 'fees paid after year 3' },
  'm02.investedBy5': { value: sum(5, 'invest'), kind: 'money', note: 'invested after year 5' },
  'm02.feesBy5': { value: sum(5, 'fee'), kind: 'money', note: 'fees in the investment period' },
  'm02.investedShare5': {
    value: sum(5, 'invest') / rows[4]!.pic,
    kind: 'pct',
    digits: 0,
    note: 'share of the paid-in capital invested after year 5',
  },
};
