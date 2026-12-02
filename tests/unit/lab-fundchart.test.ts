import { describe, expect, it } from 'vitest';
import { polylineAt, scaleLinear } from '@/lib/chart';
import { MINUS, NBSP } from '@/lib/format';
import {
  axisMio,
  boxesOverlap,
  columnBar,
  cumulativeSeries,
  fmtPctAuto,
  fmtSignedMoney,
  lineHitsBox,
  minPoint,
  monoWidth,
  monotoneSample,
  padBelow,
  partialLine,
  placeLabel,
  plotArea,
  tailLine,
  valueAxis,
  yAt,
  yearAtX,
  yearEndAtX,
  yearScale,
  yearTicks,
  yearlySeries,
  zeroCrossing,
} from '@/lib/labs/fundchart';
import { exampleFund } from '@/lib/pm';

const area = plotArea(1000, 400, { top: 30, right: 10, bottom: 30, left: 50 });

describe('plot area and scales', () => {
  it('builds the plot area from margins', () => {
    expect(area).toEqual({ x0: 50, x1: 990, y0: 30, y1: 370 });
    expect(plotArea(10, 10, { top: 20, right: 20, bottom: 20, left: 20 })).toEqual({
      x0: 20,
      x1: 21,
      y0: 20,
      y1: 21,
    });
  });
  it('maps year 0 and life to the plot edges', () => {
    const sx = yearScale(12, area);
    expect(sx(0)).toBe(50);
    expect(sx(12)).toBeCloseTo(990, 9);
    expect(yearScale(0, area)(0)).toBe(50);
  });
  it('finds the year column and the nearest year end under a pixel', () => {
    const sx = yearScale(10, area); // 94 px per year
    expect(yearAtX(sx(3.5), sx, 10)).toBe(4);
    expect(yearAtX(sx(4), sx, 10)).toBe(4);
    expect(yearAtX(sx(0.01), sx, 10)).toBe(1);
    expect(yearAtX(0, sx, 10)).toBe(1);
    expect(yearAtX(2000, sx, 10)).toBe(10);
    expect(yearEndAtX(sx(3.4), sx, 10)).toBe(3);
    expect(yearEndAtX(sx(3.6), sx, 10)).toBe(4);
    expect(yearEndAtX(-50, sx, 10)).toBe(0);
  });
});

describe('valueAxis', () => {
  it('contains 0 and snaps to a nice step', () => {
    const a = valueAxis([-796_324, 960_141, 250_000]);
    expect(a.step).toBe(500_000);
    expect(a.lo).toBe(-1_000_000);
    expect(a.hi).toBe(1_000_000);
    expect(a.ticks).toEqual([-1_000_000, -500_000, 0, 500_000, 1_000_000]);
  });
  it('works for positive-only values and ignores non-finite ones', () => {
    const a = valueAxis([0.2, 0.9, Number.NaN]);
    expect(a.lo).toBe(0);
    expect(a.hi).toBeGreaterThanOrEqual(0.9);
    expect(a.ticks[0]).toBe(0);
  });
  it('never degenerates', () => {
    const a = valueAxis([0, 0]);
    expect(a.lo).toBeLessThan(0);
    expect(a.hi).toBeGreaterThan(0);
  });
});

describe('padBelow', () => {
  it('lowers the domain just enough for a label under the trough', () => {
    const lo = padBelow(-1_000_000, 1_000_000, -796_324, 34, 258);
    expect(lo).toBeLessThan(-1_000_000);
    const sy = scaleLinear([lo, 1_000_000], [258, 0]);
    expect(258 - sy(-796_324)).toBeCloseTo(34, 6);
  });
  it('keeps the domain when there is room or the request is impossible', () => {
    expect(padBelow(-1_000_000, 1_000_000, -500_000, 20, 300)).toBe(-1_000_000);
    expect(padBelow(-1, 1, -0.5, 200, 300)).toBe(-1);
    expect(padBelow(-1, 1, -0.5, 10, 0)).toBe(-1);
  });
});

