import { describe, expect, it } from 'vitest';
import { EXAMPLE_FUND, exampleFund } from '@/lib/pm';
import { fondsstruktur as dict } from '@/i18n/dict/fondsstruktur';
import {
  FLOW_STEPS,
  NODE_IDS,
  STEP_COUNT,
  activeNodes,
  allFlowGeometry,
  center,
  clampStep,
  flowAmounts,
  flowIndex,
  flowStates,
  labelWidth,
  linkSegment,
  overlaps,
  placeLabels,
  quadAt,
  rayExit,
  schemaLayout,
  schemaMode,
  strokeWidth,
  type FlowId,
  type Rect,
} from '@/lib/labs/fondsstruktur';

const onBorder = (r: Rect, p: { x: number; y: number }, tol = 0.01) =>
  (Math.abs(p.x - r.x) < tol || Math.abs(p.x - (r.x + r.w)) < tol) &&
  p.y >= r.y - tol &&
  p.y <= r.y + r.h + tol
    ? true
    : (Math.abs(p.y - r.y) < tol || Math.abs(p.y - (r.y + r.h)) < tol) &&
      p.x >= r.x - tol &&
      p.x <= r.x + r.w + tol;

const inside = (r: Rect, p: { x: number; y: number }) =>
  p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;

describe('flow steps', () => {
  it('has the seven flows in teaching order with the right colours', () => {
    expect(FLOW_STEPS.map((f) => f.id)).toEqual([
      'zusage',
      'abruf',
      'investition',
      'fee',
      'exit',
      'ausschuettung',
      'carry',
    ]);
    expect(STEP_COUNT).toBe(7);
    const kind = Object.fromEntries(FLOW_STEPS.map((f) => [f.id, f.kind]));
    expect(kind).toMatchObject({
      zusage: 'commit',
      abruf: 'call',
      investition: 'call',
      fee: 'fee',
      exit: 'dist',
      ausschuettung: 'dist',
      carry: 'carry',
    });
    expect(flowIndex('fee')).toBe(3);
  });

  it('clamps steps', () => {
    expect(clampStep(-3)).toBe(0);
    expect(clampStep(99)).toBe(6);
    expect(clampStep(2.4)).toBe(2);
    expect(clampStep(Number.NaN)).toBe(0);
  });

  it('reveals flows one after the other', () => {
    const s = flowStates(2, false);
    expect(s.zusage).toBe('past');
    expect(s.abruf).toBe('past');
    expect(s.investition).toBe('active');
    expect(s.fee).toBe('hidden');
    expect(Object.values(flowStates(4, true)).every((x) => x === 'active')).toBe(true);
  });

  it('marks the nodes of the active flow', () => {
    expect([...activeNodes(3, false)].sort()).toEqual(['fonds', 'manco']);
    expect(activeNodes(0, true).size).toBe(NODE_IDS.length);
  });
});

describe('amounts from the calculation core', () => {
  const r = exampleFund();
  const a = flowAmounts(r, EXAMPLE_FUND);

  it('match the example fund summary', () => {
    expect(a.zusage).toBe(EXAMPLE_FUND.commitment);
    expect(a.abruf).toBeCloseTo(r.summary.paidIn, 6);
    expect(a.fee).toBeCloseTo(160_206, 0);
    expect(a.carry).toBeCloseTo(168_435, 0);
    expect(a.ausschuettung).toBeCloseTo(r.summary.lpDistributions, 6);
  });

  it('are consistent: calls = investments + fees paid from calls; exits feed LP, carry, fees', () => {
    expect(a.investition).toBeLessThan(a.abruf);
    expect(a.abruf).toBeLessThanOrEqual(a.zusage + 1e-6);
    const feesFromDistributions = a.fee - (a.abruf - a.investition);
    expect(a.exit).toBeCloseTo(a.ausschuettung + a.carry + feesFromDistributions, 4);
    expect(a.exit / a.investition).toBeCloseTo(r.summary.grossMoic, 6);
  });

  it('turn into stroke widths that grow with the amount', () => {
    expect(strokeWidth(0, 100, 'wide')).toBe(3);
    expect(strokeWidth(100, 100, 'wide')).toBe(14);
    expect(strokeWidth(100, 100, 'narrow')).toBe(11);
    expect(strokeWidth(50, 0, 'wide')).toBe(3);
    expect(strokeWidth(200, 100, 'wide')).toBe(14);
    expect(strokeWidth(30, 100, 'wide')).toBeLessThan(strokeWidth(60, 100, 'wide'));
  });
});

