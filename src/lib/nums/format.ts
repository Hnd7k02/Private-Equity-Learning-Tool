import type { Lang } from '@/i18n/types';
import {
  fmtMio,
  fmtMoney,
  fmtMrd,
  fmtMultiple,
  fmtNumber,
  fmtPct,
  fmtYear,
  fmtYears,
} from '@/lib/format';
import type { NumDef } from './types';

export interface NumOverrides {
  digits?: number;
  sign?: boolean;
}

/** Formats a registered number for the given language. */
export function formatNum(def: NumDef, lang: Lang = 'de', o: NumOverrides = {}): string {
  const sign = o.sign ?? def.sign ?? false;
  const ccy = def.ccy ?? 'USD';
  switch (def.kind) {
    case 'money':
      return fmtMoney(def.value, ccy, o.digits ?? def.digits ?? 0, sign, lang);
    case 'mio':
      return fmtMio(def.value, ccy, o.digits ?? def.digits ?? 1, sign, lang);
    case 'mrd':
      return fmtMrd(def.value, ccy, o.digits ?? def.digits ?? 0, sign, lang);
    case 'pct':
      return fmtPct(def.value, o.digits ?? def.digits ?? 1, sign, lang);
    case 'multiple':
      return fmtMultiple(def.value, o.digits ?? def.digits ?? 2, lang);
    case 'year':
      return fmtYear(def.value, false, lang);
    case 'years':
      return fmtYears(def.value, o.digits ?? def.digits ?? 0, lang);
    case 'num':
      return fmtNumber(def.value, lang, {
        digits: o.digits ?? def.digits ?? 2,
        sign,
        group: def.group ?? true,
      });
  }
}
