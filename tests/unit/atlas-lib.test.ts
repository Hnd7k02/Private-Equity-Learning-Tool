import { describe, expect, it } from 'vitest';
import { ATLAS, GPS, getGp, type Gp } from '@/data/gp';
import {
  asOfText,
  aumBars,
  aumQualifier,
  aumText,
  aumTicks,
  metricText,
  normalizeAmounts,
  tileText,
} from '@/lib/atlas/aum';
import {
  NO_FILTER,
  activeFilterCount,
  applyGallery,
  filterOptions,
  isListed,
  matches,
  sortGps,
  toggleFilter,
} from '@/lib/atlas/filter';
import {
  dodge,
  keyboardOrder,
  matrixPoints,
  pickAxis,
  quadrant,
  quadrantCounts,
  toPercent,
  toPixel,
  visualOrder,
} from '@/lib/atlas/matrix';
import {
  DEFAULT_HEAT_SORT,
  SECTOR_SHORT,
  defaultSector,
  dnaSummary,
  levelCounts,
  nextHeatSort,
  sortByHeat,
  strongestSectors,
} from '@/lib/atlas/heat';
import {
  STATUS_TONE,
  crossLinks,
  dealText,
  dealTimeline,
  dealTypes,
  dealYear,
} from '@/lib/atlas/deals';
import {
  DEFAULT_COMPARE,
  allEqual,
  categorical,
  compareQuery,
  heatRows,
  listingDiffers,
  parseCompare,
  positionRows,
  setSlot,
} from '@/lib/atlas/compare';
import { FX_NOTE, POSITIONS_NOTE, cleanFxNote, cleanPositionsNote } from '@/lib/atlas/notes';
import { levelScale, levelSr, spokenLevels } from '@/lib/atlas/levels';

const NBSP = ' ';
const ids = GPS.map((g) => g.id);

describe('aum', () => {
  it('reads qualifiers from the display text', () => {
    expect(aumQualifier('~USD 228 Mrd.')).toBe('approx');
    expect(aumQualifier('über USD 1 000 Mrd.')).toBe('over');
    expect(aumQualifier('> USD 1 Mrd.')).toBe('over');
    expect(aumQualifier('rund USD 95 Mrd.')).toBe('about');
    expect(aumQualifier('USD 796 Mrd.')).toBeNull();
  });

  it('formats AuM in de-CH with the qualifier', () => {
    expect(aumText({ display: 'USD 1 346 Mrd.', usdBn: 1346 })).toBe(`USD${NBSP}1’346${NBSP}Mrd.`);
    expect(aumText({ display: '~USD 228 Mrd.', usdBn: 228 })).toBe(`rund USD${NBSP}228${NBSP}Mrd.`);
    expect(aumText({ display: '~USD 228 Mrd.', usdBn: 228 }, 'en')).toBe(`around USD${NBSP}228bn`);
    expect(aumText({ display: 'über USD 1 000 Mrd.', usdBn: 1000 })).toBe(
      `über USD${NBSP}1’000${NBSP}Mrd.`,
    );
    expect(aumText({ display: 'rund USD 95 Mrd.', usdBn: 95 }, 'en')).toBe(`around USD${NBSP}95bn`);
    expect(aumText({ display: 'über 400 Tech-Investments', usdBn: null })).toBe(
      'über 400 Tech-Investments',
    );
  });

  it('formats the date of the «Stand»', () => {
    expect(asOfText('2026-09-30')).toBe('30.09.2026');
    expect(asOfText('2024-12')).toBe('Dez. 2024');
    expect(asOfText('30.06.2026')).toBe('30.06.2026');
    expect(asOfText(' Dez. 2024 ')).toBe('Dez. 2024');
  });

  it('builds the size bars, largest first, houses without number apart', () => {
    const { bars, missing, max } = aumBars(GPS);
    expect(bars.length + missing.length).toBe(GPS.length);
    expect(bars[0]!.share).toBe(1);
    expect(max).toBe(bars[0]!.usdBn);
    for (let i = 1; i < bars.length; i++)
      expect(bars[i - 1]!.usdBn).toBeGreaterThanOrEqual(bars[i]!.usdBn);
    for (const id of missing) expect(getGp(id).aum.usdBn).toBeNull();
    expect(missing).toContain('francisco');
    expect(aumBars([])).toEqual({ bars: [], missing: [], max: 0 });
  });

  it('picks round tick steps', () => {
    expect(aumTicks(1346)).toEqual([0, 500, 1000]);
    expect(aumTicks(100, 4)).toEqual([0, 25, 50, 75, 100]);
    expect(aumTicks(0)).toEqual([0]);
  });

  it('strips dates from metric names and picks the tile text', () => {
    expect(metricText({ metric: 'Total AuM (per Dez. 2024)' })).toBe('Total AuM');
    expect(metricText({ metric: 'Total AuM' })).toBe('Total AuM');
    expect(tileText({ listing: { exchange: 'NYSE', ticker: 'BX' }, abbr: 'BX' })).toBe('BX');
    expect(tileText({ listing: null, abbr: 'ADV' })).toBe('ADV');
  });
});

