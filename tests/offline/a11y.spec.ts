/**
 * axe (WCAG 2.2 AA) on one page per page type of the file, plus the characters that the
 * transport rule protects, as they arrive on screen (docs/OFFLINE.md §4 and §5): umlauts,
 * guillemets, the typographic apostrophe, Δ, ×, ·, the en dash and the typographic minus.
 * (Dry Powder has no σ.)
 */
import {
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  islandsMounted,
  test,
} from './fixtures';

const PAGE_TYPES: [string, string][] = [
  ['home', '/'],
  ['module section with lab', '/module/05-waterfall/3/'],
  ['module section', '/module/02-fondsstruktur/2/'],
  ['module quiz', '/module/05-waterfall/quiz/'],
  ['labs overview', '/labore/'],
  ['lab page', '/labore/lbo/'],
  ['atlas gallery', '/gp-atlas/'],
  ['atlas matrix', '/gp-atlas/matrix/'],
  ['atlas profile', '/gp-atlas/blackstone/'],
  ['atlas heatmap', '/gp-atlas/heatmap/'],
  ['atlas compare', '/gp-atlas/vergleich/'],
  ['atlas quiz', '/gp-atlas/quiz/'],
  ['glossary', '/glossar/'],
  ['about', '/ueber/'],
  ['404', '/gibt-es-nicht/'],
];

test.describe('axe on every page type', () => {
  for (const [name, route] of PAGE_TYPES) {
    test(name, async ({ page, open }) => {
      test.setTimeout(120_000);
      await open(route);
      await islandsMounted(page);
      await expect(page.locator('#main h1')).toHaveCount(1);
      await expectNoHorizontalScroll(page);
      await expectNoA11yViolations(page);
    });
  }
});

const SCREEN: [string, string[]][] = [
  ['/gp-atlas/ardian/', ['ä', 'ö', 'ü', '«', '»', '’', '–']],
  ['/module/04-buyout-lbo/2/', ['Δ']],
  ['/module/01-landkarte/3/', ['×']],
  ['/glossar/', ['·', 'ä', 'ö', 'ü', '−']],
];

test('the protected characters arrive on screen', async ({ page, open }) => {
  for (const [route, chars] of SCREEN) {
    await open(route);
    await islandsMounted(page);
    // Δ sits in a derivation: open the disclosures, as a reader would
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    // each character sits in a rendered, visible element of the page (not only in its source)
    for (const c of chars) {
      await expect(
        page.locator('#main').getByText(c).filter({ visible: true }).first(),
        `${c} on ${route}`,
      ).toBeVisible();
    }
  }
});
