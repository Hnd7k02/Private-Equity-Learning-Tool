import { describe, expect, it } from 'vitest';
import { gate, redemptionWave, secondaryDiscount, simulateGate } from '@/lib/pm';
import {
  CALM_REQUESTS,
  GATE_SCENARIOS,
  GATE_SCENARIO_IDS,
  SEC_RANGES,
  SEC_SCENARIOS,
  SEC_SCENARIO_IDS,
  WAVE_PEAK,
  gateGeom,
  gateKpis,
  gateParams,
  gateText,
  gateYMax,
  irrByHolding,
  matchGateScenario,
  matchSecScenario,
  navPct,
  niceDomain,
  qLabel,
  requestProfile,
  runGate,
  secPaths,
  secText,
  waveQuarters,
  type GateLabState,
} from '@/lib/labs/evergreen';
import { segmentsAbove, spreadLabels } from '@/lib/labs/spread-labels';
import { evergreen } from '@/i18n/dict/evergreen';

const basis = (): GateLabState => ({ ...GATE_SCENARIOS.basis });
const geomOpts = { width: 600, left: 50, right: 590, top: 30, base: 280, noGate: false };

describe('gate scenarios', () => {
  it('basis is the reference quarter: 12 % requests, 5 % gate, 10 % reserve, 8 quarters', () => {
    const b = GATE_SCENARIOS.basis;
    expect(b).toMatchObject({ profile: 'flat', requests: 0.12, gate: 0.05, reserve: 0.1 });
    expect(b.quarters).toBe(8);
    expect(b.noGate).toBe(false);
  });

  it('quarter 1 of the basis case equals gate(): paid 5.0 %, fill 41.67 %, queued 7.0 %', () => {
    const run = runGate(basis());
    const q1 = run.rows[0]!;
    const ref = gate(0.12, 0.05);
    expect(q1.paid).toBeCloseTo(ref.paid * 100, 10);
    expect(q1.fill).toBeCloseTo(ref.fill, 10);
    expect(q1.queued).toBeCloseTo(ref.queued * 100, 10);
    expect(q1.paid).toBeCloseTo(5, 10);
    expect(q1.fill).toBeCloseTo(0.4167, 4);
    expect(q1.queued).toBeCloseTo(7, 10);
    expect(navPct(q1.paid)).toBe('5.0\u00a0%');
    expect(navPct(q1.queued)).toBe('7.0\u00a0%');
  });

  it('ruhig and welle use the redemptionWave defaults', () => {
    expect(CALM_REQUESTS).toBeCloseTo(0.03, 12);
    expect(WAVE_PEAK).toBeCloseTo(0.2, 12);
    expect(GATE_SCENARIOS.ruhig.requests).toBe(CALM_REQUESTS);
    expect(GATE_SCENARIOS.welle.profile).toBe('wave');
    expect(GATE_SCENARIOS.ohneGate.noGate).toBe(true);
  });

  it('matches every scenario and nothing else', () => {
    for (const id of GATE_SCENARIO_IDS)
      expect(matchGateScenario({ ...GATE_SCENARIOS[id] })).toBe(id);
    expect(matchGateScenario({ ...basis(), requests: 0.13 })).toBeNull();
    expect(matchGateScenario({ ...basis(), quarters: 6 })).toBeNull();
    expect(matchGateScenario({ ...basis(), reserve: 0.05 })).toBeNull();
    expect(matchGateScenario({ ...basis(), profile: 'wave' })).toBeNull();
    // without a gate the gate slider does not matter
    expect(matchGateScenario({ ...GATE_SCENARIOS.ohneGate, gate: 0.08 })).toBe('ohneGate');
    expect(matchGateScenario({ ...basis(), gate: 0.08 })).toBeNull();
  });
});

