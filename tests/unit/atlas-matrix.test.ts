import { describe, expect, it } from 'vitest';
import { ATLAS, GPS } from '@/data/gp';
import type { Gp } from '@/data/gp/types';
import { aumBars } from '@/lib/atlas/aum';
import { boxesOverlap, pointBoxDistance, type Box } from '@/lib/atlas/labels';
import { bubbleRadius, nearestDot, peekPlacement } from '@/lib/atlas/matrix';
import {
  bubbleKind,
  capsWidth,
  layoutMatrix,
  matrixGeometry,
  midLines,
  plotPixel,
} from '@/lib/atlas/matrix-layout';
import { nearestHouse, outliers } from '@/lib/atlas/compare';
import { dealSpan, packLanes } from '@/lib/atlas/deals';

describe('outliers', () => {
  it('marks only the values that differ from the majority', () => {
    expect(outliers(['USA', 'USA', 'Schweiz'])).toEqual([false, false, true]);
    expect(outliers(['USA', 'USA'])).toEqual([false, false]);
    expect(outliers(['A', 'B', 'C'])).toEqual([true, true, true]);
    expect(outliers(['A', 'B'])).toEqual([true, true]);
    expect(outliers(['A'])).toEqual([false]);
    expect(outliers([])).toEqual([]);
  });
});
import { parseTime } from '@/components/atlas/flip';

describe('parseTime', () => {
  it('reads ms and s (registered properties compute to seconds)', () => {
    expect(parseTime('680ms', 1)).toBe(680);
    expect(parseTime(' 0.68s', 1)).toBe(680);
    expect(parseTime('0ms', 1)).toBe(0);
    expect(parseTime('', 520)).toBe(520);
    expect(parseTime('fast', 520)).toBe(520);
  });
});

const asBox = (l: { x: number; y: number; w: number; h: number }): Box => ({
  x0: l.x,
  y0: l.y,
  x1: l.x + l.w,
  y1: l.y + l.h,
});

describe('bubbleRadius', () => {
  it('is area-true: the area ratio equals the AuM ratio (min radius 0)', () => {
    const range = { min: 0, max: 24 };
    const a = bubbleRadius(1368, 1368, range);
    const b = bubbleRadius(109, 1368, range);
    expect((a * a) / (b * b)).toBeCloseTo(1368 / 109, 6);
  });

  it('maps the largest house to the max radius and stays in range', () => {
    const range = { min: 7, max: 24 };
    const { max } = aumBars(GPS);
    for (const g of GPS) {
      const r = bubbleRadius(g.aum.usdBn, max, range);
      expect(r).toBeGreaterThanOrEqual(range.min);
      expect(r).toBeLessThanOrEqual(range.max);
    }
    expect(bubbleRadius(max, max, range)).toBe(24);
    expect(bubbleRadius(null, max, range)).toBe(10);
    expect(bubbleRadius(50, 0, range)).toBe(10);
  });
});

describe('nearestDot', () => {
  const dots = [
    { id: 'a', px: 100, py: 100, r: 6 },
    { id: 'b', px: 124, py: 100, r: 6 },
    { id: 'big', px: 300, py: 100, r: 24 },
  ];
  it('picks the nearest centre within the reach', () => {
    expect(nearestDot(dots, 110, 100)).toBe('a');
    expect(nearestDot(dots, 114, 100)).toBe('b');
    expect(nearestDot(dots, 100, 121)).toBe('a');
    expect(nearestDot(dots, 100, 123)).toBeNull();
  });
  it('gives every dot at least a 44 px wide target, big bubbles their size plus 8', () => {
    expect(nearestDot(dots, 78.5, 100)).toBe('a');
    expect(nearestDot(dots, 300, 131)).toBe('big');
    expect(nearestDot(dots, 300, 133)).toBeNull();
  });
});

