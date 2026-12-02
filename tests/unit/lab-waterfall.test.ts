import { describe, expect, it } from 'vitest';
import {
  AXIS_MIN_MOIC,
  CASCADE_NARROW,
  PAID_IN,
  axisLabels,
  WF_BASE,
  WF_SCENARIOS,
  cascadeGeometry,
  cascadeStreams,
  matchWfScenario,
  pathSteps,
  stepPath,
  timelineLayout,
  twoDealModel,
  twoDealStory,
  waterfallModel,
  waterfallStory,
} from '@/lib/labs/waterfall';
import {
  lerpArray,
  overlaps,
  pickLabel,
  splitLabel,
  springEase,
  textSpan,
  textWidth,
} from '@/lib/labs/rendite-kit';
import { scaleLinear } from '@/lib/chart';
import { EXAMPLE_FUND } from '@/lib/pm';

// Tolerances of docs/reference/REFERENCE_VALUES.md: amounts ± 1 USD, multiples ± 0.001,
// IRR and shares ± 0.01 percentage points.
const usd = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(1);
const mult = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(0.001);
const pct = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(0.0001);

describe('Waterfall-Rechner: base values = REFERENCE_VALUES.md §2', () => {
  it('uses the example LP commitment and the example fund terms', () => {
    expect(PAID_IN).toBe(1_000_000);
    expect(WF_BASE).toEqual({
      moic: 2,
      years: 5,
      hurdle: EXAMPLE_FUND.hurdle,
      carry: EXAMPLE_FUND.carry,
      catchUp: EXAMPLE_FUND.catchUp,
    });
    expect([WF_BASE.hurdle, WF_BASE.carry, WF_BASE.catchUp]).toEqual([0.08, 0.2, 1]);
  });

  it('Basis 2.00×, 5 J., 8 %, 20 %, Catch-up 100 %', () => {
    const m = waterfallModel(WF_SCENARIOS.base);
    const r = m.result;
    usd(r.roc, 1_000_000);
    usd(r.pref, 469_328);
    usd(r.gpCatchUp, 117_332);
    usd(r.lpCatchUp, 0);
    usd(r.lpSplit, 330_672);
    usd(r.gpSplit, 82_668);
    usd(r.lp, 1_800_000);
    mult(r.lpMoic, 1.8);
    pct(r.lpIrr, 0.1247);
    usd(r.gp, 200_000);
    pct(r.gpShare, 0.2);
    expect(r.hurdleMet).toBe(true);
    // the four tiers carry the same amounts
    usd(m.tiers[0]!.lp, 1_000_000);
    usd(m.tiers[1]!.lp, 469_328);
    usd(m.tiers[2]!.gp, 117_332);
    usd(m.tiers[3]!.lp, 330_672);
    usd(m.tiers[3]!.gp, 82_668);
  });

  it('Catch-up 50 %', () => {
    const r = waterfallModel({ ...WF_BASE, catchUp: 0.5 }).result;
    usd(r.gpCatchUp, 156_443);
    usd(r.lpCatchUp, 156_443);
    usd(r.lpSplit, 174_229);
    usd(r.gpSplit, 43_557);
    usd(r.lp, 1_800_000);
    usd(r.gp, 200_000);
    pct(r.gpShare, 0.2);
  });

  it('Ohne Catch-up', () => {
    const r = waterfallModel(WF_SCENARIOS.noCatchUp).result;
    usd(r.gpCatchUp, 0);
    usd(r.lpSplit, 424_538);
    usd(r.gpSplit, 106_134);
    usd(r.lp, 1_893_866);
    mult(r.lpMoic, 1.894);
    pct(r.lpIrr, 0.1362);
    usd(r.gp, 106_134);
    pct(r.gpShare, 0.1061);
    expect(r.hurdleMet).toBe(true);
  });

  it('Hurdle verfehlt 1.30×', () => {
    const r = waterfallModel(WF_SCENARIOS.miss).result;
    expect(WF_SCENARIOS.miss.moic).toBe(1.3);
    usd(r.pref, 300_000);
    usd(r.lp, 1_300_000);
    mult(r.lpMoic, 1.3);
    pct(r.lpIrr, 0.0539);
    usd(r.gp, 0);
    expect(r.hurdleMet).toBe(false);
  });

  it('Home-Run 3.00×', () => {
    const r = waterfallModel(WF_SCENARIOS.homerun).result;
    expect(WF_SCENARIOS.homerun.moic).toBe(3);
    usd(r.gpCatchUp, 117_332);
    usd(r.lpSplit, 1_130_672);
    usd(r.gpSplit, 282_668);
    usd(r.lp, 2_600_000);
    pct(r.lpIrr, 0.2106);
    usd(r.gp, 400_000);
    pct(r.gpShare, 0.2);
  });

  it('American vs. European (two deals)', () => {
    const d = twoDealModel();
    const r = d.result;
    usd(r.americanGpYear2, 100_000);
    usd(r.fundProfit, 300_000);
    usd(r.allowed, 60_000);
    usd(r.clawback, 40_000);
    usd(r.europeanGp, 60_000);
    expect(Object.keys(r.europeanGpByYear)).toEqual(['5']);
    usd(r.europeanPrefPaid, 240_000);
  });
});

