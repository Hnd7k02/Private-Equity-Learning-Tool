import { describe, expect, it } from 'vitest';
import { GPS } from '@/data/gp';
import { getModule } from '@/data/modules';
import { riskreturn as dict } from '@/i18n/dict/riskreturn';
import {
  FAMILIES,
  LEVELS,
  STRATEGIES,
  boxesOverlap,
  compactLabels,
  emptyRect,
  getStrategy,
  levelIndex,
  levelInterval,
  mapHeight,
  mapLayout,
  mapMode,
  segmentHitsBox,
  selectionAfterFilter,
  smoothPath,
  textWidth,
  unitRects,
  visibleStrategies,
  zoneOf,
  type MapMode,
} from '@/lib/labs/riskreturn';

const unitBox = ([x0, x1, y0, y1]: [number, number, number, number]) => ({
  x: x0,
  y: y0,
  w: x1 - x0,
  h: y1 - y0,
});

describe('strategies', () => {
  it('covers the fourteen strategies of §8.9 in all five families', () => {
    expect(STRATEGIES).toHaveLength(14);
    expect(new Set(STRATEGIES.map((s) => s.id)).size).toBe(14);
    for (const f of FAMILIES) expect(visibleStrategies(f).length).toBeGreaterThan(0);
    expect(visibleStrategies('all')).toHaveLength(14);
    expect(visibleStrategies('infra').map((s) => s.id)).toEqual([
      'infra-core',
      'infra-coreplus',
      'infra-valueadd',
      'infra-opp',
    ]);
    expect(getStrategy('venture').family).toBe('pe');
    expect(() => getStrategy('nope' as never)).toThrow();
  });

  it('orders the qualitative levels sensibly', () => {
    const v = getStrategy('venture');
    const s = getStrategy('credit-senior');
    expect(levelIndex(v.ret)).toBeGreaterThan(levelIndex(s.ret));
    expect(levelIndex(v.illiq)).toBeGreaterThan(levelIndex(s.illiq));
    // within a band the return target never falls from core to opportunistic
    for (const fam of ['infra', 're'] as const) {
      const r = visibleStrategies(fam).map((x) => levelIndex(x.ret));
      expect([...r].sort((a, b) => a - b)).toEqual(r);
    }
    expect(levelIndex(getStrategy('credit-mezz').ret)).toBeGreaterThan(
      levelIndex(getStrategy('credit-senior').ret),
    );
    expect(LEVELS.map(levelIndex)).toEqual([1, 2, 3, 4, 5]);
  });

  it('links only to atlas houses that exist and whose data names the strategy', () => {
    const ids = new Set(GPS.map((g) => g.id));
    const text = (id: string) => {
      const g = GPS.find((x) => x.id === id)!;
      return JSON.stringify([g.fields, g.name]).toLowerCase();
    };
    const keyword: Record<string, RegExp> = {
      pe: /buyout|private equity|growth|venture|software/,
      credit: /credit/,
      infra: /infrastruktur/,
      re: /real estate|immobilien/,
      sec: /secondaries/,
    };
    for (const s of STRATEGIES) {
      expect(s.gps.length).toBeGreaterThanOrEqual(1);
      expect(s.gps.length).toBeLessThanOrEqual(3);
      for (const id of s.gps) {
        expect(ids.has(id), `${s.id} → ${id}`).toBe(true);
        expect(text(id), `${s.id} → ${id}`).toMatch(keyword[s.family]!);
      }
      for (const m of s.modules) expect(getModule(m.slug).slug).toBe(m.slug);
    }
    // venture: the atlas names a growth & venture business only at Bain
    expect(text('bain')).toMatch(/venture/);
  });

  it('keeps the selection or picks the first of the family after a filter change', () => {
    expect(selectionAfterFilter('buyout', 'all')).toBe('buyout');
    expect(selectionAfterFilter('buyout', 'pe')).toBe('buyout');
    expect(selectionAfterFilter('buyout', 'sec')).toBe('secondaries');
    expect(selectionAfterFilter('venture', 're')).toBe('re-core');
  });

  it('has a profile, names and levels in both languages for every strategy', () => {
    for (const lang of ['de', 'en'] as const) {
      const d = dict[lang] as Record<string, string>;
      for (const s of STRATEGIES) {
        for (const k of ['what', 'risks', 'liquidity', 'investors']) {
          expect(d[`rr.${s.id}.${k}`], `${lang} ${s.id}.${k}`).toBeTruthy();
        }
        expect(d[`rr.name.${s.id}`]).toBeTruthy();
        expect(d[`rr.full.${s.id}`]).toBeTruthy();
      }
      for (const l of LEVELS) expect(d[`rr.level.${l}`]).toBeTruthy();
    }
  });
});