describe('gallery filters', () => {
  it('offers the values present in the data in size order', () => {
    const o = filterOptions(GPS);
    expect(o.region.sort()).toEqual(['Europa', 'USA']);
    expect(o.segment).toEqual(['Mega-Cap', 'Large', 'Upper-Mid', 'Mid-Market']);
    expect(o.spec).toEqual(['Generalist', 'Spezialist', 'Thematisch']);
    expect(o.listed).toEqual(['listed', 'private']);
    const odd = { ...GPS[0]!, segment: 'Small', spec: 'Other' } as Gp;
    expect(filterOptions([odd]).segment).toEqual(['Small']);
    expect(filterOptions([odd]).listed).toEqual(['listed']);
  });

  it('filters by each group', () => {
    expect(applyGallery(GPS, NO_FILTER, 'name')).toHaveLength(GPS.length);
    const eu = applyGallery(GPS, { ...NO_FILTER, region: 'Europa' }, 'name');
    expect(eu.every((g) => g.region === 'Europa')).toBe(true);
    const priv = applyGallery(GPS, { ...NO_FILTER, listed: 'private' }, 'name');
    expect(priv.every((g) => !isListed(g))).toBe(true);
    const listed = applyGallery(GPS, { ...NO_FILTER, listed: 'listed' }, 'name');
    expect(listed.length + priv.length).toBe(GPS.length);
    expect(matches(getGp('francisco'), { ...NO_FILTER, spec: 'Spezialist' })).toBe(true);
    expect(matches(getGp('kkr'), { ...NO_FILTER, segment: 'Mid-Market' })).toBe(false);
  });

  it('toggles and counts filters', () => {
    const f = toggleFilter(NO_FILTER, 'region', 'USA');
    expect(f.region).toBe('USA');
    expect(activeFilterCount(f)).toBe(1);
    expect(toggleFilter(f, 'region', 'USA').region).toBeNull();
    expect(toggleFilter(f, 'region', 'Europa').region).toBe('Europa');
  });

  it('sorts by AuM (no number last), founding and name', () => {
    const byAum = sortGps(GPS, 'aum');
    expect(byAum[0]!.id).toBe('blackstone');
    const firstNull = byAum.findIndex((g) => g.aum.usdBn === null);
    expect(byAum.slice(firstNull).every((g) => g.aum.usdBn === null)).toBe(true);
    const byFounded = sortGps(GPS, 'founded');
    for (let i = 1; i < byFounded.length; i++) {
      expect(byFounded[i - 1]!.founded).toBeLessThanOrEqual(byFounded[i]!.founded);
    }
    const byName = sortGps(GPS, 'name').map((g) => g.name);
    expect(byName).toEqual([...byName].sort((a, b) => a.localeCompare(b, 'de')));
    expect(sortGps(GPS, 'name')).not.toBe(GPS);
  });
});

