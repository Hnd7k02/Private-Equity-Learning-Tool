import { describe, expect, it } from 'vitest';
import {
  boxesOverlap,
  calloutLayout,
  derive,
  deriveSum,
  pickCallout,
  placeTip,
  stepCursor,
  tipSpeech,
  TIP_DOCK_WIDTH,
} from '@/lib/labs/chart-tip';
import { fmtNumber, fmtPct } from '@/lib/format';
import { EXAMPLE_COMPANY, lbo } from '@/lib/pm';
import {
  LBO_SCENARIOS,
  bridge,
  bridgeGeometry,
  bridgeObstacles,
  geometryToArray,
  arrayToFrame,
  isLboBase,
  lboCallouts,
  lboTip,
  multipleFlat,
} from '@/lib/labs/lbo';
import {
  CS_DEFAULTS,
  baseYieldInput,
  isBaseYield,
  makeStack,
  stackCallout,
  trancheSpan,
  trancheTip,
  yieldModel,
  yieldTip,
} from '@/lib/labs/kapitalstruktur';
import {
  GATE_BASE,
  GATE_SCENARIOS,
  firstSaleIndex,
  gateGeom,
  gateTip,
  isGateBase,
  runGate,
} from '@/lib/labs/evergreen';
import { WF_SCENARIOS, isWfBase, tierTip, waterfallModel } from '@/lib/labs/waterfall';
import { JC_BASE, jcYearTip, simulateJc, viewSeries } from '@/lib/labs/jcurve';
import { fmtSignedMoney } from '@/lib/labs/fundchart';
import { PACING_INITIAL, mioValue, pacingTip, planOf } from '@/lib/labs/pacing';

describe('chart kit: tooltip placement', () => {
  const frame = { w: 800, h: 320 };
  const tip = { w: 200, h: 120 };

  it('puts the tip right of the mark when there is room', () => {
    const a = { x: 100, y: 100, w: 60, h: 100 };
    const p = placeTip(a, tip, frame);
    expect(p.docked).toBe(false);
    expect(p.x).toBe(172);
    expect(boxesOverlap({ ...p, ...tip }, a)).toBe(false);
  });

  it('flips left at the right edge and never leaves the frame', () => {
    const a = { x: 700, y: 40, w: 60, h: 200 };
    const p = placeTip(a, tip, frame);
    expect(p.x + tip.w).toBeLessThanOrEqual(a.x);
    expect(p.y).toBeGreaterThanOrEqual(0);
    expect(p.y + tip.h).toBeLessThanOrEqual(frame.h);
  });

  it('goes above or below a mark that spans the width', () => {
    const a = { x: 0, y: 200, w: 800, h: 40 };
    const p = placeTip(a, tip, frame);
    expect(boxesOverlap({ ...p, ...tip }, a)).toBe(false);
    expect(p.y + tip.h).toBeLessThanOrEqual(a.y);
  });

  it('takes the place that covers least when nothing is free', () => {
    const a = { x: 0, y: 0, w: 800, h: 320 };
    const p = placeTip(a, tip, frame);
    expect(p.docked).toBe(false);
    expect(p.x).toBeGreaterThanOrEqual(0);
  });

  it('docks under the chart on narrow frames', () => {
    const p = placeTip({ x: 10, y: 10, w: 40, h: 200 }, tip, { w: TIP_DOCK_WIDTH - 1, h: 290 });
    expect(p).toEqual({ x: 0, y: 296, docked: true });
  });
});

