import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
} from './fixtures';
import { isPhone } from './device';

test.describe('home page', () => {
  test('hero, learning path, lab band and atlas teaser', async ({ page }) => {
    await page.goto('');
    await expect(page.locator('h1')).toContainText('Private Markets');
    await expect(page.locator('.lab-band .lab-tile')).toHaveCount(9);
    // Phase D: the preview of the learning path is the resume card (no separate card)
    await expect(page.locator('[data-path]')).toBeVisible();
    await expect(page.locator('[data-resume]')).toHaveCount(1);
    await expectNoHorizontalScroll(page);
    await expectNoA11yViolations(page);
  });

  test('learning path stations select a module (desktop)', async ({ page, isMobile }, info) => {
    test.skip(isPhone(info.project.name) || isMobile, 'curve only from 900 px');
    await page.goto('');
    await hydrated(page, '[data-path]');
    const station = page.locator('[data-station="4"]');
    await station.scrollIntoViewIfNeeded();
    await station.click();
    await expect(station).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#lp-sel-title')).toContainText('Waterfall');
    await station.press('ArrowRight');
    await expect(page.locator('[data-station="5"]')).toHaveAttribute('aria-pressed', 'true');
    await expectNoA11yViolations(page);
  });

  test('learning path list expands on phones', async ({ page }, info) => {
    test.skip(!isPhone(info.project.name), 'list only below 900 px');
    await page.goto('');
    await hydrated(page, '[data-path]');
    const row = page.locator('.lp-row-btn').nth(2);
    await row.click();
    await expect(row).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#lp-row-2')).toContainText('J-Kurve');
    await expectNoA11yViolations(page);
  });

  test('resume card follows the stored progress', async ({ page }) => {
    await page.goto('');
    await page.evaluate(() =>
      localStorage.setItem(
        'dp-progress-v1',
        JSON.stringify({
          v: 1,
          sections: { '04-buyout-lbo/1': true },
          quiz: {},
          last: { slug: '04-buyout-lbo', section: '2' },
        }),
      ),
    );
    await page.reload();
    await hydrated(page, '[data-path]');
    await expect(page.locator('[data-resume-title]')).toContainText('Buyout');
    await expect(page.locator('[data-resume-cta]')).toHaveAttribute('href', /04-buyout-lbo\/2\//);
    await expect(page.locator('a[data-continue-link]').first()).toHaveAttribute(
      'href',
      /01-landkarte\/1\//,
    );
  });

  test('works with blocked storage', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('blocked');
        },
      });
    });
    await page.goto('');
    await expect(page.locator('[data-path]')).toBeVisible();
    await page.goto('module/01-landkarte/1/');
    await expect(page.locator('h1')).toBeVisible();
  });
});

test.describe('module page', () => {
  test('header, stepper, pager and section progress', async ({ page }) => {
    await page.goto('module/05-waterfall/2/');
    await expect(page.locator('h1')).toContainText('Waterfall');
    await expect(page.locator('[data-step="2"]')).toHaveAttribute('aria-current', 'step');
    await expect(page.locator('.pager a[rel="next"]')).toHaveAttribute('href', /05-waterfall\/3\//);
    await page.locator('[data-section-end]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-section-done]')).toBeVisible();
    const stored = await page.evaluate(() => localStorage.getItem('dp-progress-v1'));
    expect(stored).toContain('05-waterfall/2');
    await expectNoHorizontalScroll(page);
    await expectNoA11yViolations(page);
  });

  test('module index redirects to section 1', async ({ page }) => {
    await page.goto('module/03-j-kurve/');
    await expect(page).toHaveURL(/03-j-kurve\/1\/$/);
  });

  test('last section links to the next module', async ({ page }) => {
    await page.goto('module/02-fondsstruktur/quiz/');
    await expect(page.locator('.pager [data-pager-next]')).toHaveAttribute(
      'href',
      /03-j-kurve\/1\//,
    );
  });
});

test.describe('glossary', () => {
  test('search filters and keeps the query in the URL', async ({ page }) => {
    await page.goto('glossar/?q=carve');
    await expect(page.locator('#glossary-q')).toHaveValue('carve');
    await expect(page.locator('[data-term="carve-out"]')).toBeVisible();
    await expect(page.locator('[data-term="lbo"]')).toBeHidden();
    await page.locator('#glossary-q').fill('zzzzzz');
    await expect(page.locator('[data-empty]')).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test('«G» opens the search overlay on any page, Esc closes it', async ({ page }) => {
    await page.goto('labore/');
    await page.keyboard.press('g');
    const dialog = page.locator('dialog.gloss-overlay');
    await expect(dialog).toBeVisible();
    await page.locator('#gloss-search').fill('LBO');
    await expect(dialog.locator('li').first()).toContainText('LBO');
    await expectNoA11yViolations(page);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});

test.describe('keyboard shortcut setting', () => {
  test('«G» can be switched off on the about page (WCAG 2.1.4)', async ({ page }) => {
    await page.goto('ueber/');
    const toggle = page.locator('[data-shortcut-toggle]');
    await expect(toggle).toBeChecked();
    await toggle.uncheck();
    await page.goto('labore/');
    await page.keyboard.press('g');
    await expect(page.locator('dialog.gloss-overlay')).toHaveCount(0);
    await page.goto('ueber/');
    await page.locator('[data-shortcut-toggle]').check();
    await page.goto('labore/');
    await page.keyboard.press('g');
    await expect(page.locator('dialog.gloss-overlay')).toBeVisible();
  });
});

test.describe('about page', () => {
  test('methodology, sources and progress reset', async ({ page }) => {
    await page.goto('ueber/');
    await expect(page.locator('#methodik')).toContainText('Yale-Modell');
    await expect(page.locator('#src-takahashi-alexander-2002')).toBeVisible();
    await page.evaluate(() =>
      localStorage.setItem(
        'dp-progress-v1',
        JSON.stringify({ v: 1, sections: { '01-landkarte/1': true }, quiz: {} }),
      ),
    );
    await page.reload();
    await hydrated(page, '.rp');
    await expect(page.locator('.rp-state')).toContainText('%');
    await page.locator('.rp-open').click();
    await page.locator('.rp-yes').click();
    await expect(page.locator('.rp-status')).not.toBeEmpty();
    expect(await page.evaluate(() => localStorage.getItem('dp-progress-v1'))).toBeNull();
    await expectNoA11yViolations(page);
  });
});
