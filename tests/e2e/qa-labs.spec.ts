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
} from './fixtures';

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