describe('peekPlacement', () => {
  const card = { w: 272, h: 196 };
  const plot = { width: 1000, height: 480 };
  it('sits to the right of the dot, growing upwards', () => {
    const p = peekPlacement({ x: 300, y: 300, r: 10 }, card, plot);
    expect(p.side).toBe('right');
    expect(p.left).toBe(322);
    expect(p.bottom).toBe(170);
  });
  it('flips left at the right border and grows down near the top', () => {
    const p = peekPlacement({ x: 900, y: 40, r: 10 }, card, plot);
    expect(p.side).toBe('left');
    expect(p.left + card.w).toBe(878);
    expect(p.top).toBe(30);
  });
  it('goes above or below on narrow plots and never covers the dot', () => {
    const narrow = { width: 340, height: 420 };
    const up = peekPlacement({ x: 170, y: 300, r: 8 }, { w: 240, h: 200 }, narrow);
    expect(up.side).toBe('above');
    expect(narrow.height - up.bottom!).toBeLessThanOrEqual(300 - 8);
    const down = peekPlacement({ x: 170, y: 60, r: 8 }, { w: 240, h: 200 }, narrow);
    expect(down.side).toBe('below');
    expect(down.top!).toBeGreaterThanOrEqual(68);
    expect(down.left).toBeGreaterThanOrEqual(4);
    expect(down.left + 240).toBeLessThanOrEqual(336);
  });
  it('stays inside the plot for every house on every axis pair', () => {
    for (const [w, h] of [
      [760, 488],
      [1124, 488],
    ] as const) {
      for (const xa of ATLAS.axes)
        for (const ya of ATLAS.axes) {
          if (xa.id === ya.id) continue;
          const L = layoutMatrix(GPS, { x: xa.id, y: ya.id }, { x: xa, y: ya }, w, h + 32);
          for (const d of L.dots) {
            const p = peekPlacement({ x: d.px, y: d.py, r: d.r }, card, { width: w, height: h });
            expect(p.left).toBeGreaterThanOrEqual(0);
            expect(p.left + card.w).toBeLessThanOrEqual(w);
            const top = p.top ?? h - p.bottom! - card.h;
            expect(top).toBeGreaterThanOrEqual(0);
            // never on top of its own bubble
            const box = { x0: p.left, y0: top, x1: p.left + card.w, y1: top + card.h };
            expect(pointBoxDistance(d.px, d.py, box)).toBeGreaterThanOrEqual(d.r);
          }
        }
    }
  });
});

describe('nearestHouse', () => {
  it('finds the closest house on the two axes', () => {
    const id = nearestHouse(GPS, 'blackstone', { x: 'size', y: 'spec' });
    const bx = GPS.find((g) => g.id === 'blackstone')!;
    const dist = (g: Gp) => Math.hypot(g.pos.size - bx.pos.size, g.pos.spec - bx.pos.spec);
    const best = Math.min(...GPS.filter((g) => g !== bx).map(dist));
    expect(dist(GPS.find((g) => g.id === id)!)).toBe(best);
    expect(nearestHouse(GPS, 'nobody', { x: 'size', y: 'spec' })).toBeNull();
    expect(nearestHouse([bx], 'blackstone', { x: 'size', y: 'spec' })).toBeNull();
  });
});

