/**
 * Section figures (src/components/figures/sec): every label a figure shows for the section's
 * example equals the <Num> of the same value in the text, shares add up, states are consistent.
 */
import { describe, expect, it } from 'vitest';
import {
  basins,
  cashbook,
  interimIrr,
  pikSnowball,
  subLineModel,
  twoDeals,
  commitment,
  denominator,
  leverBuffer,
  num,
  powerLaw,
  priceStack,
  profitSplit,
  proceedsWithoutTop,
  val,
  yieldStairs,
} from '@/components/figures/sec/model';
import { k, kVars, oVars } from '@/components/figures/sec/vars';

describe('05/2 Vier Becken', () => {
  const m = basins();
  const d = m.defaultState;
  const tier = (id: string) => m.tiers.find((t) => t.id === id)!;

  it('base case labels equal the numbers of the text', () => {
    expect(m.states[d]).toBe(num('m05.moic'));
    expect(m.proceeds[d]).toBe(num('m05.proceeds'));
    expect(tier('roc').lp[d]).toBe(num('m05.roc'));
    expect(tier('pref').lp[d]).toBe(num('m05.pref'));
    expect(tier('cu').gp[d]).toBe(num('m05.catchUp'));
    expect(tier('split').lp[d]).toBe(num('m05.lpSplit'));
    expect(tier('split').gp[d]).toBe(num('m05.gpSplit'));
    expect(m.states[0]).toBe(num('m05.missMoic'));
  });

  it('basins fill in order: a basin only receives water when the one before is full', () => {
    for (let s = 0; s < m.states.length; s++) {
      for (let i = 1; i < m.tiers.length; i++) {
        if (m.tiers[i]!.fill[s]! > 0) expect(m.tiers[i - 1]!.fill[s]).toBeCloseTo(1, 9);
      }
      for (const t of m.tiers) expect(t.fill[s]).toBeLessThanOrEqual(1 + 1e-9);
    }
    // missed hurdle: GP gets nothing, catch-up and split empty
    expect(tier('cu').fill[0]).toBe(0);
    expect(tier('split').fill[0]).toBe(0);
    expect(m.spills.map((sp) => sp[0])).toEqual([1, 0, 0]);
    // catch-up running: basin 3 partly full, split empty
    expect(tier('cu').fill[1]).toBeGreaterThan(0.2);
    expect(tier('cu').fill[1]).toBeLessThan(0.8);
    expect(tier('split').fill[1]).toBe(0);
    expect(m.spills.map((sp) => sp[1])).toEqual([1, 1, 0]);
    expect(m.spills.map((sp) => sp[d])).toEqual([1, 1, 1]);
    // LP layer of the split is 1 − carry of the split water
    const split = tier('split');
    expect(split.fillLp![d]! / split.fill[d]!).toBeCloseTo(1 - val('ex.carry'), 9);
  });
});

describe('02/3 Zusage-Speicher', () => {
  const m = commitment();
  it('year 3 equals the text, the three parts add up to the commitment', () => {
    const y = m.years[m.defaultState]!;
    expect(y.labels.invested).toBe(num('m02.investedBy3'));
    expect(y.labels.fees).toBe(num('m02.feesBy3'));
    expect(y.labels.pic).toBe(num('ex.calledBy3'));
    expect(y.labels.open).toBe(num('ex.uncalledAfter3'));
    expect(m.years[4]!.labels.invested).toBe(num('m02.investedBy5'));
    expect(m.commitment).toBe(num('ex.commitment'));
    for (const [i, yr] of m.years.entries()) {
      expect(yr.invested + yr.fees + yr.open).toBeCloseTo(1, 9);
      expect(yr.labels.open).toBe(num(`m02.y${i + 1}.open`));
      expect(yr.labels.call).toBe(num(`m02.y${i + 1}.call`));
    }
    expect(Math.max(...m.years.map((y) => y.call))).toBe(1);
  });
});

describe('04/1 Kaufpreis-Stapel', () => {
  it('blocks follow multiple and leverage, labels equal the text', () => {
    const m = priceStack();
    expect(m.blocks).toBe(val('ex.entryMultiple'));
    expect(m.debtBlocks).toBe(val('ex.leverage'));
    expect(m.ev).toBe(num('ex.ev0'));
    expect(m.debt).toBe(num('ex.debt0'));
    expect(m.equity).toBe(num('ex.eq0'));
    expect(m.equityShare).toBe(num('ex.equityShare'));
  });
});

describe('04/2 Hebel-Puffer', () => {
  it('same EV for all columns, equity moves with the lever', () => {
    const m = leverBuffer();
    for (const c of m.columns) {
      expect(c.debt + c.equity).toBeCloseTo(m.ev0, 9);
      expect(c.up).toBe(num(`m04.${c.key}.up`));
      expect(c.down).toBe(num(`m04.${c.key}.down`));
      expect(c.buffer).toBe(num(`m04.${c.key}.buffer`));
      // the EV loss is the same height for every column
      expect(c.loss).toBeCloseTo(m.columns[0]!.loss, 9);
      expect(c.loss).toBeLessThan(c.equity);
    }
    expect(m.ev0 + m.columns[0]!.gain).toBeCloseTo(1, 9);
    expect(m.evDown).toBe(num('m04.downEvT'));
    expect(m.evUp).toBe(num('m04.upEvT'));
  });
});

