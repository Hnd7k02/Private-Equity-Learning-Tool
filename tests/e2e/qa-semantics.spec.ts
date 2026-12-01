/**
 * QA (§2, §12): screen-reader semantics and axe on every page type, at 390 and 1440, also after
 * opening every disclosure and changing lab state. One h1, no heading jumps, landmarks,
 * lang="de-CH", charts as role="img" with a label that carries the numbers, labelled inputs,
 * named buttons, decorative icons hidden.
 */
import type { Page } from '@playwright/test';
import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
} from './fixtures';

const PAGES = [
  { path: '', name: 'home' },
  { path: 'module/01-landkarte/1/', name: 'module 01 section' },
  { path: 'module/05-waterfall/2/', name: 'module 05 section with lab' },
  { path: 'module/08-private-credit/quiz/', name: 'module quiz' },
  { path: 'labore/', name: 'labs overview' },
  { path: 'labore/j-kurve/', name: 'lab page j-kurve' },
  { path: 'labore/risiko-rendite/', name: 'lab page risiko-rendite' },
  { path: 'labore/fondsstruktur/', name: 'lab page fondsstruktur' },
  { path: 'gp-atlas/', name: 'atlas gallery' },
  { path: 'gp-atlas/kkr/', name: 'atlas profile' },
  { path: 'gp-atlas/matrix/', name: 'atlas matrix' },
  { path: 'gp-atlas/heatmap/', name: 'atlas heatmap' },
  { path: 'gp-atlas/vergleich/', name: 'atlas compare' },
  { path: 'gp-atlas/quiz/', name: 'atlas quiz' },
  { path: 'glossar/', name: 'glossary' },
  { path: 'ueber/', name: 'about' },
];

/**
 * Heading jumps reported to the owners of the lab islands (QA report, review-a11y): on the full
 * lab page the island's cards start at h3 right under the page h1 (on module pages an h2 sits
 * in between). Remove an entry once the island or src/pages/labore/[lab].astro is fixed.
 */
const KNOWN_HEADING_JUMPS: Record<string, string> = {
  'labore/risiko-rendite/ heading jump h1→h3 «Buyout»': 'RiskReturnMap card title is an h3',
  'labore/fondsstruktur/ heading jump h1→h3 «Zusage (Commitment)»':
    'StructureLab step title is an h3',
};

/** Scrolls through the page so every client:visible island hydrates. */
async function hydrateAll(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const step = Math.max(300, window.innerHeight - 100);
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => requestAnimationFrame(() => r(null)));
    }
    window.scrollTo(0, 0);
  });
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
}

