import { describe, expect, it } from 'vitest';
import {
  boxesOverlap,
  candidates,
  leaderLine,
  monoWidth,
  outsideArea,
  overlapArea,
  placeLabels,
  type Box,
  type LabelInput,
} from '@/lib/atlas/labels';
import { mulberry32 } from '@/lib/pm/rng';
import { GPS, ATLAS } from '@/data/gp';
import { matrixPoints, toPixel } from '@/lib/atlas/matrix';

const box = (x0: number, y0: number, x1: number, y1: number): Box => ({ x0, y0, x1, y1 });
const asBox = (p: { x: number; y: number; w: number; h: number }): Box =>
  box(p.x, p.y, p.x + p.w, p.y + p.h);

describe('geometry helpers', () => {
  it('computes overlap areas', () => {
    expect(overlapArea(box(0, 0, 10, 10), box(5, 5, 15, 15))).toBe(25);
    expect(overlapArea(box(0, 0, 10, 10), box(10, 0, 20, 10))).toBe(0);
    expect(boxesOverlap(box(0, 0, 10, 10), box(9, 9, 12, 12))).toBe(true);
    expect(boxesOverlap(box(0, 0, 10, 10), box(11, 0, 12, 10))).toBe(false);
  });

  it('measures the part outside the bounds', () => {
    expect(outsideArea(box(0, 0, 10, 10), 100, 100)).toBe(0);
    expect(outsideArea(box(-5, 0, 5, 10), 100, 100)).toBe(50);
    expect(outsideArea(box(95, 95, 105, 105), 100, 100)).toBe(75);
  });

  it('lists the right side first, with shifted fallbacks', () => {
    const c = candidates({ id: 'a', x: 50, y: 50, w: 20, h: 10 }, 4, 6);
    expect(c[0]!.side).toBe('right');
    expect(c[0]!.box.x0).toBe(60);
    expect(c[1]!.side).toBe('left');
    expect(c[1]!.box.x1).toBe(40);
    expect(c.length).toBe(32);
  });

  it('estimates mono label widths', () => {
    expect(monoWidth('BX', 10)).toBe(12);
    expect(monoWidth('KKR', 10, 5)).toBe(28);
  });
});

describe('placeLabels', () => {
  it('puts a lone label to the right of its dot', () => {
    const [p] = placeLabels([{ id: 'a', x: 50, y: 50, w: 30, h: 12 }], { width: 200, height: 200 });
    expect(p!.side).toBe('right');
    expect(p!.hidden).toBe(false);
    expect(p!.overlap).toBe(0);
  });

  it('flips to the left at the right border', () => {
    const [p] = placeLabels([{ id: 'a', x: 190, y: 50, w: 40, h: 12 }], {
      width: 200,
      height: 200,
    });
    expect(p!.side).toBe('left');
    expect(p!.x + p!.w).toBeLessThanOrEqual(190);
  });

  it('separates two labels of nearby dots', () => {
    const items: LabelInput[] = [
      { id: 'a', x: 50, y: 50, w: 40, h: 14 },
      { id: 'b', x: 52, y: 54, w: 40, h: 14 },
    ];
    const [a, b] = placeLabels(items, { width: 300, height: 300 });
    expect(boxesOverlap(asBox(a!), asBox(b!))).toBe(false);
  });

  it('places the higher priority first', () => {
    const items: LabelInput[] = [
      { id: 'a', x: 50, y: 50, w: 40, h: 14 },
      { id: 'b', x: 50, y: 50, w: 40, h: 14, priority: 1 },
    ];
    const [a, b] = placeLabels(items, { width: 300, height: 300 });
    expect(b!.side).toBe('right');
    expect(a!.side).not.toBe('right');
  });

  it('avoids extra obstacles', () => {
    const [p] = placeLabels(
      [{ id: 'a', x: 50, y: 50, w: 30, h: 12 }],
      { width: 200, height: 200 },
      { obstacles: [box(55, 30, 120, 70)] },
    );
    expect(p!.side).toBe('left');
  });

  it('hides labels that cannot be placed when allowed, keeps them otherwise', () => {
    const crowd: LabelInput[] = Array.from({ length: 12 }, (_, i) => ({
      id: `p${i}`,
      x: 20,
      y: 20,
      w: 30,
      h: 12,
    }));
    const hidden = placeLabels(crowd, { width: 40, height: 40 }, { allowHide: true });
    expect(hidden.some((p) => p.hidden)).toBe(true);
    const shown = placeLabels(crowd, { width: 40, height: 40 });
    expect(shown.every((p) => !p.hidden)).toBe(true);
    expect(shown.some((p) => p.overlap > 0)).toBe(true);
  });

  it('returns placements in input order', () => {
    const items: LabelInput[] = [
      { id: 'x', x: 10, y: 10, w: 10, h: 10 },
      { id: 'y', x: 100, y: 100, w: 10, h: 10, priority: 5 },
    ];
    expect(placeLabels(items, { width: 200, height: 200 }).map((p) => p.id)).toEqual(['x', 'y']);
  });

  it('places the atlas houses without overlap on every axis pair (desktop)', () => {
    const frame = { width: 880, height: 500, left: 28, right: 28, top: 36, bottom: 60 };
    for (const xa of ATLAS.axes) {
      for (const ya of ATLAS.axes) {
        if (xa.id === ya.id) continue;
        const items = matrixPoints(GPS, xa.id, ya.id).map((p) => {
          const { px, py } = toPixel(p, frame);
          const name = GPS.find((g) => g.id === p.id)!.name;
          return { id: p.id, x: px, y: py, w: monoWidth(name, 11.5, 7), h: 22 };
        });
        const placed = placeLabels(items, frame, { gap: 3, dotRadius: 9, padding: 2 });
        for (let i = 0; i < placed.length; i++) {
          for (let j = i + 1; j < placed.length; j++) {
            expect(
              boxesOverlap(asBox(placed[i]!), asBox(placed[j]!)),
              `${xa.id}/${ya.id}: ${placed[i]!.id} vs ${placed[j]!.id}`,
            ).toBe(false);
          }
        }
      }
    }
  });

  it('keeps random clouds mostly free of overlap', () => {
    const rng = mulberry32(7);
    let overlaps = 0;
    for (let run = 0; run < 30; run++) {
      const items: LabelInput[] = Array.from({ length: 11 }, (_, i) => ({
        id: `r${i}`,
        x: 30 + rng() * 540,
        y: 30 + rng() * 340,
        w: 28,
        h: 18,
      }));
      const placed = placeLabels(items, { width: 600, height: 400 });
      overlaps += placed.filter((p) => p.overlap > 0).length;
    }
    expect(overlaps).toBe(0);
  });
});

describe('leaderLine', () => {
  it('is null when the label touches the dot', () => {
    expect(leaderLine({ x: 50, y: 50 }, { x: 60, y: 44, w: 30, h: 12 }, 7)).toBeNull();
  });

  it('runs from the dot edge to the nearest label point', () => {
    const l = leaderLine({ x: 0, y: 0 }, { x: 40, y: -5, w: 20, h: 10 }, 5);
    expect(l).not.toBeNull();
    expect(l!.x1).toBeCloseTo(5);
    expect(l!.y1).toBeCloseTo(0);
    expect(l!.x2).toBe(40);
    expect(l!.y2).toBe(0);
  });
});
