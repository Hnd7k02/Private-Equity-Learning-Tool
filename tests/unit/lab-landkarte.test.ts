import { describe, expect, it } from 'vitest';
import { getModule } from '@/data/modules';
import { landkarte as dict } from '@/i18n/dict/landkarte';
import {
  ASSET_CELLS,
  PP_DIMENSIONS,
  appraisalMarks,
  cellAt,
  changeVolatility,
  flipDelay,
  gridMove,
  illustrativeMarket,
  sharedRange,
  sketchPath,
} from '@/lib/labs/landkarte';
import {
  aspect,
  marketModel,
  squarify,
  tileText,
  treemapHeight,
  worstRatio,
  type TreemapTile,
} from '@/lib/labs/treemap';

/** Fixture in the shape of src/data/market.ts (made-up values, only for the layout tests). */
const FIXTURE = [
  { id: 'pe', label: 'Private Equity', usdBn: 50, asOf: '2025-12', sourceId: 'src-a' },
  { id: 'credit', label: 'Private Credit', usdBn: 20, asOf: '2025-12', sourceId: 'src-b' },
  { id: 're', label: 'Real Estate', usdBn: 15, asOf: '2025-06', sourceId: 'src-a' },
  { id: 'infra', label: 'Infrastruktur', usdBn: 10, asOf: '2025-12', sourceId: 'src-a' },
  { id: 'nr', label: 'Natural Resources', usdBn: 5, asOf: '2025-12', sourceId: 'src-c' },
];

const overlap = (a: TreemapTile, b: TreemapTile, eps = 1e-6) =>
  a.x < b.x + b.w - eps && b.x < a.x + a.w - eps && a.y < b.y + b.h - eps && b.y < a.y + a.h - eps;