describe('layout', () => {
  it('switches to the vertical layout below 520 px', () => {
    expect(schemaMode(326)).toBe('narrow');
    expect(schemaMode(519)).toBe('narrow');
    expect(schemaMode(520)).toBe('wide');
    const n = schemaLayout(326);
    expect(n.mode).toBe('narrow');
    expect(n.h).toBeGreaterThan(n.w);
    const w = schemaLayout(968);
    expect(w.mode).toBe('wide');
    expect(w.w).toBeCloseTo(968, 6);
    expect(w.h).toBeLessThan(w.w);
    expect(schemaLayout(0, 'wide').k).toBe(1);
  });

  for (const width of [326, 400, 660, 968]) {
    it(`keeps nodes inside the box and apart at ${width} px`, () => {
      const l = schemaLayout(width);
      for (const id of NODE_IDS) {
        const r = l.nodes[id];
        expect(r.x).toBeGreaterThanOrEqual(0);
        expect(r.y).toBeGreaterThanOrEqual(0);
        expect(r.x + r.w).toBeLessThanOrEqual(l.w + 1e-6);
        expect(r.y + r.h).toBeLessThanOrEqual(l.h + 1e-6);
      }
      for (let i = 0; i < NODE_IDS.length; i++) {
        for (let j = i + 1; j < NODE_IDS.length; j++) {
          expect(overlaps(l.nodes[NODE_IDS[i]!], l.nodes[NODE_IDS[j]!], 8)).toBe(false);
        }
      }
      // touch targets: every node at least 44 px high
      for (const id of NODE_IDS) expect(l.nodes[id].h).toBeGreaterThanOrEqual(44);
    });
  }

  it('finds where a ray leaves a rectangle', () => {
    const r = { x: 0, y: 0, w: 10, h: 4 };
    expect(rayExit(r, { x: 5, y: 2 }, { x: 1, y: 0 })).toEqual({ x: 10, y: 2 });
    expect(rayExit(r, { x: 5, y: 2 }, { x: -1, y: 0 })).toEqual({ x: 0, y: 2 });
    expect(rayExit(r, { x: 5, y: 2 }, { x: 0, y: 1 })).toEqual({ x: 5, y: 4 });
    expect(rayExit(r, { x: 5, y: 2 }, { x: 0, y: -1 })).toEqual({ x: 5, y: 0 });
    expect(rayExit(r, { x: 5, y: 2 }, { x: 0, y: 0 })).toEqual({ x: 5, y: 2 });
    expect(center(r)).toEqual({ x: 5, y: 2 });
  });

  it('evaluates a quadratic curve', () => {
    const a = { x: 0, y: 0 };
    const c = { x: 5, y: 10 };
    const b = { x: 10, y: 0 };
    expect(quadAt(a, c, b, 0)).toEqual(a);
    expect(quadAt(a, c, b, 1)).toEqual(b);
    expect(quadAt(a, c, b, 0.5)).toEqual({ x: 5, y: 5 });
  });
});