describe('matrix', () => {
  const frame = { width: 400, height: 300, left: 20, right: 20, top: 10, bottom: 30 };

  it('maps positions to pixels and percent', () => {
    expect(toPixel({ id: 'a', x: 0, y: 0 }, frame)).toEqual({ px: 20, py: 270 });
    expect(toPixel({ id: 'a', x: 100, y: 100 }, frame)).toEqual({ px: 380, py: 10 });
    const p = toPercent({ id: 'a', x: 50, y: 50 }, frame);
    expect(p.left).toBeCloseTo(50);
    expect(p.top).toBeCloseTo((140 / 300) * 100);
  });

  it('orders points left to right, then top to bottom', () => {
    const pts = [
      { id: 'c', x: 50, y: 10 },
      { id: 'a', x: 10, y: 10 },
      { id: 'b', x: 50, y: 90 },
      { id: 'd', x: 50, y: 90 },
    ];
    expect(keyboardOrder(pts).map((p) => p.id)).toEqual(['a', 'b', 'd', 'c']);
  });

  it('reads the positions of the houses', () => {
    const pts = matrixPoints(GPS, 'size', 'spec');
    expect(pts.find((p) => p.id === 'blackstone')).toEqual({ id: 'blackstone', x: 92, y: 18 });
  });

  it('swaps axes instead of plotting one against itself', () => {
    expect(pickAxis({ x: 'size', y: 'spec' }, 'x', 'fin')).toEqual({ x: 'fin', y: 'spec' });
    expect(pickAxis({ x: 'size', y: 'spec' }, 'x', 'spec')).toEqual({ x: 'spec', y: 'size' });
    expect(pickAxis({ x: 'size', y: 'spec' }, 'y', 'own')).toEqual({ x: 'size', y: 'own' });
    expect(pickAxis({ x: 'size', y: 'spec' }, 'y', 'size')).toEqual({ x: 'spec', y: 'size' });
  });

  it('counts quadrants', () => {
    expect(quadrant({ id: 'a', x: 50, y: 49 })).toBe('hl');
    const q = quadrantCounts(matrixPoints(GPS, 'size', 'own'));
    expect(q.hh.length + q.hl.length + q.lh.length + q.ll.length).toBe(GPS.length);
  });
});

describe('heat', () => {
  it('sorts by a sector, strongest first, ties by name', () => {
    const rows = sortByHeat(GPS, { by: 'sector', index: 0, dir: 'desc' });
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i - 1]!.heat[0]!.level).toBeGreaterThanOrEqual(rows[i]!.heat[0]!.level);
    }
    const asc = sortByHeat(GPS, { by: 'sector', index: 0, dir: 'asc' });
    expect(asc[0]!.heat[0]!.level).toBe(0);
    expect(sortByHeat(GPS, DEFAULT_HEAT_SORT)[0]!.name).toBe('Advent International');
  });

  it('cycles the header sort', () => {
    const a = nextHeatSort(DEFAULT_HEAT_SORT, 2);
    expect(a).toEqual({ by: 'sector', index: 2, dir: 'desc' });
    expect(nextHeatSort(a, 2)).toEqual({ by: 'sector', index: 2, dir: 'asc' });
    expect(nextHeatSort(nextHeatSort(a, 2), 2)).toEqual(a);
    expect(nextHeatSort(a, 3)).toEqual({ by: 'sector', index: 3, dir: 'desc' });
  });

  it('finds the strongest sectors and a default with evidence', () => {
    const bx = getGp('blackstone');
    expect(strongestSectors(bx)).toEqual([3, 5]);
    expect(defaultSector(bx)).toBe(3);
    const none = {
      heat: [
        { level: 1, evidence: '' },
        { level: 1, evidence: '' },
      ],
    } as Pick<Gp, 'heat'>;
    expect(defaultSector(none)).toBe(0);
  });

  it('summarises DNA and counts levels', () => {
    const s = dnaSummary(getGp('francisco'), ATLAS.sectors, ATLAS.meta.heatLevels);
    expect(s).toContain('; Healthcare: Strong');
    expect(s.startsWith('Software: Core Edge')).toBe(true);
    const counts = levelCounts(GPS, 0);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(GPS.length);
    expect(SECTOR_SHORT).toHaveLength(ATLAS.sectors.length);
  });
});