describe('squarified treemap', () => {
  const rect = { x: 0, y: 0, w: 600, h: 300 };
  const tiles = squarify(
    FIXTURE.map((s) => ({ id: s.id, value: s.usdBn })),
    rect,
  );

  it('places every item once, largest first', () => {
    expect(tiles.map((t) => t.id)).toEqual(['pe', 'credit', 're', 'infra', 'nr']);
  });

  it('keeps areas proportional to the values and fills the rectangle', () => {
    const total = FIXTURE.reduce((a, s) => a + s.usdBn, 0);
    const area = rect.w * rect.h;
    let sum = 0;
    for (const t of tiles) {
      const v = FIXTURE.find((s) => s.id === t.id)!.usdBn;
      expect(t.w * t.h).toBeCloseTo((v / total) * area, 6);
      sum += t.w * t.h;
    }
    expect(sum).toBeCloseTo(area, 6);
  });

  it('stays inside the rectangle without overlaps', () => {
    for (const t of tiles) {
      expect(t.x).toBeGreaterThanOrEqual(-1e-9);
      expect(t.y).toBeGreaterThanOrEqual(-1e-9);
      expect(t.x + t.w).toBeLessThanOrEqual(rect.w + 1e-6);
      expect(t.y + t.h).toBeLessThanOrEqual(rect.h + 1e-6);
    }
    for (let i = 0; i < tiles.length; i++) {
      for (let j = i + 1; j < tiles.length; j++) {
        expect(overlap(tiles[i]!, tiles[j]!)).toBe(false);
      }
    }
  });

  it('produces tiles close to squares (better than slicing)', () => {
    const worst = Math.max(...tiles.map(aspect));
    // slice-and-dice along the width would give the smallest tile an aspect of 10
    expect(worst).toBeLessThan(4);
  });

  it('works in tall rectangles and with many items', () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ id: `s${i}`, value: 12 - i }));
    const tall = squarify(many, { x: 10, y: 20, w: 200, h: 500 });
    expect(tall).toHaveLength(12);
    for (const t of tall) {
      expect(t.x).toBeGreaterThanOrEqual(10 - 1e-9);
      expect(t.y + t.h).toBeLessThanOrEqual(520 + 1e-6);
    }
    for (let i = 0; i < tall.length; i++) {
      for (let j = i + 1; j < tall.length; j++) expect(overlap(tall[i]!, tall[j]!)).toBe(false);
    }
  });

  it('handles empty, zero, invalid and single inputs', () => {
    expect(squarify([], rect)).toEqual([]);
    expect(squarify([{ id: 'a', value: 0 }], rect)).toEqual([]);
    expect(squarify([{ id: 'a', value: Number.NaN }], rect)).toEqual([]);
    expect(squarify([{ id: 'a', value: 5 }], { x: 0, y: 0, w: 0, h: 10 })).toEqual([]);
    const one = squarify([{ id: 'a', value: 5 }], rect);
    expect(one).toEqual([{ id: 'a', value: 5, x: 0, y: 0, w: 600, h: 300 }]);
    // ties are ordered by id for a stable layout
    const tie = squarify(
      [
        { id: 'b', value: 1 },
        { id: 'a', value: 1 },
      ],
      rect,
    );
    expect(tie.map((t) => t.id)).toEqual(['a', 'b']);
  });

  it('computes worst ratios and aspects', () => {
    expect(worstRatio([], 10)).toBe(Number.POSITIVE_INFINITY);
    expect(worstRatio([4], 0)).toBe(Number.POSITIVE_INFINITY);
    expect(worstRatio([0, 0], 10)).toBe(Number.POSITIVE_INFINITY);
    expect(worstRatio([4], 2)).toBeCloseTo(1, 9);
    expect(aspect({ x: 0, y: 0, w: 0, h: 2 })).toBe(Number.POSITIVE_INFINITY);
    expect(aspect({ x: 0, y: 0, w: 2, h: 8 })).toBe(4);
  });

  it('decides how much text a tile can show and how', () => {
    const r = (w: number, h: number) => ({ x: 0, y: 0, w, h });
    expect(tileText(r(200, 80), 'Private Equity')).toEqual({
      show: 'full',
      vertical: false,
      lines: 1,
    });
    expect(tileText(r(130, 40), 'Private Equity').show).toBe('label');
    // two words wrap to two lines in a narrower tile
    expect(tileText(r(96, 176), 'Venture Capital')).toEqual({
      show: 'full',
      vertical: false,
      lines: 2,
    });
    expect(tileText(r(96, 56), 'Venture Capital')).toEqual({
      show: 'label',
      vertical: false,
      lines: 2,
    });
    // a tall narrow tile turns its text
    expect(tileText(r(66, 176), 'Infrastruktur')).toEqual({
      show: 'full',
      vertical: true,
      lines: 1,
    });
    expect(tileText(r(40, 176), 'Infrastruktur').show).toBe('label');
    expect(tileText(r(40, 176), 'Infrastruktur').vertical).toBe(true);
    expect(tileText(r(30, 20), 'Private Equity').show).toBe('none');
    // the value never wraps: a narrow tile keeps only the (wrapped) label
    expect(tileText(r(96, 176), 'Venture Capital', 'USD 1’850 Mrd.')).toEqual({
      show: 'label',
      vertical: false,
      lines: 2,
    });
    expect(tileText(r(200, 80), 'Private Equity', 'USD 5’800 Mrd.').show).toBe('full');
    expect(tileText(r(66, 176), 'Infrastruktur', 'USD 1’270 Mrd.')).toEqual({
      show: 'full',
      vertical: true,
      lines: 1,
    });
    expect(tileText(r(66, 120), 'Infrastruktur', 'USD 1’270 Mrd.').show).toBe('label');
    expect(tileText(r(80, 40), 'Infrastruktur').show).toBe('none');
  });

  it('is nearly square on phones and wide on larger screens', () => {
    expect(treemapHeight(326)).toBeGreaterThan(326);
    expect(treemapHeight(900)).toBeLessThan(900 * 0.6);
    expect(treemapHeight(2000)).toBe(420);
  });
});

describe('market model', () => {
  it('sorts, sums and lists sources and dates for the caption', () => {
    const m = marketModel(FIXTURE);
    expect(m.total).toBe(100);
    expect(m.segments[0]!.id).toBe('pe');
    expect(m.segments[0]!.share).toBeCloseTo(0.5, 9);
    expect(m.segments.reduce((a, s) => a + s.share, 0)).toBeCloseTo(1, 9);
    expect(m.sources).toEqual(['src-a', 'src-b', 'src-c']);
    expect(m.dates).toEqual(['2025-12', '2025-06']);
  });

  it('is empty without data (the figure shows «Quelle folgt»)', () => {
    const m = marketModel([]);
    expect(m.segments).toEqual([]);
    expect(m.total).toBe(0);
    expect(m.sources).toEqual([]);
    const bad = marketModel([{ ...FIXTURE[0]!, usdBn: -1 }]);
    expect(bad.segments).toEqual([]);
  });
});