describe('waterfallModel: basins of the cascade', () => {
  it('splits the proceeds into four basins that add up', () => {
    for (const s of Object.values(WF_SCENARIOS)) {
      const m = waterfallModel(s);
      const sum = m.tiers.reduce((a, t) => a + t.amount, 0);
      usd(sum, m.proceeds);
      const shares = m.tiers.reduce((a, t) => a + t.lpShare + t.gpShare, 0);
      expect(shares).toBeCloseTo(1, 9);
      expect(m.profit).toBeCloseTo(m.proceeds - PAID_IN, 6);
    }
  });

  it('places the basins one after another on the proceeds axis', () => {
    const m = waterfallModel(WF_BASE);
    const [a, b, c, d] = m.tiers;
    expect(a!.start).toBe(0);
    expect(a!.end).toBe(PAID_IN);
    expect(b!.start).toBe(a!.end);
    usd(b!.capacity, 469_328);
    expect(c!.start).toBe(b!.end);
    usd(c!.capacity, 117_332); // full catch-up = carry / (1 − carry) · hurdle
    expect(d!.start).toBe(c!.end);
    expect(d!.capacity).toBe(Number.POSITIVE_INFINITY);
    expect(d!.end).toBe(m.domain);
    expect(m.domain).toBe(AXIS_MIN_MOIC * PAID_IN);
    // above 3.0× the axis follows the proceeds
    const big = waterfallModel({ ...WF_BASE, moic: 4 });
    expect(big.domain).toBeCloseTo(4 * PAID_IN * 1.04, 6);
    expect(m.tiers.map((t) => t.overflows)).toEqual([true, true, true, false]);
    expect(m.grossIrr).toBeCloseTo(2 ** (1 / 5) - 1, 12);
  });

  it('stops the flow where the proceeds end', () => {
    const miss = waterfallModel(WF_SCENARIOS.miss);
    expect(miss.tiers.map((t) => t.overflows)).toEqual([true, false, false, false]);
    const loss = waterfallModel({ ...WF_BASE, moic: 0.5 });
    expect(loss.tiers.map((t) => t.overflows)).toEqual([false, false, false, false]);
    usd(loss.tiers[0]!.lp, 500_000);
    expect(loss.tiers[1]!.amount).toBe(0);
  });

  it('describes the rule of each tier', () => {
    const m = waterfallModel({ ...WF_BASE, catchUp: 0.5 });
    expect(m.tiers.map((t) => t.rule)).toEqual([
      { lp: 1, gp: 0 },
      { lp: 1, gp: 0 },
      { lp: 0.5, gp: 0.5 },
      { lp: 0.8, gp: 0.2 },
    ]);
    const none = waterfallModel({ ...WF_BASE, hurdle: 0, catchUp: 0 });
    expect(none.tiers[1]!.rule).toBeNull();
    expect(none.tiers[2]!.rule).toBeNull();
    expect(none.tiers[1]!.capacity).toBe(0);
    // no hurdle and no catch-up: the stream passes straight to the split
    expect(none.tiers.map((t) => t.overflows)).toEqual([true, true, true, false]);
  });

  it('extends the axis when the basins need more room than 4.0×', () => {
    const m = waterfallModel({ moic: 2, years: 10, hurdle: 0.12, carry: 0.3, catchUp: 0.5 });
    const end = m.tiers[2]!.end;
    expect(end).toBeGreaterThan(4 * PAID_IN);
    expect(m.domain).toBeCloseTo(end * 1.12, 6);
  });

  it('matches scenarios exactly and otherwise none', () => {
    expect(matchWfScenario({ ...WF_BASE })).toBe('base');
    expect(matchWfScenario({ ...WF_BASE, moic: 1.3 })).toBe('miss');
    expect(matchWfScenario({ ...WF_BASE, moic: 3 })).toBe('homerun');
    expect(matchWfScenario({ ...WF_BASE, catchUp: 0 })).toBe('noCatchUp');
    expect(matchWfScenario({ ...WF_BASE, moic: 2.05 })).toBeNull();
    expect(matchWfScenario({ ...WF_BASE, catchUp: 0.5 })).toBeNull();
  });
});