describe('request profile and parameters', () => {
  it('flat repeats the requests, wave follows redemptionWave', () => {
    expect(requestProfile(basis())).toEqual(Array(8).fill(0.12));
    const w = { ...GATE_SCENARIOS.welle, quarters: 6 };
    expect(requestProfile(w)).toEqual(redemptionWave({ quarters: 6, peak: WAVE_PEAK }));
  });

  it('finds the wave quarters', () => {
    expect(waveQuarters(basis())).toEqual([]);
    expect(waveQuarters({ ...GATE_SCENARIOS.welle })).toEqual([2, 3]);
    expect(waveQuarters({ ...GATE_SCENARIOS.welle, quarters: 4, requests: 0 })).toEqual([2, 3]);
  });

  it('no gate means a gate of 100 %', () => {
    expect(gateParams({ ...GATE_SCENARIOS.ohneGate }).gatePct).toBe(1);
    expect(gateParams(basis()).gatePct).toBe(0.05);
    expect(gateParams(basis()).startNav).toBe(100);
  });

  it('runGate equals simulateGate and adds the carried queue', () => {
    const s = { ...GATE_SCENARIOS.welle };
    const run = runGate(s);
    const sim = simulateGate(gateParams(s));
    expect(run.sim).toEqual(sim);
    expect(run.rows).toHaveLength(8);
    expect(run.rows[0]!.carried).toBe(0);
    for (let i = 1; i < run.rows.length; i++) {
      expect(run.rows[i]!.carried).toBeCloseTo(run.rows[i - 1]!.queued, 10);
    }
    expect(run.reserveStart).toBeCloseTo(10, 12);
  });
});

describe('gate KPIs', () => {
  it('basis: reserve gone in Q3, sales from Q3, a long queue', () => {
    const k = gateKpis(runGate(basis()));
    expect(k.fillQ1).toBeCloseTo(5 / 12, 12);
    expect(k.firstSaleQuarter).toBe(3);
    expect(k.reserveEmptyQuarter).toBe(3);
    expect(k.reserveLeft).toBeCloseTo(0, 12);
    expect(k.finalQueue).toBeGreaterThan(40);
    expect(k.maxQueue).toBeCloseTo(k.finalQueue, 12);
    expect(k.totalPaid).toBeLessThan(k.totalRequested);
    expect(k.totalSales).toBeGreaterThan(0);
  });

  it('calm: no queue; without reserve no empty quarter is reported', () => {
    const calm = gateKpis(runGate({ ...GATE_SCENARIOS.ruhig }));
    expect(calm.finalQueue).toBe(0);
    expect(calm.fillQ1).toBe(1);
    expect(calm.firstSaleQuarter).toBe(4);
    const none = gateKpis(runGate({ ...GATE_SCENARIOS.ruhig, reserve: 0 }));
    expect(none.reserveEmptyQuarter).toBeNull();
    expect(none.firstSaleQuarter).toBe(1);
  });

  it('no gate pays everything', () => {
    const k = gateKpis(runGate({ ...GATE_SCENARIOS.ohneGate }));
    expect(k.finalQueue).toBe(0);
    expect(k.totalPaid).toBeCloseTo(k.totalRequested, 10);
  });
});