describe('zones', () => {
  it('maps a coordinate to its third', () => {
    expect(zoneOf(0.1)).toBe(0);
    expect(zoneOf(0.5)).toBe(1);
    expect(zoneOf(0.9)).toBe(2);
  });

  it('gives each level an interval around its thirds', () => {
    expect(levelInterval('low')[0]).toBe(0);
    expect(levelInterval('high')[1]).toBe(1);
    for (const l of LEVELS) {
      const [a, b] = levelInterval(l, 0);
      expect(a).toBeLessThan(b);
    }
  });
});

describe('layouts', () => {
  for (const mode of ['wide', 'narrow'] as MapMode[]) {
    const rects = unitRects(mode);

    it(`${mode}: fields stay in the plot and never overlap`, () => {
      const ids = Object.keys(rects);
      expect(ids.sort()).toEqual(STRATEGIES.map((s) => s.id).sort());
      for (const id of ids) {
        const [x0, x1, y0, y1] = rects[id as keyof typeof rects];
        expect(x0).toBeGreaterThanOrEqual(0);
        expect(x1).toBeLessThanOrEqual(1);
        expect(y0).toBeGreaterThanOrEqual(0);
        expect(y1).toBeLessThanOrEqual(1);
        expect(x1).toBeGreaterThan(x0);
        expect(y1).toBeGreaterThan(y0);
      }
      for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
          const a = unitBox(rects[ids[i] as keyof typeof rects]);
          const b = unitBox(rects[ids[j] as keyof typeof rects]);
          expect(boxesOverlap(a, b, 0.01), `${ids[i]} / ${ids[j]}`).toBe(false);
        }
      }
    });

    it(`${mode}: every field sits in the zone of its stated levels`, () => {
      for (const s of STRATEGIES) {
        const [x0, x1, y0, y1] = rects[s.id];
        const cx = (x0 + x1) / 2;
        const cy = (y0 + y1) / 2;
        const [ax, bx] = levelInterval(s.illiq);
        const [ay, by] = levelInterval(s.ret);
        expect(cx, `${s.id} x`).toBeGreaterThanOrEqual(ax);
        expect(cx, `${s.id} x`).toBeLessThanOrEqual(bx);
        expect(cy, `${s.id} y`).toBeGreaterThanOrEqual(ay);
        expect(cy, `${s.id} y`).toBeLessThanOrEqual(by);
      }
    });

    it(`${mode}: the empty corner (high return, short lock-up) stays free`, () => {
      const e = unitBox(emptyRect(mode));
      for (const s of STRATEGIES) {
        expect(boxesOverlap(e, unitBox(rects[s.id])), s.id).toBe(false);
      }
    });

    it(`${mode}: bands run from core to opportunistic without crossing other fields`, () => {
      const width = mode === 'wide' ? 968 : 326;
      const l = mapLayout(width);
      for (const fam of ['infra', 're'] as const) {
        const pts = l.bands[fam].points;
        expect(pts).toHaveLength(4);
        expect(l.bands[fam].d.startsWith('M')).toBe(true);
        for (let i = 0; i < pts.length - 1; i++) {
          for (const f of l.fields) {
            if (f.family === fam) continue;
            expect(segmentHitsBox(pts[i]!, pts[i + 1]!, f), `${fam} ${i} through ${f.id}`).toBe(
              false,
            );
          }
        }
      }
    });
  }

  it('picks the portrait layout below 640 px', () => {
    expect(compactLabels(708)).toBe(true);
    expect(compactLabels(968)).toBe(false);
    expect(mapMode(326)).toBe('narrow');
    expect(mapMode(639)).toBe('narrow');
    expect(mapMode(640)).toBe('wide');
    expect(mapHeight(326)).toBeGreaterThan(326);
    expect(mapHeight(968)).toBeLessThan(968);
  });

  for (const width of [326, 380, 600, 640, 708, 968]) {
    it(`fields are touch targets and the names fit at ${width} px`, () => {
      const l = mapLayout(width);
      expect(l.w).toBe(width);
      expect(l.fields).toHaveLength(14);
      const narrow = l.mode === 'narrow';
      const compact = compactLabels(width);
      for (const f of l.fields) {
        expect(f.h, `${f.id} height`).toBeGreaterThanOrEqual(44);
        expect(f.x).toBeGreaterThanOrEqual(0);
        expect(f.x + f.w).toBeLessThanOrEqual(width + 1e-6);
        const short =
          compact && (f.id === 'infra-opp' || f.id === 're-opp')
            ? dict.de[`rr.short.${f.id}`]
            : dict.de[`rr.name.${f.id}`];
        const pad = narrow ? 14 : 20;
        const font = narrow ? 12 : 12.5;
        expect(textWidth(short, font) + pad, `${f.id} name at ${width}`).toBeLessThanOrEqual(f.w);
        const fam = compact ? dict.de[`rr.famShort.${f.family}`] : dict.de[`rr.fam.${f.family}`];
        expect(textWidth(fam, 9.5, 0.68) + pad, `${f.id} family at ${width}`).toBeLessThanOrEqual(
          f.w,
        );
      }
      // zone helpers lie inside the plot
      const [a, b] = l.xThirds;
      expect(a).toBeGreaterThan(l.plot.x);
      expect(b).toBeLessThan(l.plot.x + l.plot.w);
      expect(l.yZones[0]).toBeGreaterThan(l.yZones[2]);
      expect(l.empty.w).toBeGreaterThan(0);
    });
  }
});

