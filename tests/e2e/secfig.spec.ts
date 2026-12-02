/**
 * Section figures (src/components/figures/sec): light sketch cards in the reading column.
 * Each one renders without JavaScript, has a labelled visual and a text alternative, fits at
 * 390 px, passes axe; the CSS-only state switches change what is shown.
 */
import { test, expect, expectNoA11yViolations, expectNoHorizontalScroll } from './fixtures';

const FIGS: { path: string; id: string; states: number; num?: boolean }[] = [
  { path: 'module/02-fondsstruktur/3/', id: 'zusage', states: 5 },
  { path: 'module/04-buyout-lbo/1/', id: 'kaufpreis', states: 0 },
  { path: 'module/04-buyout-lbo/2/', id: 'hebel', states: 2 },
  { path: 'module/05-waterfall/1/', id: 'gewinn', states: 0 },
  { path: 'module/05-waterfall/2/', id: 'becken', states: 4 },
  { path: 'module/07-spektrum/1/', id: 'potenz', states: 2 },
  { path: 'module/08-private-credit/3/', id: 'treppe', states: 0 },
  { path: 'module/09-secondaries-evergreen/2/', id: 'gpled', states: 0, num: false },
  { path: 'module/10-portfolio/3/', id: 'denominator', states: 3 },
  { path: 'module/01-landkarte/1/', id: 'gebunden', states: 0 },
  { path: 'module/03-j-kurve/2/', id: 'kassenbuch', states: 0 },
  { path: 'module/03-j-kurve/4/', id: 'irr', states: 0 },
  { path: 'module/05-waterfall/4/', id: 'zweideals', states: 0 },
  { path: 'module/06-kennzahlen/4/', id: 'kosmetik', states: 0 },
  { path: 'module/08-private-credit/4/', id: 'pik', states: 0 },
  { path: 'module/02-fondsstruktur/1/', id: 'rollen', states: 0 },
  { path: 'module/02-fondsstruktur/4/', id: 'closing', states: 0, num: false },
  { path: 'module/04-buyout-lbo/4/', id: 'wege', states: 0, num: false },
  { path: 'module/07-spektrum/2/', id: 'spektrum', states: 0, num: false },
  { path: 'module/07-spektrum/3/', id: 'ertrag', states: 0, num: false },
  { path: 'module/08-private-credit/1/', id: 'kredit', states: 0, num: false },
  { path: 'module/09-secondaries-evergreen/4/', id: 'liquiditaet', states: 0, num: false },
  { path: 'module/10-portfolio/1/', id: 'quoten', states: 0, num: false },
  { path: 'module/10-portfolio/4/', id: 'dd', states: 0, num: false },
];

for (const f of FIGS) {
  test(`${f.id}: labelled, fits, axe clean (${f.path})`, async ({ page }) => {
    await page.goto(f.path);
    const fig = page.locator(`[data-secfig="${f.id}"]`);
    await expect(fig).toHaveCount(1);
    await fig.scrollIntoViewIfNeeded();
    const viz = fig.locator('.sf-viz[role="img"]');
    const label = (await viz.getAttribute('aria-label')) ?? '';
    expect(label.length).toBeGreaterThan(40);
    if (f.num !== false) expect(label).toMatch(/\d/);
    // the figure stays inside the reading column
    const box = await fig.boundingBox();
    expect(box!.width).toBeLessThanOrEqual(681);
    await expectNoHorizontalScroll(page);
    await expectNoA11yViolations(page, `[data-secfig="${f.id}"]`);
    // the text alternative fits too (wide tables scroll inside the card)
    await fig.locator('details').evaluateAll((ds) => ds.forEach((d) => d.setAttribute('open', '')));
    await expectNoHorizontalScroll(page);
    expect((await fig.boundingBox())!.width).toBeLessThanOrEqual(681);
  });

  if (f.states > 1) {
    test(`${f.id}: every state shows its own text`, async ({ page }) => {
      await page.goto(f.path);
      const fig = page.locator(`[data-secfig="${f.id}"]`);
      const radios = fig.locator('.sf-radio');
      await expect(radios).toHaveCount(f.states);
      const seen = new Set<string>();
      for (let i = 0; i < f.states; i++) {
        await radios.nth(i).check();
        await expect(radios.nth(i)).toBeChecked();
        const shown = await fig.evaluate((el) =>
          [...el.querySelectorAll('[data-st]')]
            .filter((n) => (n as HTMLElement).offsetParent !== null || n.getClientRects().length)
            .map((n) => n.textContent?.trim())
            .join('|'),
        );
        seen.add(shown);
      }
      expect(seen.size).toBe(f.states);
    });
  }
}

test('becken: keyboard moves the state, focus is visible, basins change', async ({ page }) => {
  await page.goto('module/05-waterfall/2/');
  const fig = page.locator('[data-secfig="becken"]');
  const checked = fig.locator('.sf-radio:checked');
  await expect(checked).toHaveValue('2');
  await checked.focus();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(fig.locator('.sf-radio:checked')).toHaveValue('0');
  const outline = await fig
    .locator('.sf-radio:checked + .sf-opt-face')
    .evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe('none');
  // hurdle missed: the catch-up basin is empty
  const scale = await fig
    .locator('[data-tier="cu"] .sfb-w')
    .evaluate((el) => getComputedStyle(el).getPropertyValue('--k').trim());
  expect(Number(scale)).toBe(0);
  await expect(fig.locator('[data-tier="cu"] .sfb-amts:visible')).toContainText('0');
});

test('becken: basins fill on a scroll timeline where supported', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('module/05-waterfall/2/');
  const css = await page
    .locator('[data-secfig="becken"] [data-tier="pref"] .sfb-w')
    .evaluate((el) => {
      const cs = getComputedStyle(el);
      return {
        supported: CSS.supports('animation-timeline: view()'),
        name: cs.animationName,
        timeline: cs.animationTimeline,
      };
    });
  test.skip(!css.supported, 'no scroll-driven animations in this browser');
  expect(css.name).toBe('sfb-fill');
  expect(css.timeline).toBe('--sfb');
});

test('reduced motion: section figures run no animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('module/05-waterfall/2/');
  const fig = page.locator('[data-secfig="becken"]');
  await fig.scrollIntoViewIfNeeded();
  await fig.locator('.sf-radio').nth(2).check();
  const running = await page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => (a.effect as KeyframeEffect | null)?.target?.closest?.('.sf'))
      .map((a) => a.constructor.name),
  );
  expect(running).toEqual([]);
});
