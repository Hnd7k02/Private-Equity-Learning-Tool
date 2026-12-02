/**
 * Shared lab kit (src/components/lab): slider geometry, KPI deltas, phone dock helpers.
 */
import { describe, expect, it } from 'vitest';
import {
  THUMB,
  HIT,
  valueAt,
  autoTicks,
  layoutMarkLabels,
  monoWidth,
  sliderShare,
  thumbCenter,
} from '@/components/lab/sliderGeometry';
import { deltaState, dockItems, signedDelta, type KpiDef } from '@/components/lab/Kpi';
import { dockVisible } from '@/components/lab/useLabDock';
import { easeOut } from '@/components/lab/useNumberTween';
import { fmtMultiple, fmtPct, MINUS } from '@/lib/format';

describe('slider geometry', () => {
  it('maps a value to a share between 0 and 1', () => {
    expect(sliderShare(5, 0, 10)).toBe(0.5);
    expect(sliderShare(-1, 0, 10)).toBe(0);
    expect(sliderShare(11, 0, 10)).toBe(1);
    expect(sliderShare(3, 3, 3)).toBe(0);
    expect(sliderShare(Number.NaN, 0, 1)).toBe(0);
  });

  it('puts the thumb centre where the native thumb is (hit/2 … width − hit/2)', () => {
    expect(HIT).toBe(44);
    expect(THUMB).toBeLessThan(HIT);
    expect(thumbCenter(0, 300)).toBe(HIT / 2);
    expect(thumbCenter(1, 300)).toBe(300 - HIT / 2);
    expect(thumbCenter(0.5, 300)).toBe(150);
    expect(thumbCenter(1, 10)).toBe(HIT / 2);
  });

  it('finds the value under a tap on the rail (inverse of thumbCenter, on the step grid)', () => {
    expect(valueAt(HIT / 2, 300, 0, 10, 1)).toBe(0);
    expect(valueAt(300 - HIT / 2, 300, 0, 10, 1)).toBe(10);
    expect(valueAt(150, 300, 0, 10, 1)).toBe(5);
    expect(valueAt(-50, 300, 0, 10, 1)).toBe(0);
    expect(valueAt(999, 300, 0, 10, 1)).toBe(10);
    expect(valueAt(thumbCenter(0.37, 300), 300, 5, 15, 0.5)).toBe(8.5);
    expect(valueAt(thumbCenter(0.333, 300), 300, 0, 1, 0.01)).toBe(0.33);
    expect(valueAt(150, 300, 0, 10, 0)).toBe(5);
    for (const p of [0, 0.1, 0.25, 0.5, 0.9, 1]) {
      expect(valueAt(thumbCenter(p, 420), 420, 2, 12, 0.1)).toBeCloseTo(2 + p * 10, 1);
    }
  });

  it('chooses nice ruler ticks on the step grid', () => {
    expect(autoTicks(3, 10, 1)).toEqual([3, 4, 5, 6, 7, 8, 9, 10]);
    expect(autoTicks(0, 7, 0.5)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(autoTicks(0, 0.03, 0.001)).toEqual([0, 0.005, 0.01, 0.015, 0.02, 0.025, 0.03]);
    const many = autoTicks(0, 8, 0.1);
    expect(many.length).toBeLessThanOrEqual(11);
    expect(many[0]).toBe(0);
    expect(many.at(-1)).toBe(8);
    expect(autoTicks(1, 1, 0.1)).toEqual([]);
    expect(autoTicks(0, 1, 0)).toEqual([]);
  });

  it('lays out mark labels without overlap and inside the rail', () => {
    const items = [
      { x: 100, w: 60, prio: 3 },
      { x: 110, w: 60, prio: 1 },
      { x: 295, w: 50, prio: 2 },
    ];
    const lefts = layoutMarkLabels(items, 300, 8);
    const boxes = lefts
      .map((l, i) => (l === null ? null : { l, r: l + items[i]!.w }))
      .filter((b): b is { l: number; r: number } => b !== null);
    expect(boxes.length).toBe(3);
    for (const b of boxes) {
      expect(b.l).toBeGreaterThanOrEqual(0);
      expect(b.r).toBeLessThanOrEqual(300);
    }
    boxes.sort((a, b) => a.l - b.l);
    for (let i = 1; i < boxes.length; i++)
      expect(boxes[i]!.l).toBeGreaterThanOrEqual(boxes[i - 1]!.r + 8);
  });

  it('drops the label of lowest priority when the rail is too narrow', () => {
    const lefts = layoutMarkLabels(
      [
        { x: 50, w: 80, prio: 3 },
        { x: 60, w: 80, prio: 1 },
      ],
      120,
    );
    expect(lefts[0]).not.toBeNull();
    expect(lefts[1]).toBeNull();
    expect(layoutMarkLabels([{ x: 10, w: 400, prio: 1 }], 100)).toEqual([null]);
  });

  it('estimates mono label widths', () => {
    expect(monoWidth('Basis 5.0×')).toBeGreaterThan(50);
    expect(monoWidth('')).toBe(2);
  });
});

describe('KPI delta to the base case', () => {
  const k = (value: number, base?: number, better?: KpiDef['better']) => ({
    value,
    base,
    better,
    format: (v: number) => fmtMultiple(v),
  });

  it('is empty at the base and when a value is not finite', () => {
    expect(deltaState(k(2.34, 2.34))).toEqual({ dir: 0, judge: 'same' });
    // equal at display precision counts as the base
    expect(deltaState(k(2.341, 2.338)).judge).toBe('same');
    expect(deltaState(k(Number.NaN, 2)).judge).toBe('na');
    expect(deltaState(k(2, undefined)).judge).toBe('na');
  });

  it('judges the direction when `better` says which one is good', () => {
    expect(deltaState(k(3.08, 2.34, 'up'))).toEqual({ dir: 1, judge: 'better' });
    expect(deltaState(k(2, 2.34, 'up'))).toEqual({ dir: -1, judge: 'worse' });
    expect(deltaState(k(78, 60, 'down'))).toEqual({ dir: 1, judge: 'worse' });
    expect(deltaState(k(3, 2, 'none')).judge).toBe('neutral');
    expect(deltaState(k(3, 2)).judge).toBe('neutral');
  });

  it('formats the difference with a plus or a typographic minus', () => {
    const f = signedDelta((v) => fmtMultiple(v));
    expect(f(0.74)).toBe('+0.74×');
    expect(f(-0.5)).toBe(`${MINUS}0.50×`);
    expect(f(0)).toBe('0.00×');
    expect(signedDelta((v) => fmtPct(v))(0.068)).toBe('+6.8 %');
  });

  it('puts the pinned KPIs, else the first three, into the phone dock', () => {
    const items = ['a', 'b', 'c', 'd'].map((id) => ({
      id,
      label: id,
      value: 1,
      format: String,
    }));
    expect(dockItems(items).map((x) => x.id)).toEqual(['a', 'b', 'c']);
    const pinned = items.map((x) => ({ ...x, pin: x.id === 'b' || x.id === 'd' }));
    expect(dockItems(pinned).map((x) => x.id)).toEqual(['b', 'd']);
  });
});

describe('phone dock', () => {
  it('shows only while the stage fills a good part of the viewport', () => {
    expect(dockVisible(300, 1800, 844)).toBe(true);
    expect(dockVisible(700, 1800, 844)).toBe(false); // stage still below
    expect(dockVisible(-1500, 200, 844)).toBe(false); // stage scrolled away
    expect(dockVisible(-400, 600, 844)).toBe(true);
  });
});

describe('number tween', () => {
  it('eases out from 0 to 1 without passing the target', () => {
    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
    let prev = 0;
    for (let k = 0.05; k <= 1; k += 0.05) {
      const v = easeOut(k);
      expect(v).toBeGreaterThanOrEqual(prev);
      expect(v).toBeLessThanOrEqual(1);
      prev = v;
    }
    // fast start: more than half the way after a quarter of the time
    expect(easeOut(0.25)).toBeGreaterThan(0.5);
  });
});