describe('chart kit: cursor, speech and derivations', () => {
  it('moves the cursor with arrows, Home and End', () => {
    expect(stepCursor(null, 'ArrowRight', 5)).toBe(0);
    expect(stepCursor(null, 'ArrowLeft', 5)).toBe(4);
    expect(stepCursor(2, 'ArrowRight', 5)).toBe(3);
    expect(stepCursor(4, 'ArrowDown', 5)).toBe(4);
    expect(stepCursor(0, 'ArrowUp', 5)).toBe(0);
    expect(stepCursor(3, 'Home', 5)).toBe(0);
    expect(stepCursor(1, 'End', 5)).toBe(4);
    expect(stepCursor(1, 'a', 5)).toBeUndefined();
    expect(stepCursor(null, 'ArrowRight', 0)).toBeUndefined();
  });

  it('speaks title, rows and derivation', () => {
    expect(
      tipSpeech({ title: 'Wachstum', rows: [{ label: 'A', value: '1' }], derivation: '1 × 2 = 2' }),
    ).toBe('Wachstum: A 1. 1 × 2 = 2');
    expect(tipSpeech({ title: 'Leer', rows: [] })).toBe('Leer.');
  });

  it('writes derivations with typographic signs', () => {
    expect(derive('(29.39', '-', '20.00)', 'x', '10.0×', '=', '+93.9')).toBe(
      '(29.39 − 20.00) × 10.0× = +93.9',
    );
    expect(derive('6', '/', '3', '+', '1')).toBe('6 ÷ 3 + 1');
    const f = (v: number) => fmtNumber(v, 'de', { digits: 1 });
    expect(deriveSum([93.9, -58.8, 40], f, '+75.1')).toBe('93.9 − 58.8 + 40.0 = +75.1');
    expect(deriveSum([-5, 2], f, '−3.0')).toBe('−5.0 + 2.0 = −3.0');
  });
});

describe('chart kit: callouts', () => {
  const bounds = { x0: 0, x1: 400, y0: 0, y1: 300 };

  it('lays out a box in each direction inside the bounds', () => {
    const n = calloutLayout(200, 150, 'Kurz', 'n', 20, bounds);
    expect(n.box.y + n.box.h).toBe(130);
    expect(n.line[3]).toBe(130);
    const s = calloutLayout(200, 150, 'Kurz', 's', 20, bounds);
    expect(s.box.y).toBe(170);
    const e = calloutLayout(200, 150, 'Kurz', 'e', 20, bounds);
    expect(e.box.x).toBe(220);
    expect(e.line[2]).toBe(220);
    const w = calloutLayout(200, 150, 'Kurz', 'w', 20, bounds);
    expect(w.box.x + w.box.w).toBe(180);
    const edge = calloutLayout(398, 2, 'Ein langer Text am Rand der Grafik', 'n', 20, bounds);
    expect(edge.box.x + edge.box.w).toBeLessThanOrEqual(400);
    expect(edge.box.y).toBeGreaterThanOrEqual(0);
  });

  it('wraps long text to two lines of at most 200 px', () => {
    const c = calloutLayout(200, 150, 'Ein- = Exit-Multiple: kein Beitrag zur Rendite', 'n', 20, {
      ...bounds,
      x1: 1000,
    });
    expect(c.lines.length).toBe(2);
    expect(c.box.w).toBeLessThanOrEqual(200);
  });

  it('skips placements that hit an obstacle, or gives up', () => {
    const block = { x: 150, y: 90, w: 100, h: 40 };
    const c = pickCallout(
      200,
      150,
      'Text',
      [
        ['n', 20],
        ['s', 20],
      ],
      bounds,
      [block],
    );
    expect(c).not.toBeNull();
    expect(c!.box.y).toBe(170);
    const none = pickCallout(200, 150, 'Text', [['e', 20]], bounds, [
      { x: 0, y: 0, w: 400, h: 300 },
    ]);
    expect(none).toBeNull();
    // a box above the target slides sideways past an obstacle on its left half
    const slid = pickCallout(200, 150, 'Ein etwas längerer Text', [['n', 20]], bounds, [
      { x: 100, y: 100, w: 70, h: 30 },
    ]);
    expect(slid).not.toBeNull();
    expect(slid!.box.x).toBeGreaterThanOrEqual(173);
    expect(slid!.box.x).toBeLessThanOrEqual(192);
  });
});