describe('yearTicks', () => {
  it('labels every year when there is room', () => {
    expect(yearTicks(12, 940)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
  it('labels every second year on phones and keeps the last year', () => {
    expect(yearTicks(12, 290, 26)).toEqual([0, 2, 4, 6, 8, 10, 12]);
    expect(yearTicks(13, 300, 26)).toEqual([0, 2, 4, 6, 8, 10, 13]);
  });
  it('thins out further on very narrow plots', () => {
    expect(yearTicks(12, 100, 30)).toEqual([0, 5, 12]);
    expect(yearTicks(12, 170, 30)).toEqual([0, 3, 6, 9, 12]);
    expect(yearTicks(0, 100)).toEqual([0, 1]);
  });
});

describe('columnBar', () => {
  const sx = yearScale(12, area);
  const sy = scaleLinear([-1e6, 1e6], [370, 30]);
  it('centres bars in the column and grows down for negative values', () => {
    const down = columnBar(1, -250_000, sx, sy);
    const up = columnBar(1, 100_000, sx, sy);
    const band = sx(1) - sx(0);
    expect(down.x + down.w / 2).toBeCloseTo(sx(0.5), 9);
    expect(down.y).toBeCloseTo(sy(0), 9);
    expect(down.h).toBeCloseTo(sy(-250_000) - sy(0), 9);
    expect(up.y + up.h).toBeCloseTo(sy(0), 9);
    expect(down.w).toBeLessThanOrEqual(34);
    expect(columnBar(1, 1, sx, sy, 0.1).w).toBeCloseTo(band * 0.1, 9);
  });
});

describe('monotoneSample', () => {
  const cum = cumulativeSeries(exampleFund().rows.map((r) => r.cumNet));
  const pts = monotoneSample(cum, 16);
  it('passes exactly through the year-end points', () => {
    expect(pts).toHaveLength(12 * 16 + 1);
    for (let t = 0; t <= 12; t++) {
      expect(yAt(pts, t)).toBeCloseTo(cum[t]!, 6);
    }
  });
  it('keeps the trough at its year and value (no overshoot)', () => {
    const low = minPoint(pts)!;
    expect(low[0]).toBe(4);
    expect(low[1]).toBeCloseTo(-796_323.538, 2);
  });
  it('crosses zero in the break-even year', () => {
    const x = zeroCrossing(pts)!;
    expect(x).toBeGreaterThan(7);
    expect(x).toBeLessThan(8);
    expect(yAt(pts, x)).toBeCloseTo(0, 0);
  });
  it('stays monotone between data points', () => {
    const ys = [0, 10, 10, 30, 5, 5, 6];
    const s = monotoneSample(ys, 8);
    for (let k = 0; k < ys.length - 1; k++) {
      const lo = Math.min(ys[k]!, ys[k + 1]!);
      const hi = Math.max(ys[k]!, ys[k + 1]!);
      for (const [x, y] of s)
        if (x >= k && x <= k + 1) {
          expect(y).toBeGreaterThanOrEqual(lo - 1e-9);
          expect(y).toBeLessThanOrEqual(hi + 1e-9);
        }
    }
  });
  it('handles steep slopes (Fritsch–Carlson limiter) and tiny inputs', () => {
    const s = monotoneSample([0, 0.1, 10, 10.1], 10);
    for (let i = 1; i < s.length; i++) expect(s[i]![1]).toBeGreaterThanOrEqual(s[i - 1]![1] - 1e-9);
    expect(monotoneSample([], 4)).toEqual([]);
    expect(monotoneSample([5], 4)).toEqual([[0, 5]]);
    expect(monotoneSample([1, 2], 0)).toEqual([
      [0, 1],
      [1, 2],
    ]);
  });
});

describe('partialLine and tailLine', () => {
  const pts: Array<[number, number]> = [
    [0, 0],
    [1, -2],
    [2, -1],
    [3, 4],
  ];
  it('cuts the line at x and ends exactly there', () => {
    expect(partialLine(pts, 1.5)).toEqual([
      [0, 0],
      [1, -2],
      [1.5, -1.5],
    ]);
    expect(partialLine(pts, 2)).toEqual(pts.slice(0, 3));
    expect(partialLine(pts, 9)).toEqual(pts);
    expect(partialLine([], 1)).toEqual([]);
  });
  it('returns the rest of the line from x on', () => {
    expect(tailLine(pts, 1.5)).toEqual([
      [1.5, -1.5],
      [2, -1],
      [3, 4],
    ]);
    expect(tailLine(pts, 0)).toEqual(pts);
    expect(tailLine(pts, -1)).toEqual(pts);
    expect(tailLine(pts, 3)).toEqual([[3, 4]]);
    expect(tailLine(pts, 4)).toEqual([]);
    expect(tailLine([], 1)).toEqual([]);
  });
  it('both pieces meet on the drawn line', () => {
    const x = 2.25;
    const a = partialLine(pts, x);
    const b = tailLine(pts, x);
    expect(a[a.length - 1]).toEqual(b[0]);
    expect(b[0]![1]).toBeCloseTo(
      polylineAt(
        pts.map((p) => p[0]),
        pts.map((p) => p[1]),
        x,
      ),
      12,
    );
  });
  it('zeroCrossing and minPoint handle lines without a crossing', () => {
    expect(
      zeroCrossing([
        [0, -1],
        [1, -0.5],
      ]),
    ).toBeNull();
    expect(minPoint([])).toBeNull();
  });
});

describe('labels', () => {
  it('detects overlapping boxes', () => {
    expect(boxesOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 })).toBe(true);
    expect(boxesOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 30, y: 0, w: 10, h: 10 })).toBe(false);
  });
  it('estimates mono text width', () => {
    expect(monoWidth('J12', 10)).toBeCloseTo(18, 9);
  });
  it('places a label right-below by default', () => {
    const p = placeLabel({ ax: 300, ay: 200, w: 120, h: 13, area });
    expect(p.anchor).toBe('start');
    expect(p.box.x).toBe(310);
    expect(p.box.y).toBeGreaterThan(200);
  });
  it('flips to the left at the right edge and above at the bottom', () => {
    const p = placeLabel({ ax: 950, ay: 365, w: 120, h: 13, area });
    expect(p.anchor).toBe('end');
    expect(p.box.x + p.box.w).toBeLessThanOrEqual(940);
    expect(p.box.y + p.box.h).toBeLessThan(365);
  });
  it('avoids other labels', () => {
    const first = placeLabel({ ax: 300, ay: 200, w: 120, h: 13, area });
    const second = placeLabel({ ax: 305, ay: 200, w: 120, h: 13, area, avoid: [first.box] });
    expect(boxesOverlap(first.box, second.box)).toBe(false);
  });
  it('prefers above when asked and falls back when everything collides', () => {
    const up = placeLabel({ ax: 300, ay: 200, w: 50, h: 13, area, prefer: 'above' });
    expect(up.box.y + up.box.h).toBeLessThan(200);
    const block = { x: 0, y: 0, w: 2000, h: 2000 };
    const fb = placeLabel({ ax: 300, ay: 200, w: 50, h: 13, area, avoid: [block] });
    expect(fb.box.x).toBe(310);
  });
  it('keeps clear of a drawn line when it can', () => {
    // a line running just below the anchor to the left: left-below is blocked, left-above is free
    const line: Array<[number, number]> = [];
    for (let x = 800; x <= 960; x += 4) line.push([x, 210]);
    const p = placeLabel({ ax: 960, ay: 200, w: 90, h: 13, area, avoidLine: line });
    expect(p.anchor).toBe('end');
    expect(p.box.y + p.box.h).toBeLessThan(200);
    expect(lineHitsBox(line, p.box)).toBe(false);
  });
  it('accepts the line when every free spot is covered by it', () => {
    const wall: Array<[number, number]> = [];
    for (let y = 0; y <= 400; y += 2) for (const x of [250, 350]) wall.push([x, y]);
    const p = placeLabel({ ax: 300, ay: 200, w: 60, h: 13, area, avoidLine: wall });
    expect(p.box.x).toBe(310);
  });
  it('detects a line through a box by points and segment midpoints', () => {
    const box = { x: 10, y: 10, w: 10, h: 10 };
    expect(lineHitsBox([[15, 15]], box)).toBe(true);
    expect(
      lineHitsBox(
        [
          [0, 15],
          [30, 15],
        ],
        box,
      ),
    ).toBe(true);
    expect(lineHitsBox([[50, 50]], box)).toBe(false);
    expect(lineHitsBox([], box)).toBe(false);
  });
  it('clamps a label that fits nowhere into the area', () => {
    const tiny = plotArea(100, 60, { top: 10, right: 10, bottom: 10, left: 10 });
    const p = placeLabel({ ax: 50, ay: 30, w: 200, h: 13, area: tiny });
    expect(p.box.x).toBe(10);
    expect(p.box.y).toBeGreaterThanOrEqual(10);
    expect(p.anchor).toBe('start');
  });
});

