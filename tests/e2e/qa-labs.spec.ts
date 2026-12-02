/**
 * QA (Fehlerjagd, §14): every lab slider at its limits, moved with the keyboard only.
 * For each lab and each scenario chip / tab: Home and End on every range input, then check
 * that the value moved, the lab followed (KPIs, chart label or table changed), no NaN /
 * Infinity / «undefined» reached text or SVG geometry, and the page did not overflow.
 */
import type { Page } from '@playwright/test';
import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
  setRange,
} from './fixtures';
import { isPhone } from './device';

const LABS = [
  'j-kurve',
  'lbo',
  'waterfall',
  'kennzahlen',
  'risiko-rendite',
  'kapitalstruktur',
  'evergreen',
  'pacing',
  'fondsstruktur',
];

const BAD_TEXT = /\bNaN\b|Infinity|\bundefined\b|\[object Object\]/;

/** Text, labels and SVG geometry of one lab: everything a broken calculation could leak into. */
async function snapshot(page: Page, lab: string): Promise<{ text: string; geometry: string }> {
  return page.locator(`[data-lab="${lab}"]`).evaluate((root) => {
    const attrs: string[] = [];
    root.querySelectorAll('*').forEach((el) => {
      for (const a of ['aria-label', 'aria-valuetext', 'title']) {
        const v = el.getAttribute(a);
        if (v) attrs.push(v);
      }
    });
    const geometry: string[] = [];
    root.querySelectorAll('svg *').forEach((el) => {
      for (const a of [
        'd',
        'x',
        'y',
        'x1',
        'x2',
        'y1',
        'y2',
        'cx',
        'cy',
        'r',
        'width',
        'height',
        'points',
        'transform',
      ]) {
        const v = el.getAttribute(a);
        if (v) geometry.push(`${el.tagName}[${a}]=${v}`);
      }
    });
    root.querySelectorAll<HTMLElement>('[style]').forEach((el) => {
      geometry.push(`style=${el.getAttribute('style')}`);
    });
    return {
      text: `${(root as HTMLElement).innerText}\n${attrs.join('\n')}`,
      geometry: geometry.join('\n'),
    };
  });
}

function expectClean(where: string, snap: { text: string; geometry: string }): void {
  const t = snap.text.match(BAD_TEXT);
  expect.soft(t, `${where}: bad text «${t?.[0]}»`).toBeNull();
  const g = snap.geometry.split('\n').find((l) => /NaN|Infinity|undefined/.test(l));
  expect.soft(g, `${where}: bad SVG geometry`).toBeUndefined();
  const neg = snap.geometry
    .split('\n')
    .find((l) => /^(rect)\[(width|height)\]=-/.test(l) || /^circle\[r\]=-/.test(l));
  expect.soft(neg, `${where}: negative size`).toBeUndefined();
}

/** KPIs and chart labels: what has to follow a slider. */
async function readout(page: Page, lab: string): Promise<string> {
  return page.locator(`[data-lab="${lab}"]`).evaluate((root) => {
    const kpis = [...root.querySelectorAll('.kpi-value, .kpi-sub')].map((e) => e.textContent);
    const charts = [...root.querySelectorAll('svg[role="img"]')].map((e) =>
      e.getAttribute('aria-label'),
    );
    const out = [...root.querySelectorAll('output, [role="status"]')].map((e) => e.textContent);
    return [...kpis, ...charts, ...out].join(' | ');
  });
}

/** Buttons that switch a state of the lab: scenario chips, tabs, segmented toggles. */
async function chipCount(page: Page, lab: string): Promise<number> {
  return page.locator(`[data-lab="${lab}"] .lab-stage button[aria-pressed]`).count();
}