describe('gate chart geometry', () => {
  const vals = (s: GateLabState) =>
    runGate(s).rows.map((r) => ({
      requested: r.requested,
      paid: r.paid,
      carried: r.carried,
      cap: r.cap,
    }));

  it('y maximum covers the bars and the gate, at least 5', () => {
    const v = vals(basis());
    const m = gateYMax(v, false);
    expect(m).toBeGreaterThanOrEqual(Math.max(...v.map((x) => x.requested)));
    expect(gateYMax([{ requested: 0, paid: 0, carried: 0, cap: 0 }], true)).toBeGreaterThanOrEqual(
      5,
    );
    // the gate counts only when it is on
    const capOnly = [{ requested: 1, paid: 1, carried: 0, cap: 80 }];
    expect(gateYMax(capOnly, false)).toBeGreaterThanOrEqual(80);
    expect(gateYMax(capOnly, true)).toBeLessThan(80);
  });

  it('bars sit in their slots, paid below requested, ribbons carry the queue', () => {
    const v = vals(basis());
    const g = gateGeom(v, geomOpts);
    expect(g.bars).toHaveLength(8);
    expect(g.ribbons).toHaveLength(7);
    g.bars.forEach((b, i) => {
      expect(b.x).toBeGreaterThanOrEqual(geomOpts.left + g.slot * i);
      expect(b.x + b.w).toBeLessThanOrEqual(geomOpts.left + g.slot * (i + 1));
      expect(b.yReq).toBeLessThanOrEqual(b.yPaid);
      expect(b.yPaid).toBeLessThanOrEqual(geomOpts.base);
      expect(b.yReq).toBeGreaterThanOrEqual(geomOpts.top);
    });
    // ribbon i: from the queue of bar i (paid..requested) to the carried part of bar i + 1
    // the part paid from the reserve sits at the bottom of the paid fill
    const withRes = gateGeom(
      runGate(basis()).rows.map((r) => ({ ...r })),
      geomOpts,
    );
    expect(withRes.bars[0]!.yRes).toBeCloseTo(withRes.bars[0]!.yPaid, 6);
    expect(withRes.bars[2]!.yRes).toBeLessThan(geomOpts.base);
    expect(withRes.bars[3]!.yRes).toBe(geomOpts.base);
    expect(g.bars[0]!.yRes).toBe(geomOpts.base);
    const pts = g.ribbons[0]!.split(' ').map((p) => p.split(',').map(Number));
    expect(pts).toHaveLength(4);
    const h0 = pts[0]![1]! - pts[1]![1]!;
    const h1 = pts[3]![1]! - pts[2]![1]!;
    expect(Math.abs(h0 - h1)).toBeLessThan(0.2);
    expect(g.ticks[0]!.v).toBe(0);
    expect(g.ticks[0]!.y).toBe(geomOpts.base);
  });

  it('no queue, no ribbon', () => {
    const g = gateGeom(vals({ ...GATE_SCENARIOS.ruhig }), geomOpts);
    expect(g.ribbons.every((r) => r === '')).toBe(true);
  });
});

describe('gate text', () => {
  const keys = (s: GateLabState) => gateText(s, runGate(s)).map((l) => l.key);

  it('picks sentences for the state', () => {
    expect(keys(basis())).toEqual([
      'eg.gate.see.q1Gated',
      'eg.gate.see.queueGrows',
      'eg.gate.see.reserveEmpty',
    ]);
    expect(keys({ ...GATE_SCENARIOS.ruhig })).toEqual([
      'eg.gate.see.q1Full',
      'eg.gate.see.queueNone',
      'eg.gate.see.reserveEmpty',
    ]);
    expect(keys({ ...GATE_SCENARIOS.welle })).toEqual([
      'eg.gate.see.q1Full',
      'eg.gate.see.wave',
      'eg.gate.see.reserveEmpty',
    ]);
    expect(keys({ ...GATE_SCENARIOS.ohneGate })).toEqual([
      'eg.gate.see.noGate',
      'eg.gate.see.reserveEmpty',
    ]);
    expect(keys({ ...basis(), reserve: 0 })).toContain('eg.gate.see.noReserve');
    expect(keys({ ...GATE_SCENARIOS.ruhig, reserve: 0.2, quarters: 4 })).toContain(
      'eg.gate.see.reserveOk',
    );
  });

  it('fills the numbers from the run', () => {
    const lines = gateText(basis(), runGate(basis()));
    expect(lines[0]!.vars).toEqual({
      req: '12.0\u00a0%',
      gate: '5.0\u00a0%',
      fill: '41.7\u00a0%',
      queued: '7.0\u00a0%',
    });
    expect(lines[2]!.vars).toEqual({ reserve: '10\u00a0%', q: 'Q3' });
    const wave = gateText({ ...GATE_SCENARIOS.welle }, runGate({ ...GATE_SCENARIOS.welle }));
    expect(wave[1]!.vars).toMatchObject({ from: 'Q2', to: 'Q3' });
  });

  it('every text key exists in the dictionary', () => {
    const states: GateLabState[] = [
      basis(),
      { ...GATE_SCENARIOS.ruhig, reserve: 0.2, quarters: 4 },
      { ...basis(), reserve: 0 },
      ...GATE_SCENARIO_IDS.map((id) => ({ ...GATE_SCENARIOS[id] })),
    ];
    for (const s of states) {
      for (const l of gateText(s, runGate(s))) expect(evergreen.de[l.key]).toBeTruthy();
    }
    expect(qLabel(3)).toBe('Q3');
  });
});

