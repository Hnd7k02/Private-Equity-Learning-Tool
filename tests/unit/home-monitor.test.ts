import { describe, expect, it } from 'vitest';
import { monitorYears, sparkPoints, sparkZero } from '@/lib/home/monitor';
import { exampleFund } from '@/lib/pm';

describe('hero fund monitor data', () => {
  const years = monitorYears();
  const { rows, summary } = exampleFund();

  it('follows the example fund year by year', () => {
    expect(years).toHaveLength(12);
    expect(years[3]!.cumNet).toBeCloseTo(summary.trough.value, 6);
    expect(years[11]!.cumCall).toBeCloseTo(rows[11]!.pic, 6);
    expect(years[11]!.cumDist - years[11]!.cumCall).toBeCloseTo(rows[11]!.cumNet, 6);
    for (const y of years) {
      for (const v of Object.values(y.flow)) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });

  it('assigns the phases from trough and break-even', () => {
    expect(years.map((y) => y.phase)).toEqual([
      'calls',
      'calls',
      'calls',
      'trough',
      'trough',
      'exits',
      'exits',
      'exits',
      'balance',
      'balance',
      'balance',
      'balance',
    ]);
  });

  it('builds the sparkline up to a year', () => {
    expect(sparkPoints(years, 0, 120, 40).split(' ')).toHaveLength(2);
    expect(sparkPoints(years, 12, 120, 40).split(' ')).toHaveLength(13);
    expect(sparkPoints(years, 99, 120, 40).split(' ')).toHaveLength(13);
    const z = sparkZero(years, 40);
    expect(z).toBeGreaterThan(0);
    expect(z).toBeLessThan(40);
  });
});