describe('flow geometry', () => {
  const amounts = flowAmounts(exampleFund(), EXAMPLE_FUND);
  for (const width of [326, 400, 519, 520, 600, 660, 708, 800, 968, 1100]) {
    const l = schemaLayout(width);
    const geos = allFlowGeometry(l, amounts);

    it(`starts and ends every arrow outside the nodes at ${width} px`, () => {
      for (const g of geos) {
        const f = FLOW_STEPS.find((x) => x.id === g.id)!;
        const a = l.nodes[f.from];
        const b = l.nodes[f.to];
        expect(inside(a, g.start)).toBe(false);
        expect(inside(b, g.tip)).toBe(false);
        // start and tip are close to their node border (the gap)
        const gapA = Math.min(
          Math.abs(g.start.x - a.x),
          Math.abs(g.start.x - (a.x + a.w)),
          Math.abs(g.start.y - a.y),
          Math.abs(g.start.y - (a.y + a.h)),
        );
        expect(gapA).toBeLessThan(12);
        expect(g.d.startsWith('M')).toBe(true);
        expect(g.head.split(' ')).toHaveLength(3);
        // the curve does not run through any other node
        for (const id of NODE_IDS) {
          if (id === f.from || id === f.to) continue;
          for (let t = 0; t <= 1; t += 0.05) {
            expect(inside(l.nodes[id], quadAt(g.start, g.control, g.end, t))).toBe(false);
          }
        }
      }
    });

    it(`keeps parallel lanes apart at ${width} px`, () => {
      const pairs: Array<[FlowId, FlowId]> = [
        ['zusage', 'abruf'],
        ['abruf', 'ausschuettung'],
        ['investition', 'exit'],
      ];
      for (const [p, q] of pairs) {
        const gp = geos.find((g) => g.id === p)!;
        const gq = geos.find((g) => g.id === q)!;
        const mp = quadAt(gp.start, gp.control, gp.end, 0.5);
        const mq = quadAt(gq.start, gq.control, gq.end, 0.5);
        const dist = Math.hypot(mp.x - mq.x, mp.y - mq.y);
        expect(dist).toBeGreaterThan((gp.width + gq.width) / 2 + 2);
      }
    });

    it(`draws thicker arrows for larger amounts at ${width} px`, () => {
      const w = Object.fromEntries(geos.map((g) => [g.id, g.width]));
      expect(w.exit).toBeGreaterThan(w.ausschuettung!);
      expect(w.ausschuettung).toBeGreaterThan(w.abruf!);
      expect(w.abruf).toBeGreaterThan(w.fee!);
      expect(w.zusage).toBe(2.5);
    });

    it(`places all seven labels without overlaps at ${width} px`, () => {
      const texts = Object.fromEntries(
        FLOW_STEPS.map((f) => [f.id, dict.de[`flow.${f.id}.pill` as keyof typeof dict.de]]),
      );
      const boxes = placeLabels(l, geos, texts);
      expect(boxes).toHaveLength(7);
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i]!;
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.x + b.w).toBeLessThanOrEqual(l.w + 1e-6);
        for (let j = i + 1; j < boxes.length; j++) {
          expect(overlaps(b, boxes[j]!), `${b.id} vs ${boxes[j]!.id}`).toBe(false);
        }
        for (const id of NODE_IDS) {
          expect(overlaps(b, l.nodes[id]), `${b.id} on ${id}`).toBe(false);
        }
      }
    });

    it(`places the English labels without overlaps at ${width} px`, () => {
      const texts = Object.fromEntries(
        FLOW_STEPS.map((f) => [f.id, dict.en[`flow.${f.id}.pill` as keyof typeof dict.en]]),
      );
      const boxes = placeLabels(l, geos, texts);
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          expect(overlaps(boxes[i]!, boxes[j]!)).toBe(false);
        }
      }
    });
  }

  it('skips flows without a label text', () => {
    const l = schemaLayout(968);
    const geos = allFlowGeometry(l, amounts);
    expect(placeLabels(l, geos, { abruf: 'Abruf' }).map((b) => b.id)).toEqual(['abruf']);
    expect(labelWidth('ABRUF')).toBeGreaterThan(30);
  });

  it('keeps the best spot when no free spot exists', () => {
    const l = schemaLayout(968);
    const geos = allFlowGeometry(l, amounts).filter((g) => g.id === 'fee');
    // a huge label cannot avoid the nodes; it is placed anyway
    const boxes = placeLabels(l, geos, { fee: 'X'.repeat(120) });
    expect(boxes).toHaveLength(1);
  });

  it('clips the structural link at both node borders', () => {
    const l = schemaLayout(968);
    const [a, b] = linkSegment(l, 'gp', 'manco');
    expect(onBorder(l.nodes.gp, a)).toBe(true);
    expect(onBorder(l.nodes.manco, b)).toBe(true);
  });
});
