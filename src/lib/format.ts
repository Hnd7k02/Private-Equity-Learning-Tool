/**
 * Number and date formatting for Dry Powder (de-CH, D-02 in docs/MASTER_PROMPT.md §2).
 *
 * German (de-CH): apostrophe ’ (U+2019) as thousands separator, point as decimal sign,
 * percent with a no-break space ("8 %"), money as "USD 1’000’000", "USD 2.4 Mio.",
 * "USD 1’346 Mrd.", multiples as "1.67×". English (en-GB, prepared): comma, "8%", "USD 2.4m".
 * Both languages use the typographic minus sign (U+2212).
 *
 * Implemented by hand instead of Intl so the output does not depend on the ICU version.
 * Adapted from Forward First (src/lib/format.ts).
 */
import type { Lang } from '@/i18n/types';

export const MINUS = '−';
/** No-break space (U+00A0), written as an escape so editors cannot normalise it. */
export const NBSP = '\u00a0';
export const TIMES = '×';
const GROUP: Record<Lang, string> = { de: '’', en: ',' };

export interface NumberOptions {
  /** Decimal places (default 0). */
  digits?: number;
  /** Show "+" for positive values. */
  sign?: boolean;
  /** Use thousands separators (default true). */
  group?: boolean;
}

/** Formats a plain number, e.g. fmtNumber(12669.4) → "12’669". */
export function fmtNumber(x: number, lang: Lang = 'de', opts: NumberOptions = {}): string {
  const { digits = 0, sign = false, group = true } = opts;
  if (!Number.isFinite(x)) return x > 0 ? '∞' : x < 0 ? `${MINUS}∞` : '–';
  const fixed = Math.abs(x).toFixed(digits);
  const isZero = Number(fixed) === 0;
  const [int = '0', frac] = fixed.split('.');
  const intGrouped = group ? int.replace(/\B(?=(\d{3})+(?!\d))/g, GROUP[lang]) : int;
  const body = frac !== undefined ? `${intGrouped}.${frac}` : intGrouped;
  if (x < 0 && !isZero) return MINUS + body;
  if (sign && !isZero) return `+${body}`;
  return body;
}

/** Percent from a fraction: fmtPct(0.08) → "8.0 %"; fmtPct(0.08, 0) → "8 %". */
export function fmtPct(fraction: number, digits = 1, sign = false, lang: Lang = 'de'): string {
  const n = fmtNumber(fraction * 100, lang, { digits, sign });
  return lang === 'de' ? `${n}${NBSP}%` : `${n}%`;
}

/** Percentage points: fmtPp(0.0123) → "1.2 Pp." */
export function fmtPp(fraction: number, digits = 1, sign = true, lang: Lang = 'de'): string {
  const n = fmtNumber(fraction * 100, lang, { digits, sign });
  return lang === 'de' ? `${n}${NBSP}Pp.` : `${n}pp`;
}

/**
 * Currency before the number; a minus (or an explicit plus) goes before the currency, as in
 * «−USD 796’324» (docs/MASTER_PROMPT.md §6).
 */
function withCcy(x: number, body: string, ccy: string, sign: boolean): string {
  const negative = body.startsWith(MINUS);
  const plus = body.startsWith('+');
  const abs = negative || plus ? body.slice(1) : body;
  const prefix = negative ? MINUS : plus && sign ? '+' : '';
  return `${prefix}${ccy}${NBSP}${abs}`;
}

/** Money: fmtMoney(1_000_000) → "USD 1’000’000"; fmtMoney(−796_324) → "−USD 796’324". */
export function fmtMoney(
  x: number,
  ccy = 'USD',
  digits = 0,
  sign = false,
  lang: Lang = 'de',
): string {
  return withCcy(x, fmtNumber(x, lang, { digits, sign }), ccy, sign);
}

/** Millions: fmtMio(2_400_000) → "USD 2.4 Mio." */
export function fmtMio(
  x: number,
  ccy = 'USD',
  digits = 1,
  sign = false,
  lang: Lang = 'de',
): string {
  const n = fmtNumber(x / 1e6, lang, { digits, sign });
  return withCcy(x, lang === 'de' ? `${n}${NBSP}Mio.` : `${n}m`, ccy, sign);
}

