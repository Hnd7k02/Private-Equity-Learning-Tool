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
  ['/module/01-landkarte/3/', ['×']],
  ['/glossar/', ['·', 'ä', 'ö', 'ü']],
  // the typographic minus in running text (in the glossary it only sits in collapsed entries)
  ['/module/05-waterfall/4/', ['−']],
];

test('the protected characters arrive on screen', async ({ page, open }) => {
  for (const [route, chars] of SCREEN) {
    await open(route);
    await islandsMounted(page);
    for (const c of chars) {
      // open the disclosures around the first occurrence (Δ sits in a derivation) and bring it
      // into view, as a reader would; then it must be in a visible element
      await page.evaluate((ch) => {
        const main = document.getElementById('main')!;
        const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          if (!n.nodeValue?.includes(ch)) continue;
          for (
            let d = n.parentElement?.closest('details');
            d;
            d = d.parentElement?.closest('details')
          ) {
            d.open = true;
          }
          n.parentElement?.scrollIntoView({ block: 'center' });
          return;
        }
      }, c);
      await expect(
        page.locator('#main').getByText(c).filter({ visible: true }).first(),
        `${c} on ${route}`,
      ).toBeVisible();
    }
  }
});

test('Δ in a derivation arrives on screen once the reader opens it', async ({ page, open }) => {
  await open('/module/04-buyout-lbo/2/');
  const derivation = page.locator('#main details.derivation').filter({ hasText: 'Δ' }).first();
  await derivation.locator('summary').scrollIntoViewIfNeeded();
  await derivation.locator('summary').click();
  await expect(derivation).toHaveAttribute('open', '');
  const formula = derivation.locator('.formula').filter({ hasText: 'Δ' }).first();
  await formula.scrollIntoViewIfNeeded();
  await expect(formula).toBeVisible();
  expect(await formula.innerText()).toContain('Δ');
});