describe('deals and cross links', () => {
  it('reads the year of a deal and strips it from the text', () => {
    expect(dealYear({ y: '2007, Buyout' })).toBe(2007);
    expect(dealYear({ y: 'Buyout Betreuung; Börsengang 2024' })).toBe(2024);
    expect(dealYear({ y: 'Buyout Payments, Konsortium' })).toBeNull();
    expect(dealText({ y: '2007, Buyout — Hilton' })).toBe('Buyout — Hilton');
    expect(dealText({ y: 'Buyout Bildung' })).toBe('Buyout Bildung');
  });

  it('orders the timeline by year, undated last', () => {
    const t = dealTimeline([
      { n: 'b', y: '2020, x', s: 'CLOSED' },
      { n: 'u', y: 'ohne Jahr', s: 'CLOSED' },
      { n: 'a', y: '2010, x', s: 'EXITED' },
      { n: 'v', y: 'auch ohne', s: 'IPO' },
      { n: 'c', y: '2020, y', s: 'IPO' },
    ]);
    expect(t.map((d) => d.n)).toEqual(['a', 'b', 'c', 'u', 'v']);
  });

  it('maps every status to a tone', () => {
    expect(Object.keys(STATUS_TONE).sort()).toEqual([
      'ACQUIRED',
      'ANNOUNCED',
      'CLOSED',
      'EXITED',
      'IPO',
    ]);
  });

  it('links deal types to the module sections', () => {
    const bx = crossLinks(getGp('blackstone'));
    const carve = bx.find((l) => l.type === 'carveout');
    expect(carve).toEqual({ type: 'carveout', slug: '04-buyout-lbo', section: '4' });
    expect(bx.find((l) => l.type === 'infra')?.slug).toBe('07-spektrum');
    const pg = crossLinks(getGp('partners')).map((l) => l.type);
    expect(pg).toContain('evergreen');
    expect(pg).toContain('continuation');
    expect(crossLinks(getGp('permira')).map((l) => l.type)).toEqual(['takeprivate']);
    expect(dealTypes({ y: '2019, Carve-out aus Johnson Controls' })).toEqual(['carveout']);
  });
});

