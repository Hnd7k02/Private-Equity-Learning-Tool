/**
 * QA (§2): touch targets ≥ 44 px on phones. Every link, button, summary and input that is not
 * an inline text link must offer a hit area of at least 44 px height (and 24 px width). The
 * hit area counts padding, so a 13 px breadcrumb with 12 px padding passes.
 */
import { test, expect } from './fixtures';

const PAGES = [
  '',
  'module/05-waterfall/2/',
  'module/08-private-credit/quiz/',
  'labore/',
  'labore/lbo/',
  'labore/waterfall/',
  'gp-atlas/',
  'gp-atlas/heatmap/',
  'glossar/',
  'ueber/',
  'nirgendwo/',
];

/**
 * Smaller targets that are reported to the owners (QA report, review-a11y) and not yet fixed.
 * Selectors are matched with Element.matches(); remove an entry once the target is ≥ 44 px.
 */
const KNOWN = [
  '.resume-sections a', // home: 40 px (src/styles/home.css)
  '.lab-chip', // small chips (.is-sm) on the dark stage: 36 px (src/styles/lab.css)
  '.at-mx-dot', // atlas matrix dots at 390: 28 px
  '.at-cmp-who', // atlas compare: 28–32 px
  '.at-kpi-source a', // atlas profile source link: 19 px
  '.at-fgroup button', // atlas gallery sort buttons: 40 px
  '.lab-page .crumbs a', // breadcrumb on /labore/{lab}/: 20 px (src/pages/labore/[lab].astro)
];

test('touch targets are at least 44 px high on phones', async ({ page }, info) => {
  test.skip(!info.project.name.includes('390'), 'phones only');
  test.setTimeout(90_000);
  const small: string[] = [];
  for (const p of PAGES) {
    await page.goto(p);
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => requestAnimationFrame(() => r(null)));
      }
      window.scrollTo(0, 0);
    });
    const found = await page.evaluate((known) => {
      const out: string[] = [];
      const sel = 'a[href], button, summary, select, input:not([type="range"]), [role="button"]';
      for (const el of document.querySelectorAll<HTMLElement>(sel)) {
        if (el.closest('[aria-hidden="true"], [hidden], dialog:not([open]), .sr-only')) continue;
        if (el.classList.contains('skip-link')) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const cs = getComputedStyle(el);
        // inline text links inside running text are exempt (WCAG 2.5.8, inline exception)
        if (cs.display === 'inline' && el.closest('p, li, td, dd, figcaption, blockquote'))
          continue;
        if (known.some((k) => el.matches(k))) continue;
        if (r.height < 43.5 || r.width < 24) {
          const text = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30);
          out.push(
            `${el.tagName.toLowerCase()}.${el.className} ${Math.round(r.width)}×${Math.round(r.height)} «${text}»`,
          );
        }
      }
      return out;
    }, KNOWN);
    small.push(...found.map((f) => `${p || 'home'}: ${f}`));
  }
  expect(small, 'targets below 44 px').toEqual([]);
});