describe('05/1 Wohin der Gewinn geht', () => {
  it('three parts add up to the gross profit; labels equal the text', () => {
    const m = profitSplit();
    expect(m.parts.reduce((a, p) => a + p.share, 0)).toBeCloseTo(1, 6);
    expect(m.gross).toBe(num('m05.grossProfit'));
    expect(m.gpPct).toBe(num('m05.gpShareGross'));
    expect(m.parts.map((p) => p.amount)).toEqual([
      num('ex.netProfit'),
      num('ex.carryTotal'),
      num('ex.fees'),
    ]);
    expect(m.parts[1]!.share + m.parts[2]!.share).toBeGreaterThan(m.carryRate);
  });
});

describe('07/1 Potenzgesetz', () => {
  it('ten tiles, proceeds bar and the multiple without the hit', () => {
    const m = powerLaw();
    expect(m.companies).toHaveLength(val('m07.vcCount'));
    expect(m.groups.reduce((a, g) => a + g.proceeds, 0)).toBe(m.scale);
    expect(proceedsWithoutTop(m) / m.invested).toBeCloseTo(val('m07.vcWithoutTop'), 9);
    expect(m.scale / m.invested).toBeCloseTo(val('m07.vcMoic'), 9);
    expect(m.moic).toBe(num('m07.vcMoic'));
    expect(m.moicWithoutTop).toBe(num('m07.vcWithoutTop'));
  });
});

describe('08/3 Renditetreppe', () => {
  it('bridge closes: coupon and net yield equal the text', () => {
    const m = yieldStairs();
    const by = Object.fromEntries(m.steps.map((s) => [s.id, s]));
    expect(by.coupon!.label).toBe(num('m08.coupon'));
    expect(by.net!.label).toBe(num('m08.net'));
    expect(by.spread!.to).toBeCloseTo(by.coupon!.to, 12);
    expect(by.el!.from).toBeCloseTo(by.net!.to, 12);
    expect(by.fee!.to).toBeCloseTo(1, 12);
  });
});

describe('10/3 Denominator-Effekt', () => {
  it('middle state is the example of the text', () => {
    const m = denominator();
    const s = m.states[m.defaultState]!;
    expect(s.shareLabel).toBe(num('m10.denomAfter'));
    expect(s.restLabel).toBe(num('m10.denomRestAfter'));
    expect(s.totalLabel).toBe(num('m10.denomTotalAfter'));
    expect(m.beforeLabel).toBe(num('m10.denomBefore'));
    // a bigger drop lifts the share further
    const shares = m.states.map((x) => x.share);
    expect(shares[0]!).toBeLessThan(shares[1]!);
    expect(shares[1]!).toBeLessThan(shares[2]!);
  });
});

describe('03/2 Kassenbuch and 01/1 Gebundenes Geld', () => {
  it('trough and break-even come from the example fund', () => {
    const m = cashbook();
    expect(m.trough).toBe(num('ex.trough'));
    expect(m.troughAbs).toBe(num('m03.troughAbs'));
    expect(m.years[m.troughYear - 1]!.tied).toBeCloseTo(1, 9);
    expect(m.years[m.breakEvenYear - 1]!.tied).toBe(0);
    expect(m.years[m.breakEvenYear - 2]!.tied).toBeGreaterThan(0);
    for (const t of [1, 2, 3, 4, 6, 8, 10, 12]) {
      const y = m.years[t - 1]!;
      expect(y.labels.call).toBe(num(`m03.y${t}.call`));
      expect(y.labels.dist).toBe(num(`m03.y${t}.dist`));
      expect(y.labels.cum).toBe(num(`m03.y${t}.cum`));
    }
  });
});

describe('03/4 Frühe IRR', () => {
  it('year 2 and the end match the text', () => {
    const m = interimIrr();
    expect(m.years[1]!.irrLabel).toBe(num('ex.irrYear2'));
    expect(m.years[3]!.irrLabel).toBe(num('ex.irrYear4'));
    expect(m.years[11]!.tvpiLabel).toBe(num('ex.netTvpi'));
    expect(m.years[0]!.irr).toBeNull();
  });
});

describe('05/4, 06/4, 08/4', () => {
  it('two deals: clawback = early carry − allowed carry', () => {
    const m = twoDeals();
    expect(val('m05.amCarry') - val('m05.clawback')).toBeCloseTo(val('m05.allowed'), 9);
    expect(m.euCarry).toBe(num('m05.euCarry'));
    expect(m.aYear).toBeLessThan(m.bYear);
  });
  it('subscription line: IRR up, multiple down', () => {
    const m = subLineModel();
    expect(m.irrShare[0]!).toBeLessThan(1);
    expect(m.hold[1]!).toBeLessThan(m.hold[0]!);
    expect(m.irrWith).toBe(num('m06.slIrrWith'));
  });
  it('PIK snowball ends at the registered end value', () => {
    const m = pikSnowball();
    expect(m.years[m.years.length - 1]!.label).toBe(num('m08.pikEnd'));
    expect(m.years[0]!.label).toBe(num('ex.debt0'));
    expect(m.endValue).toBeCloseTo(val('m08.pikEnd'), 6);
  });
});

describe('inline state variables', () => {
  it('clamps scales, keeps opacities', () => {
    expect(kVars([0.5, 1.2, -1])).toBe('--k0:0.5;--k1:1;--k2:0');
    expect(oVars([1, 0.22])).toBe('--o0:1;--o1:0.22');
    expect(k(0.123456)).toBe('--k0:0.1235');
  });
});
