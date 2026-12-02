import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  formatHashRoute,
  hashHref,
  isHashRouted,
  parseHashRoute,
  readAnchor,
  readQuery,
  writeQuery,
} from '@/lib/url';
import { withBase } from '@/i18n/routes';

/** A minimal window with location and history (Vitest runs in node). */
function fakeWindow(href: string, offline: boolean) {
  const url = new URL(href);
  const replace = vi.fn((_s: unknown, _t: string, next: string) => {
    const u = new URL(next, url.href);
    url.hash = u.hash;
    url.search = u.search;
    url.pathname = u.pathname;
  });
  const win = {
    __DP_OFFLINE__: offline,
    location: {
      get hash() {
        return url.hash;
      },
      get search() {
        return url.search;
      },
      get href() {
        return url.href;
      },
    },
    history: { state: null, replaceState: replace },
  };
  vi.stubGlobal('window', win);
  return { win, replace, url };
}

afterEach(() => vi.unstubAllGlobals());

describe('hash routes (D-48)', () => {
  it('parses path, query and anchor', () => {
    expect(parseHashRoute('#/module/04-buyout-lbo/2/')).toEqual({
      path: '/module/04-buyout-lbo/2/',
      query: '',
      anchor: '',
    });
    expect(parseHashRoute('#/glossar/?q=net%20irr#term-hurdle')).toEqual({
      path: '/glossar/',
      query: 'q=net%20irr',
      anchor: 'term-hurdle',
    });
    expect(parseHashRoute('#/ueber')).toEqual({ path: '/ueber/', query: '', anchor: '' });
    expect(parseHashRoute('#term-nav')).toEqual({ path: '', query: '', anchor: 'term-nav' });
    expect(parseHashRoute('')).toEqual({ path: '', query: '', anchor: '' });
  });

  it('formats a route back into a hash', () => {
    expect(formatHashRoute({ path: '/glossar/', query: 'q=a', anchor: 'term-x' })).toBe(
      '#/glossar/?q=a#term-x',
    );
    expect(formatHashRoute({ path: '', query: '', anchor: '' })).toBe('#/');
    const r = '#/gp-atlas/vergleich/?a=kkr&b=eqt';
    expect(formatHashRoute(parseHashRoute(r))).toBe(r);
  });

  it('rewrites site links with and without the base path, leaves everything else', () => {
    const base = '/Private-Equity-Learning-Tool/';
    expect(hashHref('/Private-Equity-Learning-Tool/module/05-waterfall/3/', base)).toBe(
      '#/module/05-waterfall/3/',
    );
    expect(hashHref('/Private-Equity-Learning-Tool/', base)).toBe('#/');
    expect(hashHref('/Private-Equity-Learning-Tool', base)).toBe('#/');
    expect(hashHref('/Private-Equity-Learning-Tool/glossar/?q=x#term-y', base)).toBe(
      '#/glossar/?q=x#term-y',
    );
    expect(hashHref('/glossar/', base)).toBe('#/glossar/');
    expect(hashHref('/glossar/', '/')).toBe('#/glossar/');
    expect(hashHref('#term-x', base)).toBe('#term-x');
    expect(hashHref('#/ueber/', base)).toBe('#/ueber/');
    expect(hashHref('https://www.sec.gov/', base)).toBe('https://www.sec.gov/');
    expect(hashHref('//cdn.example/x.js', base)).toBe('//cdn.example/x.js');
    expect(hashHref('mailto:x@example.org', base)).toBe('mailto:x@example.org');
  });
});

describe('query and anchor in both delivery modes', () => {
  it('without a window: not hash-routed, empty query and anchor, writing is a no-op', () => {
    expect(isHashRouted()).toBe(false);
    expect(readQuery().toString()).toBe('');
    expect(readAnchor()).toBe('');
    expect(() => writeQuery(new URLSearchParams('a=1'))).not.toThrow();
  });

  it('website: reads search and hash, writes the search part only', () => {
    const { replace, url } = fakeWindow(
      'https://x.test/Private-Equity-Learning-Tool/glossar/?q=hurdle#term-carry',
      false,
    );
    expect(isHashRouted()).toBe(false);
    expect(readQuery().get('q')).toBe('hurdle');
    expect(readAnchor()).toBe('term-carry');
    writeQuery(new URLSearchParams('q=net irr'));
    expect(replace).toHaveBeenCalledTimes(1);
    expect(url.pathname).toBe('/Private-Equity-Learning-Tool/glossar/');
    expect(url.search).toBe('?q=net+irr');
    expect(url.hash).toBe('#term-carry');
    expect(withBase('/ueber/')).toMatch(/^\/(.+\/)?ueber\/$/);
  });

  it('offline file: reads and writes the query inside the hash route', () => {
    const { replace, url } = fakeWindow(
      'file:///C:/x/dry-powder.html#/gp-atlas/vergleich/?a=kkr&b=eqt#top',
      true,
    );
    expect(isHashRouted()).toBe(true);
    expect(readQuery().get('b')).toBe('eqt');
    expect(readAnchor()).toBe('top');
    writeQuery(new URLSearchParams('a=bain&b=cvc'));
    expect(replace).toHaveBeenCalledTimes(1);
    expect(url.hash).toBe('#/gp-atlas/vergleich/?a=bain&b=cvc#top');
    expect(withBase('/glossar/')).toBe('#/glossar/');
    expect(withBase('module/01-landkarte/1/')).toBe('#/module/01-landkarte/1/');
  });

  it('a broken percent escape in the anchor comes back raw', () => {
    fakeWindow('https://x.test/glossar/#term-%E0%A4', false);
    expect(readAnchor()).toBe('term-%E0%A4');
  });

  it('writeQuery survives a history that throws (sandboxed frame)', () => {
    const { win } = fakeWindow('file:///x.html#/glossar/', true);
    win.history.replaceState = vi.fn(() => {
      throw new Error('blocked');
    });
    expect(() => writeQuery(new URLSearchParams('q=x'))).not.toThrow();
  });
});
