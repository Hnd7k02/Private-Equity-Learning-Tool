import { describe, expect, it } from 'vitest';
import {
  MINUS,
  NBSP,
  fmtAsOf,
  fmtBn,
  fmtDate,
  fmtK,
  fmtMio,
  fmtMoney,
  fmtMoneyAuto,
  fmtMonthYear,
  fmtMrd,
  fmtMultiple,
  fmtNumber,
  fmtPct,
  fmtPp,
  fmtYear,
  fmtYears,
} from '@/lib/format';

describe('format de-CH', () => {
  it('uses a real no-break space (U+00A0) and the typographic minus (U+2212)', () => {
    expect(NBSP.charCodeAt(0)).toBe(0xa0);
    expect(MINUS.charCodeAt(0)).toBe(0x2212);
    expect(fmtPct(0.08, 0).charCodeAt(1)).toBe(0xa0);
  });

  it('groups thousands with ’ and uses a point as decimal sign', () => {
    expect(fmtNumber(1_000_000)).toBe('1’000’000');
    expect(fmtNumber(1234.567, 'de', { digits: 2 })).toBe('1’234.57');
    expect(fmtNumber(1234.5, 'en', { digits: 1 })).toBe('1,234.5');
    expect(fmtNumber(1234, 'de', { group: false })).toBe('1234');
  });
  it('uses the typographic minus and optional plus', () => {
    expect(fmtNumber(-796_324)).toBe(`${MINUS}796’324`);
    expect(fmtNumber(5, 'de', { sign: true })).toBe('+5');
    expect(fmtNumber(-0.0001, 'de', { digits: 2 })).toBe('0.00');
    expect(fmtNumber(0, 'de', { sign: true })).toBe('0');
  });
  it('handles non-finite numbers', () => {
    expect(fmtNumber(Infinity)).toBe('∞');
    expect(fmtNumber(-Infinity)).toBe(`${MINUS}∞`);
    expect(fmtNumber(NaN)).toBe('–');
  });
  it('formats percent with a no-break space', () => {
    expect(fmtPct(0.08, 0)).toBe(`8${NBSP}%`);
    expect(fmtPct(0.1087)).toBe(`10.9${NBSP}%`);
    expect(fmtPct(-0.0174, 2)).toBe(`${MINUS}1.74${NBSP}%`);
    expect(fmtPct(0.08, 0, false, 'en')).toBe('8%');
    expect(fmtPp(0.012)).toBe(`+1.2${NBSP}Pp.`);
    expect(fmtPp(0.012, 1, false, 'en')).toBe('1.2pp');
  });
  it('formats money', () => {
    expect(fmtMoney(1_000_000)).toBe(`USD${NBSP}1’000’000`);
    expect(fmtMio(2_400_000)).toBe(`USD${NBSP}2.4${NBSP}Mio.`);
    expect(fmtMio(2_400_000, 'USD', 1, false, 'en')).toBe(`USD${NBSP}2.4m`);
    expect(fmtMrd(1_346e9)).toBe(`USD${NBSP}1’346${NBSP}Mrd.`);
    expect(fmtMrd(1_346e9, 'USD', 0, false, 'en')).toBe(`USD${NBSP}1,346bn`);
    expect(fmtBn(796)).toBe(`USD${NBSP}796${NBSP}Mrd.`);
    expect(fmtMoneyAuto(796_324)).toBe(`USD${NBSP}796’324`);
    expect(fmtMoneyAuto(2_400_000)).toBe(`USD${NBSP}2.4${NBSP}Mio.`);
    expect(fmtMoneyAuto(240_000_000)).toBe(`USD${NBSP}240${NBSP}Mio.`);
    expect(fmtMoneyAuto(1.5e9)).toBe(`USD${NBSP}1.5${NBSP}Mrd.`);
    expect(fmtMoneyAuto(150e9)).toBe(`USD${NBSP}150${NBSP}Mrd.`);
    expect(fmtK(796_324)).toBe('796k');
    expect(fmtMoney(-796_324)).toBe(`${MINUS}USD${NBSP}796’324`);
    expect(fmtMoney(40, 'USD', 0, true)).toBe(`+USD${NBSP}40`);
    expect(fmtMio(-58_770_000, 'USD', 1, true)).toBe(`${MINUS}USD${NBSP}58.8${NBSP}Mio.`);
    expect(fmtMrd(-2e9)).toBe(`${MINUS}USD${NBSP}2${NBSP}Mrd.`);
  });
  it('formats multiples and years', () => {
    expect(fmtMultiple(1.674)).toBe('1.67×');
    expect(fmtMultiple(2.3387, 3)).toBe('2.339×');
    expect(fmtYear(4)).toBe('Jahr 4');
    expect(fmtYear(4, true)).toBe('J4');
    expect(fmtYear(4, true, 'en')).toBe('Y4');
    expect(fmtYear(4, false, 'en')).toBe('Year 4');
    expect(fmtYears(1)).toBe(`1${NBSP}Jahr`);
    expect(fmtYears(5)).toBe(`5${NBSP}Jahre`);
    expect(fmtYears(1, 0, 'en')).toBe('1 year');
    expect(fmtYears(3, 0, 'en')).toBe('3 years');
  });
  it('formats dates', () => {
    expect(fmtDate('2026-06-30')).toBe('30.06.2026');
    expect(fmtDate('2026-06-30', 'en')).toBe('30 Jun 2026');
    expect(fmtMonthYear('2024-12')).toBe('Dez. 2024');
    expect(fmtAsOf('2026-06-30')).toBe('Stand 30.06.2026');
    expect(fmtAsOf('2024-12')).toBe('Stand Dez. 2024');
    expect(fmtAsOf('2024-12', 'en')).toBe('as of Dec 2024');
    expect(() => fmtDate('x')).toThrow();
  });
});