describe('geometry helpers', () => {
  it('detects segments through boxes', () => {
    const b = { x: 10, y: 10, w: 10, h: 10 };
    expect(segmentHitsBox([0, 15], [30, 15], b)).toBe(true);
    expect(segmentHitsBox([0, 0], [30, 5], b)).toBe(false);
    expect(segmentHitsBox([15, 0], [15, 30], b)).toBe(true);
    expect(segmentHitsBox([0, 0], [5, 5], b)).toBe(false);
    expect(segmentHitsBox([12, 12], [13, 13], b)).toBe(true);
    expect(segmentHitsBox([25, 0], [25, 30], b)).toBe(false);
    expect(segmentHitsBox([40, 40], [25, 25], b)).toBe(false);
    expect(segmentHitsBox([15, 40], [15, 25], b)).toBe(false);
  });

  it('builds smooth paths', () => {
    expect(smoothPath([])).toBe('');
    expect(smoothPath([[0, 0]])).toBe('M0,0');
    expect(
      smoothPath([
        [0, 0],
        [10, 10],
        [20, 0],
      ]),
    ).toMatch(/^M0,0 C.* C.*20,0$/);
  });

  it('checks box overlaps with a gap', () => {
    const a = { x: 0, y: 0, w: 10, h: 10 };
    expect(boxesOverlap(a, { x: 11, y: 0, w: 5, h: 5 })).toBe(false);
    expect(boxesOverlap(a, { x: 11, y: 0, w: 5, h: 5 }, 2)).toBe(true);
  });
});