describe('LBO lab: tips, ghost and callouts from the core', () => {
  const p = { ...EXAMPLE_COMPANY };
  const r = lbo(p);
  const n1 = (v: number, sign = false) => fmtNumber(v, 'de', { digits: 1, sign });

  it('tip values equal the table values of the same result', () => {
    const t0 = lboTip(p, r, 'abs', 0);
    expect(t0.rows.map((x) => x.value)).toEqual([n1(r.ev0), n1(r.debt0)]);
    expect(t0.derivation).toBe(`${n1(r.ev0)} − ${n1(r.debt0)} = ${n1(r.eq0)}`);
    const t1 = lboTip(p, r, 'abs', 1);
    expect(t1.derivation).toBe('(29.39 − 20.00) × 10.0× = +93.9');
    expect(lboTip(p, r, 'abs', 2).derivation).toBe('(10.0× − 10.0×) × 29.39 = 0.0');
    expect(lboTip(p, r, 'abs', 3).derivation).toBe(`${n1(r.debt0)} − ${n1(r.debtT)} = +40.0`);
    expect(lboTip(p, r, 'abs', 4).derivation).toBe(`${n1(r.evT)} − ${n1(r.debtT)} = ${n1(r.eqT)}`);
  });

  it('adds a base row off base and explains shares', () => {
    const q = { ...LBO_SCENARIOS.moreLeverage };
    const rq = lbo(q);
    const t0 = lboTip(q, rq, 'abs', 0, r);
    expect(t0.rows.at(-1)).toEqual({ label: 'Basisfall', value: n1(r.eq0), tone: 'muted' });
    const s1 = lboTip(p, r, 'share', 1);
    expect(s1.derivation).toMatch(/^\+93\.9 ÷ \+133\.9 = 70\.1.%$/);
    const s4 = lboTip(p, r, 'share', 4);
    expect(s4.derivation).toBe('93.9 + 0.0 + 40.0 = +133.9');
    expect(lboTip(p, r, 'share', 0).title).toContain('Equity rein');
  });

  it('floors a wiped-out equity at 0 in the derivation', () => {
    const q = { ...EXAMPLE_COMPANY, lev: 7, mIn: 8, mOut: 6, g: -0.05, paydown: 0 };
    const rq = lbo(q);
    expect(rq.equityWipedOut).toBe(true);
    expect(lboTip(q, rq, 'abs', 4).derivation).toMatch(/^max\(0, /);
  });

  it('knows the base case and the flat multiple', () => {
    expect(isLboBase(p)).toBe(true);
    expect(isLboBase({ ...p, lev: 6 })).toBe(false);
    expect(multipleFlat(r)).toBe(true);
    expect(multipleFlat(lbo(LBO_SCENARIOS.multipleDown))).toBe(false);
  });

  it('draws the ghost in the same scale and places callouts clear of the bars', () => {
    const q = { ...LBO_SCENARIOS.moreLeverage };
    const rq = lbo(q);
    const b = bridge(rq, 'abs');
    const g = bridgeGeometry(b, 680, String, bridge(r, 'abs'));
    expect(g.ghost).toHaveLength(5);
    expect(g.ghost![0]!.top).toBeCloseTo(g.y(r.eq0));
    const f = arrayToFrame(geometryToArray(g));
    const labels = b.bars.map((x) => n1(x.value));
    const obstacles = bridgeObstacles(g, f, labels, 14);
    const cs = lboCallouts(rq, 'abs', g, f, obstacles, r);
    expect(cs.map((c) => c.id)).toEqual(['flat', 'leverage']);
    for (const c of cs) {
      for (const o of obstacles) expect(boxesOverlap(c.c.box, o)).toBe(false);
    }
    // less equity without the warning: a neutral callout
    const q2 = { ...EXAMPLE_COMPANY, lev: 5.5 };
    const r2 = lbo(q2);
    const g2 = bridgeGeometry(bridge(r2, 'abs'), 680, String, bridge(r, 'abs'));
    const f2 = arrayToFrame(geometryToArray(g2));
    const c2 = lboCallouts(r2, 'abs', g2, f2, [], r);
    expect(c2.map((c) => c.id)).toContain('lessEquity');
    expect(lboCallouts(r, 'share', g2, f2, [], null)).toEqual([]);
  });
});

describe('Kapitalstruktur: tranche and yield tips from the core', () => {
  const stack = makeStack(CS_DEFAULTS.senior, CS_DEFAULTS.mezz);

  it('derives the tranche loss from drop, cushion and size', () => {
    const mz = trancheTip(stack, 0.5, 'mezz');
    expect(mz.derivation?.replace(/\u00a0/g, ' ')).toBe('(50 % − 40 %) ÷ 20 % = 50 %');
    expect(mz.rows.at(-1)!.tone).toBe('warn');
    expect(trancheTip(stack, 0.5, 'senior').derivation?.replace(/\u00a0/g, ' ')).toBe(
      '(50 % − 60 %) ÷ 40 % → 0 %',
    );
    expect(trancheTip(stack, 0.5, 'equity').derivation?.replace(/\u00a0/g, ' ')).toBe(
      '(50 % − 0 %) ÷ 40 % → 100 %',
    );
    expect(trancheSpan(stack, 'unitranche')).toEqual({ size: 0.6, cushion: 0.4 });
    expect(trancheTip(stack, 0.7, 'unitranche').derivation?.replace(/\u00a0/g, ' ')).toBe(
      '(70 % − 40 %) ÷ 60 % = 50 %',
    );
  });

  it('calls out the cushion that is used up', () => {
    expect(stackCallout(stack, 0.3, false)).toBeNull();
    expect(stackCallout(stack, 0.5, false)!.key).toBe('equity');
    expect(stackCallout(stack, 0.7, false)!.key).toBe('mezz');
    expect(stackCallout(stack, 0.7, true)!.key).toBe('equity');
  });

  it('explains every yield step with the actual values', () => {
    const input = baseYieldInput();
    expect(isBaseYield(input)).toBe(true);
    expect(isBaseYield({ ...input, pd: 0.05 })).toBe(false);
    const m = yieldModel(input);
    const tips = m.steps.map((_, i) => yieldTip(input, m, i));
    expect(tips[0]!.derivation).toBeUndefined();
    expect(tips[1]!.derivation?.replace(/\u00a0/g, ' ')).toBe('3.75 % + 5.25 % = 9.00 %');
    expect(tips[2]!.derivation?.replace(/\u00a0/g, ' ')).toBe('3.75 % + 5.25 % = 9.00 %');
    expect(tips[3]!.derivation?.replace(/\u00a0/g, ' ')).toBe('2.00 % ÷ 5 = 0.40 %');
    expect(tips[4]!.derivation?.replace(/\u00a0/g, ' ')).toBe('2.0 % × 40 % = 0.80 %');
    expect(tips[5]!.derivation?.replace(/\u00a0/g, ' ')).toBe('9.00 % + 0.40 % − 0.80 % = 8.60 %');
    const u = { ...input, unitranche: true };
    const mu = yieldModel(u);
    const blend = yieldTip(u, mu, 2);
    expect(blend.derivation?.replace(/\u00a0/g, ' ')).toBe(
      '(40 % × 9.00 % + 20 % × 13.00 %) ÷ 60 % = 10.33 %',
    );
  });
});

describe('Evergreen gate: tips and ghost from simulateGate', () => {
  const nb = (s?: string) => s?.replace(/\u00a0/g, ' ');

  it('explains a quarter with the queue and the gate', () => {
    const s = { ...GATE_SCENARIOS.welle };
    const run = runGate(s);
    const tip = gateTip(run, 2, false);
    expect(tip.title).toContain('Q3');
    expect(nb(tip.derivation)).toBe(
      '18.4 % + 14.6 % = 33.0 % beantragt · min(33.0 %, 4.6 %) = 4.6 % ausbezahlt · Quote 14 %',
    );
    expect(tip.rows.some((r) => r.tone === 'warn')).toBe(true);
    expect(firstSaleIndex(run)).toBe(2);
    expect(isGateBase(s)).toBe(false);
    expect(isGateBase({ ...GATE_BASE })).toBe(true);
    const free = runGate({ ...GATE_SCENARIOS.ohneGate });
    expect(nb(gateTip(free, 0, true).derivation)).toContain('ohne Gate');
    expect(gateTip(free, 0, true).rows.some((r) => r.label === 'Gate')).toBe(false);
  });

  it('covers the ghost values in the y domain', () => {
    const run = runGate({ ...GATE_SCENARIOS.ruhig });
    const base = runGate({ ...GATE_BASE }).rows;
    const o = { width: 600, left: 50, right: 590, top: 30, base: 280, noGate: false };
    const plain = gateGeom(run.rows, o);
    const withGhost = gateGeom(run.rows, { ...o, domain: base });
    expect(withGhost.yMax).toBeGreaterThan(plain.yMax);
  });
});

describe('Waterfall: tier tips from singleDealWaterfall', () => {
  const nb = (s?: string) => s?.replace(/\u00a0/g, ' ');

  it('explains each tier with the actual amounts', () => {
    const m = waterfallModel(WF_SCENARIOS.base);
    const tips = m.tiers.map((_, i) => tierTip(m, i));
    expect(nb(tips[0]!.derivation)).toBe('min(USD 2’000’000, USD 1’000’000) = USD 1’000’000');
    expect(nb(tips[1]!.derivation)).toBe('USD 1’000’000 × (1.08^5 − 1) = USD 469’328');
    expect(nb(tips[2]!.derivation)).toBe('20 % × USD 469’328 ÷ (100 % − 20 %) = USD 117’332');
    expect(nb(tips[3]!.derivation)).toMatch(
      /^USD 413’340 × 80 % = USD 330’672 LP · × 20 % = USD 82’668 GP$/,
    );
    expect(tips[0]!.rows[0]!.tone).toBe('lp');
    expect(isWfBase(WF_SCENARIOS.base)).toBe(true);
    expect(isWfBase(WF_SCENARIOS.miss)).toBe(false);
  });

  it('names a tier that is not agreed', () => {
    const noCu = waterfallModel(WF_SCENARIOS.noCatchUp);
    expect(tierTip(noCu, 2).derivation).toBe('kein Catch-up');
    const noHurdle = waterfallModel({ ...WF_SCENARIOS.base, hurdle: 0 });
    expect(tierTip(noHurdle, 1).derivation).toBe('keine Hurdle vereinbart');
  });
});

describe('J-Kurve and Pacing: year tips from the core', () => {
  const nb = (s?: string) => s?.replace(/\u00a0/g, ' ');

  it('derives the cumulative flow of a year from the year before', () => {
    const r = simulateJc(JC_BASE);
    const v = viewSeries(r, 'net');
    for (const i of [0, 3, r.rows.length - 1]) {
      const tip = jcYearTip(r, 'net', i);
      expect(tip.title).toContain(`Jahr ${i + 1}`);
      expect(tip.rows[2]!.value).toBe(fmtSignedMoney(v.cum[i]!));
      expect(nb(tip.derivation)).toContain(' = ');
      expect(nb(tip.derivation)!.endsWith(nb(fmtSignedMoney(v.cum[i]!))!)).toBe(true);
    }
    expect(jcYearTip(r, 'gross', 2).title).toContain('brutto');
  });

  it('explains the share as NAV ÷ portfolio', () => {
    const s = { ...PACING_INITIAL };
    const plan = planOf(s);
    const tip = pacingTip(s, plan, 8);
    expect(tip.title).toContain('Jahr 8');
    expect(nb(tip.derivation)).toBe(
      `${mioValue(plan[7]!.nav)} ÷ ${mioValue(plan[7]!.total)} = ${nb(fmtPct(plan[7]!.share, 1))}`,
    );
  });
});
