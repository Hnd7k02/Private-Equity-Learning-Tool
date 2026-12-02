import { describe, expect, it } from 'vitest';
import { curvePath, hoursLabel, jCurveY, stationPoints } from '@/lib/home/path';

describe('learning path geometry', () => {
  it('falls first and rises afterwards (a J)', () => {
    const ys = Array.from({ length: 101 }, (_, i) => jCurveY(i / 100));
    const trough = ys.indexOf(Math.max(...ys));
    expect(trough).toBeGreaterThan(15);
    expect(trough).toBeLessThan(45);
    expect(ys[100]!).toBeLessThan(ys[0]!);
    for (const y of ys) {
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(1);
    }
  });
  it('spaces stations evenly', () => {
    const p = stationPoints(10);
    expect(p).toHaveLength(10);
    expect(p[0]!.x).toBeCloseTo(0.05);
    expect(p[9]!.x).toBeCloseTo(0.95);
    expect(stationPoints(1)[0]!.x).toBe(0.5);
    expect(stationPoints(0)).toEqual([]);
  });
  it('builds an SVG path and an hours label', () => {
    expect(curvePath(0, 1, 100, 50, 2)).toMatch(/^M0\.0,/);
    expect(hoursLabel(155)).toBe(2.5);
    expect(hoursLabel(160)).toBe(2.75);
  });
});
