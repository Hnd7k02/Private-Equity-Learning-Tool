import { describe, expect, it } from 'vitest';
import {
  ZR_INTRO_MS,
  ZR_START_YEAR,
  barShown,
  introDuration,
  introPos,
  leaderCandidate,
  leaderLabel,
  tooltipLeft,
} from '@/lib/labs/zeitraffer';

const area = { x0: 40, x1: 600, y0: 30, y1: 300 };

describe('intro of the Fund-Zeitraffer', () => {
  it('runs 2.1 s to the start year and scales for other targets', () => {
    expect(introDuration(ZR_START_YEAR)).toBe(ZR_INTRO_MS);
    expect(introDuration(1)).toBe(1200);
    expect(introDuration(12)).toBe(3000);
  });
  it('eases from 0 to the target and stays there', () => {
    expect(introPos(0, 7, 2100)).toBe(0);
    expect(introPos(1050, 7, 2100)).toBeCloseTo(3.5, 6);
    expect(introPos(2100, 7, 2100)).toBe(7);
    expect(introPos(5000, 7, 2100)).toBe(7);
    expect(introPos(300, 7, 2100)).toBeLessThan(7 * (300 / 2100));
    expect(introPos(10, 7, 0)).toBe(7);
  });
  it('lets a bar grow once its column has started', () => {
    expect(barShown(1, 0)).toBe(false);
    expect(barShown(1, 0.2)).toBe(true);
    expect(barShown(5, 4.1)).toBe(false);
    expect(barShown(5, 4.2)).toBe(true);
  });
});

describe('labels with leader lines', () => {
  it('draws an elbow: 45° from the dot edge, then horizontal to the label', () => {
    const c = leaderCandidate(100, 100, 4.5, 80, 34, 'right', 'below', 40, 22);
    expect(c.box).toEqual({ x: 140, y: 105, w: 80, h: 34 });
    expect(c.path.startsWith('M104.6,104.6L122.0,122.0L140.0,122.0')).toBe(true);
    expect(c.len).toBeCloseTo((22 - 6.5 / Math.SQRT2) * Math.SQRT2 + 18, 6);
    const l = leaderCandidate(100, 100, 4.5, 80, 34, 'left', 'above', 40, 22);
    expect(l.box.x + l.box.w).toBe(60);
    expect(l.box.y + l.box.h / 2).toBe(78);
    const c2 = leaderCandidate(100, 100, 4.5, 60, 21, 'center', 'below', 40, 22);
    expect(c2.box.x).toBe(70);
    expect(c2.path).toBe('M100.0,106.5L100.0,118.0');
  });
  it('takes the first spot clear of curve, scrubber and other labels', () => {
    const size = { w: 90, h: 34 };
    const free = leaderLabel({ ax: 200, ay: 150, r: 4.5, sizes: [size], area, dir: 'below' });
    expect(free.side).toBe('right');
    expect(free.clear).toBe(true);
    // the scrubber right of the dot pushes the label to the left
    const left = leaderLabel({
      ax: 200,
      ay: 150,
      r: 4.5,
      sizes: [size],
      area,
      dir: 'below',
      avoidX: [260],
    });
    expect(left.side).toBe('left');
    expect(left.box.x + left.box.w).toBeLessThan(200);
    // another label in the way
    const avoid = leaderLabel({
      ax: 200,
      ay: 150,
      r: 4.5,
      sizes: [size],
      area,
      dir: 'below',
      sides: ['right', 'left'],
      avoid: [free.box, left.box],
    });
    expect(avoid.dir).toBe('above');
  });
  it('falls back to a shorter label, then to a clamped spot', () => {
    const big = { w: 270, h: 40 };
    const small = { w: 60, h: 21 };
    const narrow = { x0: 0, x1: 260, y0: 0, y1: 200 };
    const r = leaderLabel({
      ax: 130,
      ay: 100,
      r: 4.5,
      sizes: [big, small],
      area: narrow,
      dir: 'below',
      vertical: ['below'],
    });
    expect(r.size).toBe(1);
    const curve: [number, number][] = Array.from({ length: 50 }, (_, i) => [i * 6, 120]);
    const soft = leaderLabel({
      ax: 130,
      ay: 100,
      r: 4.5,
      sizes: [small],
      area: narrow,
      dir: 'below',
      vertical: ['below'],
      avoidLine: curve,
    });
    expect(soft.clear).toBe(false);
    const none = leaderLabel({
      ax: 5,
      ay: 5,
      r: 4.5,
      sizes: [{ w: 300, h: 300 }],
      area: narrow,
      dir: 'below',
    });
    expect(none.clear).toBe(false);
    expect(none.box.x).toBe(0);
  });
});

describe('year tooltip', () => {
  it('sits right of the guide and flips left beyond 62 %', () => {
    expect(tooltipLeft(100, 1000)).toBe(116);
    expect(tooltipLeft(700, 1000)).toBe(700 - 16 - 232);
    expect(tooltipLeft(300, 320, 272)).toBe(12);
    expect(tooltipLeft(900, 1000, 272)).toBe(612);
  });
});