describe('layoutMatrix', () => {
  it('derives geometry, kinds and quadrants from the data', () => {
    const g = matrixGeometry(880, 520);
    expect(g.narrow).toBe(false);
    expect(matrixGeometry(340, 420).narrow).toBe(true);
    const c = plotPixel({ id: '', x: 50, y: 50 }, g);
    expect(midLines(g)).toEqual({ x: c.px, y: c.py });
    expect(capsWidth('ABC', 10)).toBe(21);
    expect(bubbleKind(GPS.find((x) => x.id === 'blackstone')!)).toBe('listed');
    expect(bubbleKind(GPS.find((x) => x.id === 'permira')!)).toBe('missing');
    expect(bubbleKind(GPS.find((x) => x.id === 'bain')!)).toBe('private');
    const L = layoutMatrix(
      GPS,
      { x: 'size', y: 'spec' },
      { x: ATLAS.axes[0]!, y: ATLAS.axes[1]! },
      880,
      520,
    );
    expect(L.quads.reduce((s, q) => s + q.count, 0)).toBe(GPS.length);
    expect(L.dots.map((d) => d.px)).toEqual([...L.dots.map((d) => d.px)].sort((a, b) => a - b));
  });

  it('places every label, free and unambiguous, on all axis pairs and widths', () => {
    for (const [w, h] of [
      [326, 437],
      [760, 520],
      [1124, 520],
    ] as const) {
      for (const xa of ATLAS.axes)
        for (const ya of ATLAS.axes) {
          if (xa.id === ya.id) continue;
          const L = layoutMatrix(GPS, { x: xa.id, y: ya.id }, { x: xa, y: ya }, w, h);
          const labels = [...L.labels.values()];
          const tag = `${w} ${xa.id}/${ya.id}`;
          expect(labels).toHaveLength(GPS.length);
          for (const [i, a] of labels.entries()) {
            expect(a.hidden, tag).toBe(false);
            // inside the plot area (only the padding of 2 px may touch a neighbour)
            expect(a.x, tag).toBeGreaterThanOrEqual(L.geo.area.x0);
            expect(a.y, tag).toBeGreaterThanOrEqual(0);
            expect(a.x + a.w, tag).toBeLessThanOrEqual(w);
            expect(a.y + a.h, tag).toBeLessThanOrEqual(L.geo.area.y1);
            // the own dot is the nearest one, or a leader ties the label to it
            if (a.ambiguous) expect(a.leader, `${tag} ${a.id}`).not.toBeNull();
            for (const b of labels.slice(i + 1))
              expect(boxesOverlap(asBox(a), asBox(b)), `${tag} ${a.id}/${b.id}`).toBe(false);
            for (const d of L.dots) {
              if (d.id === a.id) continue;
              // the round bubble, not its bounding square
              expect(
                pointBoxDistance(d.px, d.py, asBox(a)),
                `${tag} ${a.id} on ${d.id}`,
              ).toBeGreaterThanOrEqual(d.r - 0.5);
            }
            for (const q of L.quads) expect(boxesOverlap(asBox(a), q.box), tag).toBe(false);
          }
        }
    }
  });

  it('keeps working with five more houses', () => {
    const extra = GPS.slice(0, 5).map((g, i) => ({
      ...g,
      id: `${g.id}-x`,
      name: `${g.name} Neu`,
      abbr: `${g.abbr}X`,
      pos: { ...g.pos, size: (g.pos.size + 17 * (i + 1)) % 100, spec: (g.pos.spec + 29) % 100 },
    }));
    const all = [...GPS, ...extra];
    const L = layoutMatrix(
      all,
      { x: 'size', y: 'spec' },
      { x: ATLAS.axes[0]!, y: ATLAS.axes[1]! },
      1124,
      520,
    );
    expect(L.dots).toHaveLength(all.length);
    expect(L.quads.reduce((s, q) => s + q.count, 0)).toBe(all.length);
    expect([...L.labels.values()].every((l) => !l.hidden)).toBe(true);
  });
});

describe('dealSpan and packLanes', () => {
  it('reads entry and exit years from the deal text', () => {
    expect(dealSpan({ y: '2015, Buyout; Börsengang 2024', s: 'IPO' })).toEqual({
      from: 2015,
      to: 2024,
      kind: 'span',
    });
    expect(dealSpan({ y: '2006, Buyout; Verkauf an Liberty Media 2016/17', s: 'EXITED' })).toEqual({
      from: 2006,
      to: 2016,
      kind: 'span',
    });
    expect(dealSpan({ y: 'Buyout Betreuung; Börsengang 2024', s: 'IPO' })).toEqual({
      from: null,
      to: 2024,
      kind: 'exit-only',
    });
    expect(dealSpan({ y: '2022, Verkauf an Nucor', s: 'EXITED' }).kind).toBe('exit-only');
    expect(dealSpan({ y: '2021, Take-private', s: 'CLOSED' })).toEqual({
      from: 2021,
      to: null,
      kind: 'entry',
    });
    expect(dealSpan({ y: 'Buyout Labordiagnostik', s: 'CLOSED' }).kind).toBe('none');
  });

  it('covers every deal of the atlas without inventing years', () => {
    for (const g of GPS)
      for (const d of g.deals) {
        const sp = dealSpan(d);
        for (const y of [sp.from, sp.to]) if (y !== null) expect(d.y).toContain(String(y));
        if (sp.from !== null && sp.to !== null) expect(sp.to).toBeGreaterThan(sp.from);
      }
  });

  it('packs overlapping labels into separate lanes', () => {
    const items = [
      { id: 'a', x0: 0, x1: 100 },
      { id: 'b', x0: 50, x1: 120 },
      { id: 'c', x0: 115, x1: 200 },
    ];
    const lanes = packLanes(items, (t) => t, 10);
    const lane = Object.fromEntries(lanes.map((l) => [l.item.id, l.lane]));
    expect(lane).toEqual({ a: 0, b: 1, c: 0 });
  });
});