async function exerciseSliders(
  page: Page,
  lab: string,
  where: string,
  mustFollow: boolean,
): Promise<void> {
  const ranges = page.locator(`[data-lab="${lab}"] input[type="range"]:visible:enabled`);
  const n = await ranges.count();
  for (let i = 0; i < n; i++) {
    const r = ranges.nth(i);
    const id = (await r.getAttribute('id')) ?? `#${i}`;
    const min = (await r.getAttribute('min')) ?? '0';
    const max = (await r.getAttribute('max')) ?? '100';
    const start = await r.inputValue();
    await r.focus();
    await page.keyboard.press('Home');
    await expect(r, `${where} ${id} Home`).toHaveValue(new RegExp(`^${Number(min)}`));
    const atMin = await readout(page, lab);
    expectClean(`${where} ${id}=min`, await snapshot(page, lab));
    await page.keyboard.press('ArrowRight');
    await expect.soft(r, `${where} ${id} ArrowRight from min`).not.toHaveValue(String(min));
    await page.keyboard.press('End');
    await expect(r, `${where} ${id} End`).toHaveValue(new RegExp(`^${Number(max)}`));
    const atMax = await readout(page, lab);
    expectClean(`${where} ${id}=max`, await snapshot(page, lab));
    // in the start state every slider has to move something; in a scenario a slider may be
    // without effect (e.g. the carry when the hurdle is missed)
    if (mustFollow) {
      expect.soft(atMax, `${where} ${id}: KPIs/chart follow from min to max`).not.toBe(atMin);
    }
    await page.keyboard.press('ArrowLeft');
    await expect.soft(r, `${where} ${id} ArrowLeft from max`).not.toHaveValue(String(max));
    await expectNoHorizontalScroll(page);
    // back to the scenario value, so the next slider is tested from the scenario's state
    await r.evaluate((el, v) => {
      const input = el as HTMLInputElement;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, v);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }, start);
  }
}

