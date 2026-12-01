/** Site-wide counts (hero, about page): derived from the registries, never typed in. */
import { MODULES, TOTAL_MINUTES } from '@/data/modules';
import { LABS } from '@/data/labs';
import { GPS } from '@/data/gp';
import type { NumTable } from './types';

export const nums: NumTable = {
  'site.modules': { value: MODULES.length, kind: 'num', digits: 0, note: 'number of modules' },
  'site.labs': { value: LABS.length, kind: 'num', digits: 0, note: 'number of labs' },
  'site.houses': { value: GPS.length, kind: 'num', digits: 0, note: 'houses in the GP atlas' },
  'site.minutes': { value: TOTAL_MINUTES, kind: 'num', digits: 0, note: 'total minutes' },
};
