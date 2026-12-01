/**
 * Numbers of module 04 «Buyout & LBO» for <Num of="m04.…" />. Everything is computed with
 * lbo() from the calculation core, starting from the example company (EXAMPLE_COMPANY).
 * Example values, no market data.
 */
import { EXAMPLE_COMPANY, lbo, type LboParams, type LboResult } from '@/lib/pm';
import type { NumTable } from './types';

const c = EXAMPLE_COMPANY;
const base = lbo(c);
const mio = (usdMio: number, digits = 1) => ({ value: usdMio * 1e6, kind: 'mio' as const, digits });

/* ---------- Section 2: leverage 0× vs 5× vs 6.5×, without paydown and interest ---------- */
/** Leverage of the lab scenario «Mehr Hebel». */
const MORE_LEVERAGE = 6.5;
/** Downside: no EBITDA growth and an exit multiple two turns below entry. */
const DOWN: Partial<LboParams> = { g: 0, mOut: c.mIn - 2 };
const LEVELS = [
  { key: 'lev0', lev: 0 },
  { key: 'lev5', lev: c.lev },
  { key: 'lev65', lev: MORE_LEVERAGE },
] as const;

const levTable: NumTable = {};
for (const { key, lev } of LEVELS) {
  const up = lbo({ ...c, lev, paydown: 0 });
  const down = lbo({ ...c, ...DOWN, lev, paydown: 0 });
  levTable[`m04.${key}.lev`] = { value: lev, kind: 'multiple', digits: lev % 1 ? 1 : 0 };
  levTable[`m04.${key}.eq0`] = mio(up.eq0, 0);
  levTable[`m04.${key}.debt0`] = mio(up.debt0, 0);
  levTable[`m04.${key}.buffer`] = {
    value: up.eq0 / up.ev0,
    kind: 'pct',
    digits: 0,
    note: 'equity share of EV: how far EV may fall before equity is gone',
  };
  levTable[`m04.${key}.evToEq`] = {
    value: up.ev0 / up.eq0,
    kind: 'num',
    digits: 2,
    note: 'EV / equity = leverage factor on the equity return',
  };
  levTable[`m04.${key}.up`] = {
    value: up.moic - 1,
    kind: 'pct',
    digits: 0,
    sign: true,
    note: 'equity change, base case without paydown',
  };
  levTable[`m04.${key}.down`] = {
    value: down.moic - 1,
    kind: 'pct',
    digits: 0,
    sign: true,
    note: 'equity change, downside without paydown',
  };
  levTable[`m04.${key}.loss`] = {
    value: 1 - down.moic,
    kind: 'pct',
    digits: 0,
    note: 'equity loss in the downside, as a positive share',
  };
}
const up5 = lbo({ ...c, paydown: 0 });
const down5 = lbo({ ...c, ...DOWN, paydown: 0 });

/* ---------- Section 3: scenarios of the LBO-Labor ---------- */
const multipleDown = lbo({ ...c, mOut: c.mIn - 2 });
const noGrowth = lbo({ ...c, g: 0 });
const moreLeverage = lbo({ ...c, lev: MORE_LEVERAGE });
const total = (r: LboResult) => r.growth + r.multiple + r.delever;

export const nums: NumTable = {
  /* section 1: purchase price */
  'm04.debtShare': {
    value: base.debt0 / base.ev0,
    kind: 'pct',
    digits: 0,
    note: 'debt share of EV',
  },

  /* section 2: leverage */
  ...levTable,
  'm04.upEvT': { ...mio(up5.evT), note: 'EV at exit, base case' },
  'm04.upEvChange': {
    value: up5.evT / up5.ev0 - 1,
    kind: 'pct',
    digits: 0,
    sign: true,
    note: 'EV change, base case',
  },
  'm04.downMOut': { value: c.mIn - 2, kind: 'multiple', digits: 0, note: 'exit multiple down' },
  'm04.downEvT': { ...mio(down5.evT, 0), note: 'EV at exit, downside' },
  'm04.downEvChange': {
    value: down5.evT / down5.ev0 - 1,
    kind: 'pct',
    digits: 0,
    sign: true,
    note: 'EV change, downside',
  },
  'm04.downEvLoss': {
    value: 1 - down5.evT / down5.ev0,
    kind: 'pct',
    digits: 0,
    note: 'EV loss in the downside, as a positive share',
  },
  'm04.downEq5': { ...mio(down5.eqT, 0), note: 'equity at exit, downside, leverage 5×' },

  /* section 3: bridge of the base case */
  'm04.ebitdaGain': { ...mio(base.ebitdaT - c.ebitda0), note: 'EBITDA gain' },
  'm04.valueCreation': { ...mio(total(base)), note: 'growth + multiple + delever' },
  'm04.shareGrowth': {
    value: base.growth / total(base),
    kind: 'pct',
    digits: 0,
    note: 'share of growth in value creation',
  },
  'm04.shareDelever': {
    value: base.delever / total(base),
    kind: 'pct',
    digits: 0,
    note: 'share of deleveraging in value creation',
  },
  'm04.paydownYear': { ...mio(base.debt0 * c.paydown, 0), note: 'debt repaid per year' },

  /* section 3: scenario «Multiple −2×» */
  'm04.mdDelta': { value: -2, kind: 'multiple', digits: 0, note: 'label «Multiple −2×»' },
  'm04.mdMOut': { value: c.mIn - 2, kind: 'multiple', digits: 0 },
  'm04.mdMultiple': { ...mio(multipleDown.multiple), note: 'bridge: multiple effect' },
  'm04.mdEqT': mio(multipleDown.eqT),
  'm04.mdMoic': { value: multipleDown.moic, kind: 'multiple' },
  'm04.mdIrr': { value: multipleDown.irr, kind: 'pct' },

  /* section 3: scenario «Nullwachstum» */
  'm04.ngEqT': mio(noGrowth.eqT),
  'm04.ngMoic': { value: noGrowth.moic, kind: 'multiple' },
  'm04.ngIrr': { value: noGrowth.irr, kind: 'pct' },

  /* section 3: scenario «Mehr Hebel» */
  'm04.mlLev': { value: MORE_LEVERAGE, kind: 'multiple', digits: 1 },
  'm04.mlEq0': mio(moreLeverage.eq0, 0),
  'm04.mlMoic': { value: moreLeverage.moic, kind: 'multiple' },
  'm04.mlIrr': { value: moreLeverage.irr, kind: 'pct' },
  'm04.mlDelever': { ...mio(moreLeverage.delever), note: 'deleveraging with 6.5× leverage' },
};