describe('asset-class map', () => {
  it('has four cells, one per quadrant, with existing module links', () => {
    expect(ASSET_CELLS).toHaveLength(4);
    expect(cellAt('equity', 'company').id).toBe('pe');
    expect(cellAt('debt', 'company').id).toBe('credit');
    expect(cellAt('equity', 'real').id).toBe('real-equity');
    expect(cellAt('debt', 'real').id).toBe('real-debt');
    for (const c of ASSET_CELLS) {
      expect(c.modules.length).toBeGreaterThan(0);
      for (const m of c.modules)
        expect(getModule(m.slug).sections[Number(m.section) - 1]).toBeTruthy();
      for (const lang of ['de', 'en'] as const) {
        const d = dict[lang] as Record<string, string>;
        expect(d[`lk.cell.${c.id}.title`]).toBeTruthy();
        expect(d[`lk.cell.${c.id}.profile`]).toBeTruthy();
        for (const s of c.subs) expect(d[`lk.sub.${s}`], `${lang} ${s}`).toBeTruthy();
      }
    }
  });

  it('moves with the arrow keys inside the 2 × 2 grid', () => {
    expect(gridMove(0, 'ArrowRight')).toBe(1);
    expect(gridMove(1, 'ArrowRight')).toBe(1);
    expect(gridMove(0, 'ArrowDown')).toBe(2);
    expect(gridMove(3, 'ArrowUp')).toBe(1);
    expect(gridMove(3, 'ArrowLeft')).toBe(2);
    expect(gridMove(2, 'ArrowLeft')).toBe(2);
    expect(gridMove(2, 'Home')).toBe(0);
    expect(gridMove(0, 'End')).toBe(3);
    expect(gridMove(1, 'x')).toBe(1);
    expect(gridMove(2, 'ArrowRight', 2, 3)).toBe(2);
  });
});

describe('public vs. private', () => {
  it('has seven dimensions with both sides in both languages', () => {
    expect(PP_DIMENSIONS).toHaveLength(7);
    for (const lang of ['de', 'en'] as const) {
      const d = dict[lang] as Record<string, string>;
      for (const k of PP_DIMENSIONS) {
        expect(d[`lk.pp.dim.${k}`]).toBeTruthy();
        expect(d[`lk.pp.${k}.public`]).toBeTruthy();
        expect(d[`lk.pp.${k}.private`]).toBeTruthy();
      }
    }
  });

  it('cascades the flip, none with reduced motion', () => {
    expect(flipDelay(0, false)).toBe(0);
    expect(flipDelay(3, false)).toBe(135);
    expect(flipDelay(3, true)).toBe(0);
    expect(flipDelay(-2, false)).toBe(0);
  });

  it('smooths the valuation: quarterly steps, lagging, calmer than the market', () => {
    const market = illustrativeMarket(104);
    expect(market).toHaveLength(104);
    expect(market[0]).toBe(100);
    const marks = appraisalMarks(market, 13, 0.45);
    expect(marks).toHaveLength(104);
    // flat between appraisal dates
    for (let i = 1; i < marks.length; i++) {
      if (i % 13 !== 0) expect(marks[i]).toBe(marks[i - 1]);
    }
    // quarter by quarter the marks move less, and the dip looks shallower
    expect(changeVolatility(marks, 13)).toBeLessThan(changeVolatility(market, 13) * 0.75);
    expect(Math.min(...marks)).toBeGreaterThan(Math.min(...market));
    expect(changeVolatility(market)).toBeGreaterThan(0);
    expect(appraisalMarks([], 13, 0.5)).toEqual([]);
    expect(appraisalMarks([1, 2, 3], 1, 1)).toEqual([1, 2, 3]);
    expect(appraisalMarks([1, 2, 3], 0, 2)).toEqual([1, 2, 3]);
    expect(changeVolatility([1, 2])).toBe(0);
  });

  it('draws the sketch paths in a shared range', () => {
    const r = sharedRange([
      [1, 2],
      [3, 4],
    ]);
    expect(r[0]).toBeLessThan(1);
    expect(r[1]).toBeGreaterThan(4);
    expect(sharedRange([])).toEqual([0, 1]);
    expect(sharedRange([[2, 2]])[1]).toBeGreaterThan(2);
    expect(sketchPath([], 100, 50, [0, 1])).toBe('');
    const line = sketchPath([0, 1, 0], 100, 50, [0, 1]);
    expect(line.match(/[ML]/g)).toHaveLength(3);
    const steps = sketchPath([0, 1, 0], 100, 50, [0, 1], true);
    expect(steps.match(/[ML]/g)).toHaveLength(5);
  });
});
