import { describe, expect, it } from 'vitest';
import { exampleFund, simulateFund, EXAMPLE_FUND } from '@/lib/pm';
import {
  ZR_PLAY_MS,
  ZR_START_YEAR,
  activeYear,
  advance,
  nextPlayState,
  phaseOf,
  playStart,
  zrKpis,
  zrLayout,
  zrPhases,
  zrSeries,
} from '@/lib/labs/zeitraffer';

const r = exampleFund();

describe('phases from the core', () => {
  it('give J1–3 · J4–5 · J6–8 · J9–12 for the example fund (§8.1)', () => {
    expect(zrPhases(r)).toEqual([
      { id: 'calls', from: 1, to: 3, jump: 3 },
      { id: 'trough', from: 4, to: 5, jump: 4 },
      { id: 'exits', from: 6, to: 8, jump: 8 },
      { id: 'balance', from: 9, to: 12, jump: 12 },
    ]);
  });
  it('cover every year exactly once, also for another fund', () => {
    const other = simulateFund({ ...EXAMPLE_FUND, growth: 0.0 });
    for (const res of [r, other]) {
      const ph = zrPhases(res);
      const years = ph.flatMap((p) =>
        Array.from({ length: p.to - p.from + 1 }, (_, i) => p.from + i),
      );
      expect(years).toEqual(Array.from({ length: res.rows.length }, (_, i) => i + 1));
      for (const p of ph) {
        expect(p.jump).toBeGreaterThanOrEqual(p.from);
        expect(p.jump).toBeLessThanOrEqual(p.to);
      }
    }
  });
  it('finds the phase of a year', () => {
    const ph = zrPhases(r);
    expect(phaseOf(1, ph).id).toBe('calls');
    expect(phaseOf(4, ph).id).toBe('trough');
    expect(phaseOf(ZR_START_YEAR, ph).id).toBe('exits');
    expect(phaseOf(12, ph).id).toBe('balance');
    expect(phaseOf(99, ph).id).toBe('balance');
  });
});

describe('position and playback', () => {
  it('maps a position to the year column of the scrubber', () => {
    expect(activeYear(0, 12)).toBe(1);
    expect(activeYear(0.2, 12)).toBe(1);
    expect(activeYear(3, 12)).toBe(3);
    expect(activeYear(3.0000000001, 12)).toBe(3);
    expect(activeYear(3.4, 12)).toBe(4);
    expect(activeYear(13, 12)).toBe(12);
  });
  it('plays 12 years in 10 seconds and stops at the end', () => {
    expect(ZR_PLAY_MS).toBe(10_000);
    expect(advance(0, ZR_PLAY_MS / 12, 12)).toBeCloseTo(1, 12);
    expect(advance(0, ZR_PLAY_MS, 12)).toBe(12);
    expect(advance(11.9, 1000, 12)).toBe(12);
    expect(advance(5, -20, 12)).toBe(5);
  });
  it('runs the play button state machine', () => {
    expect(nextPlayState('idle', 'toggle')).toBe('playing');
    expect(nextPlayState('playing', 'toggle')).toBe('paused');
    expect(nextPlayState('paused', 'toggle')).toBe('playing');
    expect(nextPlayState('playing', 'end')).toBe('idle');
    expect(nextPlayState('paused', 'seek')).toBe('idle');
    expect(playStart('paused', 4.2)).toBe(4.2);
    expect(playStart('idle', 7)).toBe(0);
  });
});

describe('KPIs and series', () => {
  it('shows the reference values of a year', () => {
    const k4 = zrKpis(r.rows, 4);
    expect(k4.year).toBe(4);
    expect(k4.cumNet).toBeCloseTo(-796_324, -1);
    expect(k4.tvpi).toBeCloseTo(1.142, 3);
    const k12 = zrKpis(r.rows, 12);
    expect(k12.dpi).toBeCloseTo(1.674, 3);
    expect(k12.irr).toBeCloseTo(0.1087, 4);
    expect(Number.isNaN(zrKpis(r.rows, 1).irr)).toBe(true);
    expect(zrKpis(r.rows, 99).year).toBe(12);
  });
  it('builds the chart series with t = 0 at index 0', () => {
    const s = zrSeries(r);
    expect(s.life).toBe(12);
    expect(s.cum).toHaveLength(13);
    expect(s.cum[0]).toBe(0);
    expect(s.cum[4]).toBeCloseTo(-796_324, -1);
    expect(s.nav[12]).toBeCloseTo(0, 6);
    expect(s.calls[0]).toBeCloseTo(250_000, 6);
    expect(s.dists).toHaveLength(12);
  });
  it('sizes the chart for phones, desktops and the compact variant', () => {
    const phone = zrLayout(326);
    expect(phone.height).toBe(320);
    expect(phone.margins.left).toBe(38);
    const desk = zrLayout(1100);
    expect(desk.height).toBe(396);
    expect(zrLayout(1600).height).toBe(400);
    expect(zrLayout(1100, true).height).toBe(360);
    expect(zrLayout(600, true).height).toBe(300);
  });
});
