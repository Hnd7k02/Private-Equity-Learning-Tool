import { describe, expect, it } from 'vitest';
import {
  navKeyOf,
  navKeyOfHref,
  resolveRoute,
  stepOrder,
  transitionDirection,
} from '@/lib/offline/route';

const pages = {
  '/': 1,
  '/404/': 1,
  '/module/01-landkarte/1/': 1,
  '/glossar/': 1,
  '/labore/lbo/': 1,
};
const aliases = { '/module/01-landkarte/': '/module/01-landkarte/1/', '/broken/': '/nowhere/' };

describe('offline routes (D-48)', () => {
  it('resolves pages, aliases, missing slashes and unknown routes', () => {
    expect(resolveRoute('', pages, aliases)).toBe('/');
    expect(resolveRoute('/glossar/', pages, aliases)).toBe('/glossar/');
    expect(resolveRoute('/glossar', pages, aliases)).toBe('/glossar/');
    expect(resolveRoute('/module/01-landkarte/', pages, aliases)).toBe('/module/01-landkarte/1/');
    expect(resolveRoute('/broken/', pages, aliases)).toBe('/404/');
    expect(resolveRoute('/module/99-nichts/1/', pages, aliases)).toBe('/404/');
  });

  it('maps pages and header links to the same navigation items as the website', () => {
    expect(navKeyOf('/')).toBe('path');
    expect(navKeyOf('/module/05-waterfall/quiz/')).toBe('path');
    expect(navKeyOf('/labore/')).toBe('labs');
    expect(navKeyOf('/labore/lbo/')).toBe('labs');
    expect(navKeyOf('/gp-atlas/kkr/')).toBe('atlas');
    expect(navKeyOf('/glossar/')).toBe('glossary');
    expect(navKeyOf('/ueber/')).toBeNull();
    expect(navKeyOf('/404/')).toBeNull();
    expect(navKeyOfHref('#/')).toBe('path');
    expect(navKeyOfHref('#')).toBe('path');
    expect(navKeyOfHref('#/labore/')).toBe('labs');
    expect(navKeyOfHref('#/gp-atlas/')).toBe('atlas');
    expect(navKeyOfHref('#/glossar/')).toBe('glossary');
    expect(navKeyOfHref('#/ueber/')).toBeNull();
  });

  it('orders module pages for the direction of the view transition', () => {
    expect(stepOrder('/module/05-waterfall/3/')).toBe(53);
    expect(stepOrder('/module/10-portfolio/quiz/')).toBe(105);
    expect(stepOrder('/glossar/')).toBeNull();
    expect(transitionDirection('/module/05-waterfall/2/', '/module/05-waterfall/3/')).toBe(
      'forward',
    );
    expect(transitionDirection('/module/06-kennzahlen/1/', '/module/05-waterfall/quiz/')).toBe(
      'back',
    );
    expect(transitionDirection('/', '/module/01-landkarte/1/')).toBeNull();
    expect(transitionDirection('/module/01-landkarte/1/', '/module/01-landkarte/1/')).toBeNull();
  });
});
