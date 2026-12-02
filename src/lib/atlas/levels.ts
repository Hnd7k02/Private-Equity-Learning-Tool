/**
 * German glosses for the heat levels (Selective, Active, Strong, Core Edge stay as industry terms
 * on screen): spoken texts for aria labels and the visible scale explanation.
 */
import { ATLAS } from '@/data/gp';
import { atlas as dict } from '@/i18n/dict/atlas';
import { translator, type Lang } from '@/i18n/types';

const LEVELS = [0, 1, 2, 3] as const;

/** "Stufe 2 von 3, stark" per level, for aria summaries. */
export function spokenLevels(lang: Lang = 'de'): string[] {
  const t = translator(dict, lang);
  return LEVELS.map((n) => t('level.aria', { n, de: t(`level.${n}`) }));
}

/** "(Stufe 2 von 3: stark)" for one level, appended as screen-reader text. */
export function levelSr(level: number, lang: Lang = 'de'): string {
  const t = translator(dict, lang);
  const n = Math.max(0, Math.min(3, Math.round(level))) as 0 | 1 | 2 | 3;
  return t('level.sr', { n, de: t(`level.${n}`) });
}

/** "Stufen 0 bis 3, eigene Einschätzung: Selective = vereinzelt, …, Core Edge = Kernkompetenz." */
export function levelScale(lang: Lang = 'de'): string {
  const t = translator(dict, lang);
  const list = LEVELS.map((n) => `${ATLAS.meta.heatLevels[n]} = ${t(`level.${n}`)}`).join(', ');
  return t('dna.scale', { list });
}