describe('cascade geometry', () => {
  it('uses a label column on wide charts and labels above the bars on narrow ones', () => {
    const m = waterfallModel(WF_BASE);
    const wide = cascadeGeometry(m, 720);
    expect(wide.narrow).toBe(false);
    expect(wide.x(0)).toBe(wide.x0);
    expect(wide.x(m.domain)).toBeCloseTo(wide.x1, 9);
    expect(wide.x0).toBeGreaterThan(150);
    expect(wide.rows).toHaveLength(4);
    for (const r of wide.rows) expect(r.barY).toBeLessThan(r.line2);
    expect(wide.height).toBeGreaterThan(wide.axisY);
    const narrow = cascadeGeometry(m, 326);
    expect(narrow.narrow).toBe(true);
    expect(narrow.x0).toBeLessThan(10);
    for (const r of narrow.rows) expect(r.barY).toBeGreaterThan(r.line2);
    expect(cascadeGeometry(m, CASCADE_NARROW - 1).narrow).toBe(true);
    expect(cascadeGeometry(m, 100).width).toBe(280);
    for (const g of [wide, narrow]) {
      for (const v of g.ticks) expect(v).toBeLessThanOrEqual(m.domain);
      // rows do not overlap
      for (let i = 1; i < 4; i++) {
        const prev = g.rows[i - 1]!;
        expect(g.rows[i]!.y).toBeGreaterThanOrEqual(prev.barY + prev.barH);
      }
    }
  });

  it('drops axis labels that would collide and keeps the ends inside the track', () => {
    const g = cascadeGeometry(waterfallModel({ ...WF_BASE, moic: 4 }), 400);
    const labels = axisLabels(g, (v) => `USD ${v / 1e6} Mio.`);
    expect(labels[0]!.anchor).toBe('start');
    for (let i = 1; i < labels.length; i++) {
      const prev = labels[i - 1]!;
      const cur = labels[i]!;
      const prevEnd = textSpan(prev.x, textWidth(prev.text, 11), prev.anchor)[1];
      const curStart = textSpan(cur.x, textWidth(cur.text, 11), cur.anchor)[0];
      expect(curStart).toBeGreaterThanOrEqual(prevEnd + 10);
    }
    for (const l of labels) {
      const [a, b] = textSpan(l.x, textWidth(l.text, 11), l.anchor);
      expect(a).toBeGreaterThanOrEqual(g.x0 - 1e-9);
      expect(b).toBeLessThanOrEqual(g.x1 + 1e-9);
    }
    // very long labels: only the first survives
    expect(axisLabels(g, () => 'x'.repeat(60))).toHaveLength(1);
    // a label that hits the right end of the track is anchored at its end
    const wide = cascadeGeometry(waterfallModel(WF_BASE), 720);
    const last = axisLabels(wide, (v) => String(v), 11, 0).at(-1)!;
    expect(last.v).toBe(3e6);
    expect(last.anchor).toBe('end');
  });

  it('draws a stream below every full basin', () => {
    const base = cascadeGeometry(waterfallModel(WF_BASE), 720);
    const s = cascadeStreams(base);
    expect(s.map((x) => x.i)).toEqual([0, 1, 2]);
    for (const st of s) {
      const row = base.rows[st.i]!;
      expect(st.x).toBeCloseTo(base.x(row.tier.end), 9);
      expect(st.y0).toBe(row.barY + row.barH);
      expect(st.y1).toBe(base.rows[st.i + 1]!.barY);
    }
    expect(cascadeStreams(cascadeGeometry(waterfallModel(WF_SCENARIOS.miss), 720))).toHaveLength(1);
  });
});