async function semantics(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const shown = (el: Element) =>
      !el.closest('[aria-hidden="true"], [hidden], dialog:not([open])') &&
      (el as HTMLElement).getClientRects?.().length !== 0;
    if (document.documentElement.lang !== 'de-CH')
      out.push(`lang=${document.documentElement.lang}`);
    if (document.querySelectorAll('h1').length !== 1)
      out.push(`h1 count ${document.querySelectorAll('h1').length}`);
    for (const lm of ['header', 'nav', 'main', 'footer'])
      if (!document.querySelector(lm)) out.push(`landmark ${lm} missing`);
    if (document.querySelectorAll('main').length !== 1) out.push('more than one main');
    let prev = 0;
    for (const h of document.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
      if (!shown(h)) continue;
      const level = Number(h.tagName[1]);
      if (prev && level > prev + 1)
        out.push(`heading jump h${prev}→h${level} «${h.textContent?.trim().slice(0, 40)}»`);
      prev = level;
    }
    for (const svg of document.querySelectorAll('svg')) {
      if (svg.parentElement?.closest('svg')) continue;
      if (svg.closest('[aria-hidden="true"]')) continue;
      const role = svg.getAttribute('role');
      const label = svg.getAttribute('aria-label') ?? '';
      if (role !== 'img' || !label.trim())
        out.push(`svg without role=img and label in .${svg.parentElement?.className}`);
      else if (svg.closest('.lab-chart, .zr-chart') && !/\d/.test(label))
        out.push(`chart label without numbers: «${label.slice(0, 60)}»`);
    }
    for (const el of document.querySelectorAll<HTMLInputElement>('input, select, textarea')) {
      if (el.type === 'hidden') continue;
      const named =
        (el.labels && [...el.labels].some((l) => l.textContent?.trim())) ||
        el.getAttribute('aria-label')?.trim() ||
        el.getAttribute('aria-labelledby');
      if (!named) out.push(`input without label: ${el.outerHTML.slice(0, 80)}`);
    }
    for (const b of document.querySelectorAll('button, a[href], [role="button"]')) {
      if (!shown(b)) continue;
      const name =
        b.getAttribute('aria-label')?.trim() ||
        (b.getAttribute('aria-labelledby') &&
          document.getElementById(b.getAttribute('aria-labelledby')!)?.textContent?.trim()) ||
        b.textContent?.trim() ||
        b.getAttribute('title')?.trim();
      if (!name) out.push(`unnamed ${b.tagName.toLowerCase()}: ${b.outerHTML.slice(0, 100)}`);
    }
    for (const img of document.querySelectorAll('img'))
      if (!img.hasAttribute('alt')) out.push(`img without alt: ${img.src}`);
    const seen = new Map<string, number>();
    for (const el of document.querySelectorAll('[id]')) seen.set(el.id, (seen.get(el.id) ?? 0) + 1);
    for (const [id, n] of seen) if (n > 1) out.push(`duplicate id «${id}» ×${n}`);
    for (const el of document.querySelectorAll(
      '[aria-labelledby], [aria-controls], [aria-describedby]',
    )) {
      for (const attr of ['aria-labelledby', 'aria-controls', 'aria-describedby']) {
        const v = el.getAttribute(attr);
        if (!v || el.closest('dialog:not([open])')) continue;
        // a collapsed disclosure may render its panel only when open (allowed by ARIA)
        if (attr === 'aria-controls' && el.getAttribute('aria-expanded') === 'false') continue;
        for (const id of v.split(/\s+/))
          if (!document.getElementById(id)) out.push(`${attr} → missing #${id}`);
      }
    }
    return out;
  });
}

test.describe('semantics and axe on every page type', () => {
  for (const p of PAGES) {
    test(`${p.name}`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.goto(p.path);
      await hydrateAll(page);
      const issues = (await semantics(page)).filter((i) => !KNOWN_HEADING_JUMPS[`${p.path} ${i}`]);
      expect(issues, `${p.name}: semantics`).toEqual([]);
      await expectNoHorizontalScroll(page);
      await expectNoA11yViolations(page);
      // open every disclosure on the page and check again
      await page.evaluate(() =>
        document.querySelectorAll('details').forEach((d) => (d.open = true)),
      );
      const open = (await semantics(page)).filter((i) => !KNOWN_HEADING_JUMPS[`${p.path} ${i}`]);
      expect(open, `${p.name}: semantics with open disclosures`).toEqual([]);
      await expectNoHorizontalScroll(page);
      await expectNoA11yViolations(page);
    });
  }

  test('404 page', async ({ page }) => {
    await page.goto('nirgendwo/');
    expect(await semantics(page)).toEqual([]);
    await expectNoA11yViolations(page);
  });
});

test.describe('axe after lab state changes', () => {
  const LABS = [
    'j-kurve',
    'lbo',
    'waterfall',
    'kennzahlen',
    'kapitalstruktur',
    'evergreen',
    'pacing',
  ];
  for (const lab of LABS) {
    test(`${lab}: every scenario and tab`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`labore/${lab}/`);
      await hydrated(page, `[data-lab="${lab}"]`);
      await page.evaluate(() =>
        document.querySelectorAll('details').forEach((d) => (d.open = true)),
      );
      const chips = page.locator(`[data-lab="${lab}"] .lab-stage button[aria-pressed="false"]`);
      // press up to six different chips one after the other, axe after each
      for (let i = 0; i < 6; i++) {
        const n = await chips.count();
        if (!n) break;
        await chips.nth(i % n).click();
        expect(await semantics(page), `${lab} after chip ${i}`).toEqual([]);
        await expectNoA11yViolations(page, `[data-lab="${lab}"]`);
      }
      await expectNoHorizontalScroll(page);
    });
  }
});
