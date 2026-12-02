/**
 * AuM helpers for the GP-Atlas (§9): the value text in de-CH format, the «Stand» label and the
 * size comparison bars. The input data keep their display text ("USD 1 346 Mrd."); wherever a
 * number exists (`usdBn`) it is formatted with src/lib/format.ts instead, so all houses look the
 * same ("USD 1’346 Mrd."). The qualifier of the display text ("~", "über", "rund") is kept.
 */
import type { Aum, Gp } from '@/data/gp/types';
import { fmtBn, fmtDate, fmtMio, fmtMonthYear } from '@/lib/format';
import type { Lang } from '@/i18n/types';

export type AumQualifier = 'approx' | 'over' | 'about' | null;

/** Reads the qualifier from the display text of the input data. */
export function aumQualifier(display: string): AumQualifier {
  const d = display.trim().toLowerCase();
  if (d.startsWith('~') || d.startsWith('≈')) return 'approx';
  if (d.startsWith('über') || d.startsWith('>') || d.startsWith('over')) return 'over';
  if (d.startsWith('rund') || d.startsWith('ca.') || d.startsWith('around')) return 'about';
  return null;
}

/** One wording for approximate values: «rund USD 228 Mrd.» (never «~USD»). */
const QUALIFIER: Record<Lang, Record<Exclude<AumQualifier, null>, string>> = {
  de: { approx: 'rund ', over: 'über ', about: 'rund ' },
  en: { approx: 'around ', over: 'over ', about: 'around ' },
};

/**
 * Value text: "USD 1’346 Mrd.", "~USD 228 Mrd.", "über USD 1’000 Mrd.". Houses without a
 * comparable number (`usdBn` null) keep the display text of the data.
 */
export function aumText(aum: Pick<Aum, 'display' | 'usdBn'>, lang: Lang = 'de'): string {
  if (aum.usdBn === null || !Number.isFinite(aum.usdBn)) return aum.display;
  const q = aumQualifier(aum.display);
  return `${q ? QUALIFIER[lang][q] : ''}${fmtBn(aum.usdBn, 'USD', 0, lang)}`;
}

/**
 * Date part of the «Stand» label. ISO dates from research ("2026-09-30", "2026-09") are
 * formatted; the free text of the input data ("30.06.2026", "Dez. 2024", "2026") stays.
 */
export function asOfText(asOf: string, lang: Lang = 'de'): string {
  const s = asOf.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return fmtDate(s, lang);
  if (/^\d{4}-\d{2}$/.test(s)) return fmtMonthYear(s, lang);
  return s;
}

export interface AumBar {
  id: string;
  usdBn: number;
  /** Bar length as a share of the largest house (0–1). */
  share: number;
}

export interface AumBars {
  bars: AumBar[];
  /** Houses without a comparable AuM number, in input order. */
  missing: string[];
  max: number;
}

/** Size comparison: houses with a number, largest first; the others listed separately. */
export function aumBars(gps: readonly Gp[]): AumBars {
  const withValue = gps.filter((g) => g.aum.usdBn !== null && Number.isFinite(g.aum.usdBn));
  const max = Math.max(0, ...withValue.map((g) => g.aum.usdBn as number));
  const bars = withValue
    .map((g) => ({
      id: g.id,
      usdBn: g.aum.usdBn as number,
      share: max > 0 ? (g.aum.usdBn as number) / max : 0,
    }))
    .sort((a, b) => b.usdBn - a.usdBn || a.id.localeCompare(b.id));
  const missing = gps.filter((g) => !withValue.includes(g)).map((g) => g.id);
  return { bars, missing, max };
}

/** Tick values for the bar scale (0, 250, 500 … up to the max), at most `count` steps. */
export function aumTicks(max: number, count = 4): number[] {
  if (!(max > 0)) return [0];
  const raw = max / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? 10 * pow;
  const out: number[] = [];
  for (let v = 0; v <= max + 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return out;
}

/**
 * Amount with an optional «~». The currency must not follow a word character: the character
 * before it is captured (pre) and written back, instead of \b, which is not on the list of
 * escapes that travel by mail with the offline file (D-48), and instead of a lookbehind, which
 * older WebKit does not parse.
 */
const AMOUNT =
  /(^|[^\w~])(~\s?)?(USD|EUR|CHF)\s?(\d{1,3}(?:[\u2019' \u00a0]\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?)\s?(Mrd\.|Mio\.)/g;

/**
 * Amounts inside the free texts of the AuM data (note, metric detail) in the same format as the
 * value itself: de-CH grouping, no decimals from 100 up, «rund» instead of «~»
 * ("Total AuM USD 1’368.3 Mrd.; ~USD 177 Mrd." → "Total AuM USD 1’368 Mrd.; rund USD 177 Mrd.").
 */
export function normalizeAmounts(text: string, lang: Lang = 'de'): string {
  return text.replace(AMOUNT, (_m, pre: string, approx: string | undefined, ccy, num, unit) => {
    const v = Number(num.replace(/[\u2019' \u00a0]/g, ''));
    // whole numbers from 100 up (and for whole values), one decimal below
    const digits = v >= 100 || Number.isInteger(v) ? 0 : 1;
    const value =
      unit === 'Mrd.' ? fmtBn(v, ccy, digits, lang) : fmtMio(v * 1e6, ccy, digits, false, lang);
    return `${pre}${approx ? QUALIFIER[lang].approx : ''}${value}`;
  });
}

/** Metric name without a date in brackets ("Total AuM (per Dez. 2024)" → "Total AuM"). */
export function metricText(aum: Pick<Aum, 'metric'>): string {
  return aum.metric.replace(/\s*\u0028[^)]*\u0029\s*$/, '').trim();
}

/** Monogram or ticker for the tile: listed houses show the ticker, the others their abbreviation. */
export function tileText(g: Pick<Gp, 'listing' | 'abbr'>): string {
  return g.listing?.ticker ?? g.abbr;
}