describe('formats', () => {
  it('axis labels in USD millions with a sign', () => {
    expect(axisMio(500_000, 500_000)).toBe('+0.5');
    expect(axisMio(-1_000_000, 500_000)).toBe(`${MINUS}1.0`);
    expect(axisMio(0, 500_000)).toBe('0');
    expect(axisMio(250_000, 250_000)).toBe('+0.25');
    expect(axisMio(2_000_000, 1_000_000)).toBe('+2');
  });
  it('money with the sign in front of the currency', () => {
    expect(fmtSignedMoney(-796_323.54)).toBe(`${MINUS}USD${NBSP}796’324`);
    expect(fmtSignedMoney(59_197, true)).toBe(`+USD${NBSP}59’197`);
    expect(fmtSignedMoney(59_197)).toBe(`USD${NBSP}59’197`);
    expect(fmtSignedMoney(0.2, true)).toBe(`USD${NBSP}0`);
  });
  it('percent with the decimals it needs', () => {
    expect(fmtPctAuto(0.25)).toBe(`25${NBSP}%`);
    expect(fmtPctAuto(1 / 3)).toBe(`33.3${NBSP}%`);
  });
});

describe('series helpers', () => {
  it('pads cumulative and yearly series', () => {
    expect(cumulativeSeries([-1, 2])).toEqual([0, -1, 2]);
    expect(cumulativeSeries([-1, 2], 4)).toEqual([0, -1, 2, 2, 2]);
    expect(yearlySeries([5, 6], 4)).toEqual([5, 6, 0, 0]);
    expect(yearlySeries([5, 6, 7], 2)).toEqual([5, 6]);
  });
});