describe('compare', () => {
  it('reads the selection from the URL with defaults', () => {
    expect(parseCompare('', ids)).toEqual([...DEFAULT_COMPARE]);
    expect(parseCompare('?a=eqt&b=cvc', ids)).toEqual(['eqt', 'cvc']);
    expect(parseCompare('a=eqt&b=cvc&c=bain', ids)).toEqual(['eqt', 'cvc', 'bain']);
    expect(parseCompare('?a=eqt', ids)).toEqual(['eqt', 'blackstone']);
    expect(parseCompare('?a=blackstone', ids)).toEqual(['blackstone', 'kkr']);
    expect(parseCompare('?a=nope&b=eqt&c=eqt', ids)).toEqual(['eqt', 'blackstone']);
  });

  it('writes the query', () => {
    expect(compareQuery(['eqt', 'cvc'])).toBe('?a=eqt&b=cvc');
    expect(compareQuery(['a', 'b', 'c', 'd'])).toBe('?a=a&b=b&c=c');
  });

  it('changes slots, swaps duplicates and removes the third', () => {
    expect(setSlot(['a', 'b', 'c'], 0, 'x')).toEqual(['x', 'b', 'c']);
    expect(setSlot(['a', 'b', 'c'], 0, 'b')).toEqual(['b', 'a', 'c']);
    expect(setSlot(['a', 'b', 'c'], 2, null)).toEqual(['a', 'b']);
    expect(setSlot(['a', 'b', 'c'], 1, '')).toEqual(['a', 'b', 'c']);
    expect(setSlot(['a', 'b'], 2, 'c')).toEqual(['a', 'b', 'c']);
    expect(setSlot(['a', 'b'], 2, 'a')).toEqual(['b', 'a']);
  });

  it('flags differences', () => {
    const bx = getGp('blackstone');
    const kkr = getGp('kkr');
    const adv = getGp('advent');
    expect(allEqual(['a', 'a'])).toBe(true);
    expect(allEqual(['a', 'b'])).toBe(false);
    expect(categorical(bx, 'listing')).toBe('NYSE: BX');
    expect(categorical(adv, 'listing')).toBe('');
    expect(categorical(bx, 'founded')).toBe('1985');
    expect(categorical(bx, 'region')).toBe(bx.regionLabel);
    expect(categorical(bx, 'segment')).toBe('Mega-Cap');
    expect(listingDiffers([bx, kkr])).toBe(false);
    expect(listingDiffers([bx, adv])).toBe(true);
    const heat = heatRows([bx, kkr], 6);
    expect(heat).toHaveLength(6);
    expect(heat[3]).toEqual({ values: [3, 0], spread: 3, differs: true });
    expect(heat[0]!.differs).toBe(false);
    const pos = positionRows([bx, kkr], ['size', 'fin'], 30);
    expect(pos[0]).toEqual({ values: [92, 78], spread: 14, differs: false });
    expect(pos[1]!.differs).toBe(true);
  });
});

describe('dodge', () => {
  const bounds = { x0: 0, y0: 0, x1: 300, y1: 300 };

  it('leaves dots that are far enough apart alone', () => {
    const dots = [
      { id: 'a', px: 10, py: 10 },
      { id: 'b', px: 100, py: 100 },
    ];
    expect(dodge(dots, 28, bounds)).toEqual(dots);
  });

  it('separates close and identical dots symmetrically', () => {
    const out = dodge(
      [
        { id: 'a', px: 100, py: 100 },
        { id: 'b', px: 100, py: 100 },
        { id: 'c', px: 110, py: 105 },
      ],
      28,
      bounds,
    );
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const d = Math.max(Math.abs(out[i]!.px - out[j]!.px), Math.abs(out[i]!.py - out[j]!.py));
        expect(d).toBeGreaterThanOrEqual(27.9);
      }
    }
  });

  it('orders drawn dots left to right, then top to bottom', () => {
    const dots = [
      { id: 'c', px: 40, py: 10 },
      { id: 'a', px: 10, py: 50 },
      { id: 'b', px: 40, py: 5 },
      { id: 'd', px: 40, py: 5 },
    ];
    expect(visualOrder(dots).map((d) => d.id)).toEqual(['a', 'b', 'd', 'c']);
    expect(dots.map((d) => d.id)).toEqual(['c', 'a', 'b', 'd']);
  });

  it('keeps dots inside the bounds', () => {
    const out = dodge(
      [
        { id: 'a', px: 0, py: 0 },
        { id: 'b', px: 1, py: 0 },
      ],
      28,
      bounds,
    );
    for (const d of out) {
      expect(d.px).toBeGreaterThanOrEqual(0);
      expect(d.py).toBeGreaterThanOrEqual(0);
    }
    expect(Math.hypot(out[0]!.px - out[1]!.px, out[0]!.py - out[1]!.py)).toBeGreaterThanOrEqual(
      27.9,
    );
  });

  it('separates the houses on every axis pair of a phone-sized plot', () => {
    const frame = { width: 324, height: 389, left: 20, right: 20, top: 36, bottom: 60 };
    const b = { x0: 14, y0: 14, x1: frame.width - 14, y1: frame.height - frame.bottom };
    for (const xa of ATLAS.axes) {
      for (const ya of ATLAS.axes) {
        if (xa.id === ya.id) continue;
        const dots = matrixPoints(GPS, xa.id, ya.id).map((p) => ({
          id: p.id,
          ...toPixel(p, frame),
        }));
        const out = dodge(dots, 28, b);
        for (let i = 0; i < out.length; i++) {
          for (let j = i + 1; j < out.length; j++) {
            const d = Math.max(
              Math.abs(out[i]!.px - out[j]!.px),
              Math.abs(out[i]!.py - out[j]!.py),
            );
            expect(d, `${xa.id}/${ya.id} ${out[i]!.id}-${out[j]!.id}`).toBeGreaterThanOrEqual(
              27.99,
            );
          }
        }
        // nothing moves further than needed
        for (const [k, d] of out.entries()) {
          const o = dots[k]!;
          expect(Math.hypot(d.px - o.px, d.py - o.py)).toBeLessThan(40);
        }
      }
    }
  });
});