test.describe('labs at their limits (keyboard only)', () => {
  test.beforeEach(async ({ page }) => {
    // values land at once: no ticker animation between key press and read-out
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  for (const lab of LABS) {
    test(`${lab}: every slider Home/End, in every scenario`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.goto(`labore/${lab}/`);
      await hydrated(page, `[data-lab="${lab}"]`);
      expectClean(`${lab} start`, await snapshot(page, lab));
      await exerciseSliders(page, lab, `${lab} start`, true);
      const chips = await chipCount(page, lab);
      for (let c = 0; c < chips; c++) {
        const chip = page.locator(`[data-lab="${lab}"] .lab-stage button[aria-pressed]`).nth(c);
        if (!(await chip.isVisible()) || (await chip.isDisabled())) continue;
        const name = ((await chip.textContent()) ?? '').trim();
        const before = await chip.getAttribute('aria-pressed');
        await chip.focus();
        await page.keyboard.press('Enter');
        // a chip that was off is on now (a pressed one may stay selected or toggle off)
        if (before === 'false') {
          await expect
            .soft(chip, `${lab} chip «${name}» pressed`)
            .toHaveAttribute('aria-pressed', 'true');
        }
        expectClean(`${lab} chip ${name}`, await snapshot(page, lab));
        await exerciseSliders(page, lab, `${lab} chip ${name}`, false);
      }
      await expectNoA11yViolations(page, `[data-lab="${lab}"]`);
    });
  }
});

test('scenario chips, tabs and toggles in labs are real buttons with aria-pressed', async ({
  page,
}) => {
  for (const lab of LABS) {
    await page.goto(`labore/${lab}/`);
    await hydrated(page, `[data-lab="${lab}"]`);
    const chips = page.locator(
      `[data-lab="${lab}"] .lab-chips button, [data-lab="${lab}"] .lab-seg button`,
    );
    const n = await chips.count();
    for (let i = 0; i < n; i++) {
      const b = chips.nth(i);
      expect.soft(await b.evaluate((e) => e.tagName), `${lab} chip ${i}`).toBe('BUTTON');
      await expect.soft(b, `${lab} chip ${i}`).toHaveAttribute('aria-pressed', /true|false/);
      await expect.soft(b, `${lab} chip ${i}`).toHaveAttribute('type', 'button');
    }
    // every range input has a label with text and a value text for screen readers
    const ranges = page.locator(`[data-lab="${lab}"] input[type="range"]`);
    for (let i = 0; i < (await ranges.count()); i++) {
      const r = ranges.nth(i);
      const label = await r.evaluate(
        (e) =>
          (e as HTMLInputElement).labels?.[0]?.textContent?.trim() ??
          e.getAttribute('aria-label') ??
          '',
      );
      expect.soft(label, `${lab} range ${i} label`).not.toBe('');
      await expect.soft(r, `${lab} range ${i}`).toHaveAttribute('aria-valuetext', /\d/);
    }
  }
});

/* ---------- Lab kit 2 (Phase D): slider, KPI delta, scenario pill, phone dock ---------- */

const SLIDER_LABS = [
  'j-kurve',
  'lbo',
  'waterfall',
  'kennzahlen',
  'kapitalstruktur',
  'evergreen',
  'pacing',
];

/** Fill end and thumb centre of a slider in px (page coordinates). */
async function fillAndThumb(page: Page, sel: string): Promise<{ fill: number; thumb: number }> {
  return page.locator(sel).evaluate((input) => {
    const rail = input.closest('.lab-slider-rail')!;
    const fill = rail.querySelector('.lab-slider-fill')!.getBoundingClientRect();
    const th = rail.querySelector('.lab-slider-thumb')!.getBoundingClientRect();
    return { fill: fill.right, thumb: th.left + th.width / 2 };
  });
}

test.describe('lab kit 2', () => {
  test('slider: 44 px hit area, fill ends under the thumb centre at min, mid and max', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const lab of SLIDER_LABS) {
      await page.goto(`labore/${lab}/`);
      await hydrated(page, `[data-lab="${lab}"]`);
      const heights = await page
        .locator(`[data-lab="${lab}"] .lab-slider .lab-range`)
        .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
      expect(heights.length, `${lab}: sliders`).toBeGreaterThan(0);
      for (const h of heights) expect(h, `${lab}: slider hit height`).toBeGreaterThanOrEqual(44);
    }
    await page.goto('labore/lbo/');
    await hydrated(page, '[data-lab="lbo"]');
    const sel = '#lbo-lev';
    await page.locator(sel).focus();
    for (const key of ['Home', 'End']) {
      await page.keyboard.press(key);
      const g = await fillAndThumb(page, sel);
      expect(Math.abs(g.fill - g.thumb), `fill vs thumb at ${key}`).toBeLessThanOrEqual(1);
    }
    await setRange(page, sel, 3.5);
    const mid = await fillAndThumb(page, sel);
    expect(Math.abs(mid.fill - mid.thumb), 'fill vs thumb at mid').toBeLessThanOrEqual(1);
  });

  test('slider: double click and the reset button return to the base, the lab follows', async ({
    page,
  }, info) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('labore/lbo/');
    await hydrated(page, '[data-lab="lbo"]');
    const lab = page.locator('[data-lab="lbo"]');
    // on phones the controls sit in the dock: open it first
    if (isPhone(info.project.name)) await lab.locator('.lab-dock-toggle').click();
    const slider = lab.locator('.lab-slider').filter({ has: page.locator('#lbo-lev') });
    const reset = slider.locator('.lab-slider-reset');
    const moic = lab.locator('[data-kpi="moic"] .kpi-value');
    const base = await moic.innerText();
    await expect(reset).toBeHidden();
    await setRange(page, '#lbo-lev', 6.5);
    await expect(moic).not.toHaveText(base);
    await expect(reset).toBeVisible();
    await expect(reset).toHaveAccessibleName(/Leverage.*Basis/);
    // the delta to the base case appears on the KPI tiles
    await expect(lab.locator('[data-kpi="moic"] .kpi-delta')).toContainText(/\+\d/);
    // and the note row says what differs from the base case
    await expect(lab.locator('.lab-diff')).toContainText(/Leverage .* statt /);
    await reset.click();
    await expect(page.locator('#lbo-lev')).toHaveValue('5');
    await expect(moic).toHaveText(base);
    await expect(reset).toBeHidden();
    await expect(lab.locator('.lab-diff')).toBeEmpty();
    await setRange(page, '#lbo-lev', 2);
    await expect(moic).not.toHaveText(base);
    await slider.locator('.lab-slider-rail').dblclick();
    await expect(page.locator('#lbo-lev')).toHaveValue('5');
    await expect(moic).toHaveText(base);
    // «Eigene Einstellung» and «Alles zurücksetzen» when no chip matches
    await setRange(page, '#lbo-min', 11);
    await expect(lab.locator('.lab-custom')).toBeVisible();
    await lab.getByRole('button', { name: 'Alles zurücksetzen' }).click();
    await expect(page.locator('#lbo-min')).toHaveValue('10');
    await expect(lab.locator('.lab-custom')).toHaveCount(0);
    await expectNoA11yViolations(page, '[data-lab="lbo"]');
  });

  test('slider: the value bubble shows while dragging and stays inside the stage', async ({
    page,
  }, info) => {
    test.skip(isPhone(info.project.name), 'mouse drag on desktop; phones use the dock');
    await page.goto('labore/lbo/');
    await hydrated(page, '[data-lab="lbo"]');
    for (const id of ['#lbo-min', '#lbo-years']) {
      const input = page.locator(id);
      for (const end of [0, 1]) {
        // centre the slider first: focusing it on mouse down must not scroll the page
        await input.evaluate((e) => e.scrollIntoView({ block: 'center' }));
        const box = (await input.boundingBox())!;
        const x = end ? box.x + box.width - 2 : box.x + 2;
        await page.mouse.move(x, box.y + box.height / 2);
        await page.mouse.down();
        const bubble = page.locator(`.lab-slider:has(${id}) .lab-slider-bubble`);
        await expect(bubble).toHaveCSS('opacity', '1');
        const [b, st] = await Promise.all([
          bubble.boundingBox(),
          page.locator('[data-lab="lbo"] .lab-stage').boundingBox(),
        ]);
        expect(b!.x, `${id} bubble left edge`).toBeGreaterThanOrEqual(st!.x);
        expect(b!.x + b!.width, `${id} bubble right edge`).toBeLessThanOrEqual(st!.x + st!.width);
        await page.mouse.up();
      }
    }
  });

  test('scenario switch: the segmented pill sits under the pressed button, also after a resize', async ({
    page,
  }) => {
    await page.goto('labore/lbo/');
    await hydrated(page, '[data-lab="lbo"]');
    const seg = page.locator('[data-lab="lbo"] .lab-seg').first();
    await seg.getByRole('button').nth(1).click();
    const aligned = async () =>
      seg.evaluate((el) => {
        const pill = el.querySelector('.lab-seg-pill')!.getBoundingClientRect();
        const b = el.querySelector('button[aria-pressed="true"]')!.getBoundingClientRect();
        return Math.abs(pill.left - b.left) + Math.abs(pill.width - b.width);
      });
    await expect.poll(aligned, { timeout: 3000 }).toBeLessThanOrEqual(1);
    await page.setViewportSize({ width: 820, height: 1000 });
    await expect.poll(aligned, { timeout: 3000 }).toBeLessThanOrEqual(1);
  });

  test('reduced motion: sliders glide nowhere after a scenario chip', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('labore/lbo/');
    await hydrated(page, '[data-lab="lbo"]');
    await page.locator('[data-lab="lbo"] .lab-scenarios button[aria-pressed]').last().click();
    const running = await page.locator('[data-lab="lbo"] .lab-controls').evaluate((el) =>
      el
        .getAnimations({ subtree: true })
        .filter((a) => a.playState === 'running')
        .map((a) => {
          const target = (a.effect as KeyframeEffect | null)?.target as Element | null;
          const name = (a as CSSTransition).transitionProperty ?? (a as CSSAnimation).animationName;
          return `${name} on ${target?.getAttribute('class')}`;
        }),
    );
    expect(running).toEqual([]);
  });

  test('phone: controls dock as a bottom sheet with a KPI strip', async ({ page }, info) => {
    test.skip(!isPhone(info.project.name), 'phones only');
    await page.goto('labore/lbo/');
    await hydrated(page, '[data-lab="lbo"]');
    const shell = page.locator('[data-lab="lbo"]');
    await expect(shell).toHaveAttribute('data-dock', 'peek');
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(shell).toHaveAttribute('data-dock-shown', '');
    const toggle = shell.locator('.lab-dock-toggle');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(shell.locator('.kpi-dock')).toContainText(/\d/);
    await toggle.click();
    await expect(shell).toHaveAttribute('data-dock', 'open');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    // the chart stays in view above the open sheet while a slider moves
    const sheet = shell.locator('.lab-controls');
    await expect
      .poll(async () => {
        const [c, s] = await Promise.all([
          shell.locator('.lab-chart').boundingBox(),
          sheet.boundingBox(),
        ]);
        return Math.min(c!.y + c!.height, s!.y) - Math.max(c!.y, 100);
      })
      .toBeGreaterThanOrEqual(200);
    await setRange(page, '#lbo-lev', 6.5);
    await expect(shell.locator('.kpi-dock')).not.toContainText('2.34×');
    await expectNoHorizontalScroll(page);
    // Esc closes and gives focus back to the toggle
    await page.locator('#lbo-years').focus();
    await page.keyboard.press('Escape');
    await expect(shell).toHaveAttribute('data-dock', 'peek');
    await expect(toggle).toBeFocused();
    await expectNoA11yViolations(page, '[data-lab="lbo"]');
    // scrolled past the lab (focus elsewhere), the bar slides away
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
      window.scrollTo(0, document.documentElement.scrollHeight);
    });
    await expect(shell).not.toHaveAttribute('data-dock-shown', '');
  });
});