describe('secondary', () => {
  it('reference 85 %, 8 %, 3 years: MOIC 1.482×, IRR 14.01 %, at NAV 8.00 %', () => {
    const p = secPaths(SEC_SCENARIOS.referenz);
    expect(p.result.moic).toBeCloseTo(1.482, 3);
    expect(p.result.irr).toBeCloseTo(0.1401, 4);
    expect(p.result.irrAtPar).toBeCloseTo(0.08, 10);
    expect(p.t).toEqual([0, 1, 2, 3]);
    expect(p.disc[0]).toBeCloseTo(100 / 0.85, 10);
    expect(p.par[0]).toBeCloseTo(100, 10);
    expect(p.disc[3]).toBeCloseTo(100 * p.result.moic, 10);
    expect(p.par[3]).toBeCloseTo(100 * p.result.proceeds, 10);
    // the IRR path starts at the stake and ends at the same value
    expect(p.irrPath[0]).toBeCloseTo(100, 10);
    expect(p.irrPath[3]).toBeCloseTo(p.disc[3]!, 8);
  });

  it('a fractional holding period (morph) ends with an extra point', () => {
    const p = secPaths({ price: 0.85, growth: 0.08, years: 2.5 });
    expect(p.t).toEqual([0, 1, 2, 2.5]);
    expect(p.disc[3]).toBeCloseTo(100 * secondaryDiscount(0.85, 0.08, 2.5).moic, 10);
  });

  it('irrByHolding covers 1..8 years and the discount effect fades', () => {
    const h = irrByHolding(0.85, 0.08);
    expect(h).toHaveLength(SEC_RANGES.years.max);
    expect(h[2]!.irr).toBeCloseTo(0.1401, 4);
    expect(h[2]!.moic).toBeCloseTo(1.482, 3);
    for (const r of h) expect(r.irrPar).toBeCloseTo(0.08, 10);
    for (let i = 1; i < h.length; i++) {
      expect(h[i]!.irr - h[i]!.irrPar).toBeLessThan(h[i - 1]!.irr - h[i - 1]!.irrPar);
    }
  });

  it('matches scenarios', () => {
    for (const id of SEC_SCENARIO_IDS) expect(matchSecScenario({ ...SEC_SCENARIOS[id] })).toBe(id);
    expect(matchSecScenario({ price: 0.86, growth: 0.08, years: 3 })).toBeNull();
  });

  it('picks sentences for discount, premium, par and loss', () => {
    const keys = (price: number, growth: number, years: number) =>
      secText({ price, growth, years }).map((l) => l.key);
    expect(keys(0.85, 0.08, 3)).toEqual([
      'eg.sec.see.discount',
      'eg.sec.see.result',
      'eg.sec.see.fade',
      'eg.sec.see.caveat',
    ]);
    expect(keys(1.05, 0.08, 3)).toEqual([
      'eg.sec.see.premium',
      'eg.sec.see.result',
      'eg.sec.see.fade',
    ]);
    expect(keys(1, 0.08, 3)).toEqual(['eg.sec.see.par', 'eg.sec.see.result']);
    expect(keys(1.1, -0.05, 2)).toEqual([
      'eg.sec.see.premium',
      'eg.sec.see.loss',
      'eg.sec.see.fade',
    ]);
    const ref = secText(SEC_SCENARIOS.referenz);
    expect(ref[0]!.vars).toEqual({ price: '85\u00a0%', nav: '117.6', uplift: '17.6\u00a0%' });
    expect(ref[1]!.vars).toMatchObject({ moic: '1.48×', irr: '14.0\u00a0%', irrPar: '8.0\u00a0%' });
    for (const l of ref) expect(evergreen.de[l.key]).toBeTruthy();
  });
});