describe('display texts', () => {
  it('normalises amounts in AuM notes', () => {
    expect(normalizeAmounts('Total AuM USD 1’368.3 Mrd.; PE-Segment USD 465 Mrd.')).toBe(
      `Total AuM USD${NBSP}1’368${NBSP}Mrd.; PE-Segment USD${NBSP}465${NBSP}Mrd.`,
    );
    expect(normalizeAmounts('FAUM EUR 195 Mrd. / ~USD 222 Mrd.')).toBe(
      `FAUM EUR${NBSP}195${NBSP}Mrd. / rund USD${NBSP}222${NBSP}Mrd.`,
    );
    expect(normalizeAmounts('Total AuM USD 1 346 Mrd.')).toBe(
      `Total AuM USD${NBSP}1’346${NBSP}Mrd.`,
    );
    expect(normalizeAmounts('rund USD 4.75 Mrd.')).toBe(`rund USD${NBSP}4.8${NBSP}Mrd.`);
    expect(normalizeAmounts('EUR 740 Mio. Kaufpreis')).toBe(`EUR${NBSP}740${NBSP}Mio. Kaufpreis`);
    expect(normalizeAmounts('~USD 35 Mrd.', 'en')).toBe(`around USD${NBSP}35bn`);
    expect(normalizeAmounts('über 400 Tech-Investments')).toBe('über 400 Tech-Investments');
  });

  it('cleans the meta notes for display', () => {
    expect(cleanPositionsNote('Positionen (pos, 0–100) und Stufen')).toBe(
      'Positionen (Skala 0–100) und Stufen',
    );
    expect(POSITIONS_NOTE).not.toContain('pos,');
    expect(POSITIONS_NOTE).toContain('Skala 0–100');
    expect(cleanFxNote('zum ECB-Referenzkurs')).toBe('zum EZB-Referenzkurs');
    expect(FX_NOTE).not.toContain('ECB');
  });

  it('explains the heat levels in German', () => {
    expect(spokenLevels()).toEqual([
      'Stufe 0 von 3, vereinzelt',
      'Stufe 1 von 3, aktiv',
      'Stufe 2 von 3, stark',
      'Stufe 3 von 3, Kernkompetenz',
    ]);
    expect(spokenLevels('en')[3]).toBe('level 3 of 3, core edge');
    expect(levelSr(3)).toBe('(Stufe 3 von 3: Kernkompetenz)');
    expect(levelSr(7)).toBe('(Stufe 3 von 3: Kernkompetenz)');
    expect(levelScale()).toBe(
      'Stufen 0 bis 3, eigene Einschätzung: Selective = vereinzelt, Active = aktiv, Strong = stark, Core Edge = Kernkompetenz.',
    );
    const aria = dnaSummary(getGp('blackstone'), ATLAS.sectors, spokenLevels());
    expect(
      aria.startsWith('Software: Stufe 1 von 3, aktiv; Healthcare: Stufe 2 von 3, stark'),
    ).toBe(true);
  });
});