describe('waterfallStory', () => {
  const keys = (inp: typeof WF_BASE) => waterfallStory(waterfallModel(inp)).map((s) => s.key);

  it('follows the state of the calculator', () => {
    expect(keys(WF_BASE)).toEqual(['wf.story.flow', 'wf.story.catchUpFull', 'wf.story.irr']);
    expect(keys(WF_SCENARIOS.miss)).toEqual(['wf.story.flow', 'wf.story.miss']);
    expect(keys({ ...WF_BASE, moic: 0.8 })).toEqual(['wf.story.flow', 'wf.story.loss']);
    expect(keys({ ...WF_BASE, carry: 0 })).toEqual(['wf.story.flow', 'wf.story.noCarry']);
    expect(keys(WF_SCENARIOS.noCatchUp)).toEqual([
      'wf.story.flow',
      'wf.story.noCatchUp',
      'wf.story.irr',
    ]);
    // 1.50×: the proceeds end inside the catch-up basin
    expect(keys({ ...WF_BASE, moic: 1.5 })).toEqual([
      'wf.story.flow',
      'wf.story.catchUpPartial',
      'wf.story.irr',
    ]);
  });

  it('formats the numbers with the de-CH helpers', () => {
    const [flow, , irr] = waterfallStory(waterfallModel(WF_BASE));
    expect(flow!.vars).toEqual({
      proceeds: 'USD\u00a02’000’000',
      lp: 'USD\u00a01’800’000',
      gp: 'USD\u00a0200’000',
    });
    expect(irr!.vars.lpIrr).toBe('12.5\u00a0%');
    const miss = waterfallStory(waterfallModel(WF_SCENARIOS.miss))[1]!;
    expect(miss.vars).toEqual({ proceeds: 'USD\u00a01’300’000', need: 'USD\u00a01’469’328' });
  });
});

describe('two deals: European vs. American', () => {
  const d = twoDealModel();

  it('lists the cash flows by year', () => {
    expect(d.lastYear).toBe(5);
    expect(d.rows.map((r) => r.year)).toEqual([0, 2, 5]);
    const [y0, y2, y5] = d.rows;
    expect(y0!.lp).toEqual({ american: -1_000_000, european: -1_000_000 });
    expect(y0!.events).toEqual(['invest']);
    usd(y2!.gp.american, 100_000);
    usd(y2!.lp.american, 900_000);
    usd(y2!.gp.european, 0);
    usd(y2!.lp.european, 1_000_000);
    expect(y2!.events).toEqual(['exitA', 'carry']);
    usd(y5!.gp.american, -40_000);
    usd(y5!.lp.american, 340_000);
    usd(y5!.gp.european, 60_000);
    usd(y5!.lp.european, 240_000);
    expect(y5!.events).toEqual(['exitB', 'carry', 'clawback']);
    expect(d.moicA).toBe(2);
    expect(d.moicB).toBeCloseTo(0.6, 12);
  });

  it('ends with the same carry and the same LP profit in both types', () => {
    usd(d.totals.gp.american, 60_000);
    usd(d.totals.gp.european, 60_000);
    usd(d.totals.lp.american, 240_000);
    usd(d.totals.lp.european, 240_000);
  });

  it('tracks the carry held by the GP year by year', () => {
    const am = d.carryPath.american.map(Math.round);
    const eu = d.carryPath.european.map(Math.round);
    expect(am).toEqual([0, 0, 100_000, 100_000, 100_000, 60_000]);
    expect(eu).toEqual([0, 0, 0, 0, 0, 60_000]);
    expect(pathSteps(d.carryPath.american).map(([y, v]) => [y, Math.round(v)])).toEqual([
      [2, 100_000],
      [5, -40_000],
    ]);
    expect(pathSteps(d.carryPath.european).map(([y, v]) => [y, Math.round(v)])).toEqual([
      [5, 60_000],
    ]);
  });

  it('explains the clawback', () => {
    const am = twoDealStory(d, 'american');
    expect(am.map((s) => s.key)).toEqual(['wf.two.american', 'wf.two.clawback']);
    expect(am[0]!.vars).toEqual({ year: 'Jahr 2', carry: 'USD\u00a0100’000' });
    expect(am[1]!.vars).toEqual({
      rate: '20\u00a0%',
      profit: 'USD\u00a0300’000',
      allowed: 'USD\u00a060’000',
      clawback: 'USD\u00a040’000',
    });
    const eu = twoDealStory(d, 'european');
    expect(eu).toEqual([
      { key: 'wf.two.european', vars: { carry: 'USD\u00a060’000', year: 'Jahr 5' } },
    ]);
    // without any European carry the story falls back to the last year
    const none = twoDealModel({ bOut: 0, aOut: 500_000 });
    expect(twoDealStory(none, 'european')[0]!.vars.year).toBe('Jahr 5');
  });

  it('lays out the timeline', () => {
    const L = timelineLayout(d, 640);
    expect(L.narrow).toBe(false);
    expect(L.x(0)).toBe(16);
    expect(L.x(5)).toBe(624);
    expect(L.y(0)).toBe(L.base);
    expect(L.y(100_000)).toBeCloseTo(140, 9);
    expect(L.titleA).toBeLessThan(L.laneA);
    expect(L.laneB).toBeLessThan(L.titleCarry);
    expect(L.tickY).toBeGreaterThan(L.base);
    expect(timelineLayout(d, 300).narrow).toBe(true);
    expect(timelineLayout(d, 10).width).toBe(280);
  });

  it('builds step paths', () => {
    const x = scaleLinear([0, 2], [0, 20]);
    const y = scaleLinear([0, 10], [100, 0]);
    expect(stepPath([0, 10, 5], x, y)).toBe('M0.0,100.0H10.0V0.0H20.0V50.0');
    expect(stepPath([], x, y)).toBe('');
  });
});