describe('niceDomain', () => {
  it('covers the values with room and returns nice ticks', () => {
    const d = niceDomain([100, 148.2], [100]);
    expect(d.lo).toBeLessThan(100);
    expect(d.hi).toBeGreaterThan(148.2);
    expect(d.ticks[0]).toBeGreaterThanOrEqual(d.lo);
    expect(d.ticks[d.ticks.length - 1]).toBeLessThanOrEqual(d.hi);
  });

  it('handles a flat series', () => {
    const d = niceDomain([0.08, 0.08], []);
    expect(d.lo).toBeLessThan(0.08);
    expect(d.hi).toBeGreaterThan(0.08);
  });

  it('does not add room below a series that starts at zero', () => {
    const d = niceDomain([0.3, 0.08], [0]);
    expect(d.lo).toBe(0);
    expect(d.hi).toBeGreaterThan(0.3);
    const neg = niceDomain([-0.3, -0.08], [0]);
    expect(neg.hi).toBe(0);
    expect(neg.lo).toBeLessThan(-0.3);
  });

  it('includes zero for negative values', () => {
    const d = niceDomain([-0.2, 0.5], [0]);
    expect(d.lo).toBeLessThan(-0.2);
    expect(d.ticks).toContain(0);
  });
});

describe('spreadLabels', () => {
  it('keeps labels apart, in order and inside the bounds', () => {
    const out = spreadLabels([50, 52, 120], 14, 0, 200);
    expect(out[1]! - out[0]!).toBeGreaterThanOrEqual(14 - 1e-9);
    expect(out[2]).toBe(120);
    const back = spreadLabels([195, 199, 10], 14, 0, 200);
    expect(back[1]).toBeLessThanOrEqual(200);
    expect(back[1]! - back[0]!).toBeGreaterThanOrEqual(14 - 1e-9);
    expect(back[2]).toBe(10);
  });

  it('clamps to the bounds and spreads evenly when crowded', () => {
    expect(spreadLabels([-20], 10, 0, 100)).toEqual([0]);
    expect(spreadLabels([], 10, 0, 100)).toEqual([]);
    expect(spreadLabels([5, 5, 5], 60, 0, 100)).toEqual([0, 50, 100]);
    expect(spreadLabels([5], 200, 0, 100)).toEqual([5]);
  });
});

describe('segmentsAbove', () => {
  it('finds the parts above the level with exact crossings', () => {
    const segs = segmentsAbove([0, 1, 2, 3, 4], [0, 2, 0, 2, 2], 1);
    expect(segs).toHaveLength(2);
    expect(segs[0]).toEqual([
      [0.5, 1],
      [1, 2],
      [1.5, 1],
    ]);
    // open at the end: closed down to the level
    expect(segs[1]).toEqual([
      [2.5, 1],
      [3, 2],
      [4, 2],
      [4, 1],
    ]);
  });

  it('starts at the first point and at a point on the level', () => {
    expect(segmentsAbove([0, 1], [3, 0], 1)).toEqual([
      [
        [0, 1],
        [0, 3],
        [2 / 3, 1],
      ],
    ]);
    expect(segmentsAbove([0, 1, 2], [1, 2, 1], 1)).toEqual([
      [
        [0, 1],
        [1, 2],
        [2, 1],
      ],
    ]);
    expect(segmentsAbove([0, 1], [0, 0.5], 1)).toEqual([]);
  });
});