/** Billions: fmtMrd(1_346e9) → "USD 1’346 Mrd." */
export function fmtMrd(
  x: number,
  ccy = 'USD',
  digits = 0,
  sign = false,
  lang: Lang = 'de',
): string {
  const n = fmtNumber(x / 1e9, lang, { digits, sign });
  return withCcy(x, lang === 'de' ? `${n}${NBSP}Mrd.` : `${n}bn`, ccy, sign);
}

/** Billions given in billions: fmtBn(1346) → "USD 1’346 Mrd." (AuM data is stored in USD bn). */
export function fmtBn(bn: number, ccy = 'USD', digits = 0, lang: Lang = 'de'): string {
  return fmtMrd(bn * 1e9, ccy, digits, false, lang);
}

/**
 * Compact money with automatic unit: < 1 Mio. in full, then Mio., then Mrd.
 * fmtMoneyAuto(796_324) → "USD 796’324"; fmtMoneyAuto(2.4e6) → "USD 2.4 Mio."
 */
export function fmtMoneyAuto(x: number, ccy = 'USD', sign = false, lang: Lang = 'de'): string {
  const a = Math.abs(x);
  if (a >= 1e9) return fmtMrd(x, ccy, a >= 1e11 ? 0 : 1, sign, lang);
  if (a >= 1e6) return fmtMio(x, ccy, a >= 1e8 ? 0 : 1, sign, lang);
  return fmtMoney(x, ccy, 0, sign, lang);
}

/** Thousands: fmtK(796_324) → "796k"; used for compact chart labels only. */
export function fmtK(x: number, digits = 0, sign = false, lang: Lang = 'de'): string {
  return `${fmtNumber(x / 1e3, lang, { digits, sign })}k`;
}

/** Multiple: fmtMultiple(1.674) → "1.67×". */
export function fmtMultiple(x: number, digits = 2, lang: Lang = 'de'): string {
  return `${fmtNumber(x, lang, { digits })}${TIMES}`;
}

/** Year label: fmtYear(4) → "Jahr 4", fmtYear(4, true) → "J4". */
export function fmtYear(t: number, short = false, lang: Lang = 'de'): string {
  if (lang === 'en') return short ? `Y${t}` : `Year ${t}`;
  return short ? `J${t}` : `Jahr ${t}`;
}

/** Plural-aware count of years: fmtYears(1) → "1 Jahr", fmtYears(5) → "5 Jahre". */
export function fmtYears(n: number, digits = 0, lang: Lang = 'de'): string {
  const v = fmtNumber(n, lang, { digits });
  if (lang === 'en') return `${v} ${n === 1 ? 'year' : 'years'}`;
  return `${v}${NBSP}${n === 1 ? 'Jahr' : 'Jahre'}`;
}

const MONTHS: Record<Lang, string[]> = {
  de: [
    'Jan.',
    'Feb.',
    'März',
    'Apr.',
    'Mai',
    'Juni',
    'Juli',
    'Aug.',
    'Sept.',
    'Okt.',
    'Nov.',
    'Dez.',
  ],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

function parseIso(iso: string): [number, number, number] {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(iso);
  if (!m) throw new Error(`Invalid ISO date: ${iso}`);
  return [Number(m[1]), Number(m[2]), Number(m[3] ?? '1')];
}

/** Date: de "30.06.2026", en "30 Jun 2026". Input ISO "YYYY-MM-DD". */
export function fmtDate(iso: string, lang: Lang = 'de'): string {
  const [y, mo, d] = parseIso(iso);
  if (lang === 'de') return `${String(d).padStart(2, '0')}.${String(mo).padStart(2, '0')}.${y}`;
  return `${d} ${MONTHS.en[mo - 1]} ${y}`;
}

/** Month and year: de "Dez. 2024", en "Dec 2024". Accepts "YYYY-MM" or "YYYY-MM-DD". */
export function fmtMonthYear(iso: string, lang: Lang = 'de'): string {
  const [y, mo] = parseIso(iso);
  return `${MONTHS[lang][mo - 1]} ${y}`;
}

/** "Stand 30.06.2026" from an ISO date (or a month "YYYY-MM"). */
export function fmtAsOf(iso: string, lang: Lang = 'de'): string {
  const label = /^\d{4}-\d{2}$/.test(iso) ? fmtMonthYear(iso, lang) : fmtDate(iso, lang);
  return lang === 'de' ? `Stand ${label}` : `as of ${label}`;
}