describe('rendite-kit helpers', () => {
  it('springs from 0 to 1 with a small overshoot', () => {
    expect(springEase(-1)).toBe(0);
    expect(springEase(0)).toBe(0);
    expect(springEase(1)).toBe(1);
    expect(springEase(2)).toBe(1);
    let max = 0;
    for (let i = 1; i < 100; i++) max = Math.max(max, springEase(i / 100));
    expect(max).toBeGreaterThan(1.02);
    expect(max).toBeLessThan(1.06);
    expect(springEase(0.1)).toBeLessThan(springEase(0.2));
    expect(Math.abs(springEase(0.99) - 1)).toBeLessThan(0.01);
  });

  it('interpolates arrays', () => {
    expect(lerpArray([0, 10], [10, 20], 0.5)).toEqual([5, 15]);
    expect(lerpArray([0], [10, 20], 0.5)).toEqual([5, 20]);
  });

  it('estimates text widths and spans', () => {
    expect(textWidth('abcd', 10)).toBeCloseTo(24, 9);
    expect(textWidth('abcd', 10, false)).toBeCloseTo(22.4, 9);
    expect(textSpan(10, 20, 'start')).toEqual([10, 30]);
    expect(textSpan(10, 20, 'end')).toEqual([-10, 10]);
    expect(textSpan(10, 20, 'middle')).toEqual([0, 20]);
    expect(overlaps(0, 10, 5, 15)).toBe(true);
    expect(overlaps(0, 10, 12, 15)).toBe(false);
    expect(overlaps(0, 10, 12, 15, 4)).toBe(true);
  });

  it('picks the first label that fits', () => {
    expect(pickLabel(['long label', 'short'], 40, 10)).toBe('short');
    expect(pickLabel(['long label', 'short'], 100, 10)).toBe('long label');
    expect(pickLabel(['long label'], 10, 10)).toBeNull();
  });

  it('splits category labels into two lines', () => {
    expect(splitLabel('Equity rein', 200, 11)).toEqual(['Equity rein']);
    expect(splitLabel('Equity rein', 40, 11)).toEqual(['Equity', 'rein']);
    expect(splitLabel('Entschul|dung', 200, 11)).toEqual(['Entschuldung']);
    expect(splitLabel('Entschul|dung', 40, 11)).toEqual(['Entschul-', 'dung']);
    expect(splitLabel('Wertsteigerung', 20, 11)).toEqual(['Wertsteigerung']);
    expect(splitLabel('a b c d', 10, 11)).toEqual(['a b', 'c d']);
  });
});
