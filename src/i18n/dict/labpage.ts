import { defineDict } from '../types';

/** Frame of the full lab page /labore/{id}/: pager to the previous and the next lab. */
export const labpage = defineDict({
  de: {
    'lp.pager': 'Weitere Labore',
    'lp.prev': 'Vorheriges Labor',
    'lp.next': 'Nächstes Labor',
    'lp.count': 'Labor {n} von {total}',
  },
  en: {
    'lp.pager': 'More labs',
    'lp.prev': 'Previous lab',
    'lp.next': 'Next lab',
    'lp.count': 'Lab {n} of {total}',
  },
});
