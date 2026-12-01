import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
} from './fixtures';

/** Houses in data order (the pager follows it); 11 from the input, more with D-10. */
const GPS = (
  JSON.parse(readFileSync(join(process.cwd(), 'src/data/gp/gp-atlas.json'), 'utf8')) as {
    gps: Array<{ id: string }>;
  }
).gps;

test.describe('GP-Atlas gallery', () => {
  test('filters, sorts and shows the size comparison', async ({ page }) => {
    await page.goto('gp-atlas/');
    await expect(page.locator('h1')).toHaveText('GP-Atlas');
    await expect(page.locator('.at-head .eyebrow')).toContainText('AuM-Stand je Haus');
    await expect(page.locator('.at-gallery')).not.toContainText('~USD');
    await expect(page.locator('.at-nav [aria-current="page"]')).toHaveText('Galerie');
    await hydrated(page, '.at-gallery');
    const cards = page.locator('.at-cards .at-card');
    // at least the 11 houses of the input data (D-06), plus the short profiles of D-10
    await expect(cards.first()).toBeVisible();
    const total = await cards.count();
    expect(total).toBeGreaterThanOrEqual(11);
    expect(await page.locator('.at-aum-list li').count()).toBeGreaterThanOrEqual(9);
    await expect(page.locator('.at-aum-missing')).toContainText('keine Angabe');
    await expect(page.locator('.at-aum-list li').first()).toContainText('Blackstone');
    await expect(page.locator('.at-aum-list li').first()).toContainText('Stand');

    const regions = await page.locator('.at-card-region').allTextContents();
    const inEurope = regions.filter((r) => r.includes('Europa')).length;
    expect(inEurope).toBeGreaterThanOrEqual(4);
    const europa = page.locator('fieldset', { hasText: 'Region' }).getByRole('button', {
      name: 'Europa',
    });
    await europa.click();
    await expect(europa).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.at-count')).toHaveText(new RegExp(`^${inEurope} von ${total}`));
    await expect(cards).toHaveCount(inEurope);
    for (const r of await page.locator('.at-card-region').allTextContents()) {
      expect(r).toContain('Europa');
    }
    await expect(page.locator('.at-aum-item.is-dim').first()).toBeVisible();

    await page.getByRole('button', { name: 'partnergehalten' }).click();
    await expect(page.locator('.at-count')).toHaveText(new RegExp(`^\\d+ von ${total}`));
    await expect(cards.filter({ hasText: 'Permira' })).toHaveCount(1);
    for (const c of await cards.all()) {
      await expect(c.locator('.at-card-region')).toContainText('Europa');
      await expect(c).toContainText('partnergehalten');
    }

    await page.getByRole('button', { name: 'Filter zurücksetzen' }).click();
    await expect(cards).toHaveCount(total);
    await page.getByRole('button', { name: 'Name', exact: true }).click();
    await expect(cards.first()).toContainText('Advent International');
    await page.getByRole('button', { name: 'Gründung' }).click();
    await expect(cards.first()).toContainText('Brookfield');

    await expectNoHorizontalScroll(page);
    // axe counts targets under the sticky header as overlapping: check from the top
    await page.evaluate(() => window.scrollTo(0, 0));
    await expectNoA11yViolations(page);
  });

  test('cards link to the profile', async ({ page }) => {
    await page.goto('gp-atlas/');
    const link = page.locator('.at-card-link', { hasText: 'KKR' });
    await expect(link).toHaveAttribute('href', /gp-atlas\/kkr\/$/);
    await page.goto((await link.getAttribute('href'))!.replace(/^.*?gp-atlas/, 'gp-atlas'));
    await expect(page.locator('h1')).toHaveText('KKR');
  });
});

test.describe('GP-Atlas profile', () => {
  test('full profile with KPI, DNA evidence, deals, research and links', async ({ page }) => {
    await page.goto('gp-atlas/blackstone/');
    await expect(page.locator('h1')).toHaveText('Blackstone');
    await expect(page.locator('.at-pchips')).toContainText('NYSE: BX');
    await expect(page.locator('.at-kpi')).toContainText('Stand');
    await expect(page.locator('.at-kpi')).toContainText('Quelle');
    // one number format: no decimals for the AuM, also inside the note
    await expect(page.locator('.at-kpi')).not.toContainText('.3 Mrd.');
    await expect(page.locator('.at-dna-scale')).toContainText('Core Edge = Kernkompetenz');
    await expect(page.locator('.at-cue')).toContainText('Think Blackstone');
    // fields: DNA open, the rest closed
    await expect(page.locator('details.at-field[data-field="dna"]')).toHaveAttribute('open', '');
    await expect(page.locator('details.at-field[data-field="playbook"]')).not.toHaveAttribute(
      'open',
      '',
    );
    await expect(page.locator('details.at-field')).toHaveCount(7);
    // deals with translated status
    await expect(page.locator('.at-timeline')).toContainText('verkauft');
    await expect(page.locator('.at-timeline')).not.toContainText('EXITED');
    // sector DNA with evidence on tap
    await hydrated(page, '.at-dna');
    const health = page.locator('.at-dna-tile', { hasText: 'Healthcare' });
    await health.click();
    await expect(health).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.at-dna-panel')).toContainText('Blackstone Life Sciences');
    // research, cross links, sister project, pager
    await expect(page.locator('[data-research]')).toContainText(
      'Beispiele zur Veranschaulichung, keine Empfehlung',
    );
    await expect(page.locator('.at-xlink', { hasText: 'Carve-out' })).toHaveAttribute(
      'href',
      /module\/04-buyout-lbo\/4\/$/,
    );
    await expect(page.getByRole('link', { name: /Mehr im Börsen-Atlas/ })).toHaveAttribute(
      'href',
      'https://hnd7k02.github.io/Aktien-Lernkarten/',
    );
    await expect(page.locator('[data-estimate-note] a').first()).toHaveAttribute(
      'href',
      /ueber\/#methodik$/,
    );
    await expect(page.locator('.at-pager-link.is-next')).toHaveAttribute(
      'href',
      /gp-atlas\/kkr\/$/,
    );
    // the pager wraps around: before the first house comes the last one of the data
    await expect(page.locator('.at-pager-link.is-prev')).toHaveAttribute(
      'href',
      new RegExp(`gp-atlas/${GPS[GPS.length - 1]!.id}/$`),
    );
    await expectNoHorizontalScroll(page);
    await expectNoA11yViolations(page);
  });

  test('short profile of a partner-owned house', async ({ page }) => {
    await page.goto('gp-atlas/francisco/');
    await expect(page.locator('h1')).toHaveText('Francisco Partners');
    await expect(page.locator('details.at-field')).toHaveCount(3);
    await expect(page.locator('.at-pchips')).toContainText('partnergehalten');
    await expect(page.getByRole('link', { name: /Mehr im Börsen-Atlas/ })).toHaveCount(0);
    await expect(page.locator('.at-cue')).toHaveCount(1);
    await expectNoHorizontalScroll(page);
    await expectNoA11yViolations(page);
  });
});

test.describe('GP-Atlas matrix', () => {
  test('switches axes and opens the side sheet', async ({ page }) => {
    await page.goto('gp-atlas/matrix/');
    await expect(page.locator('[data-estimate-note]').first()).toBeVisible();
    await hydrated(page, '.at-matrix');
    const dots = page.locator('.at-mx-dot');
    await expect(dots).toHaveCount(GPS.length);
    expect(GPS.length).toBeGreaterThanOrEqual(11);
    const bx = page.locator('.at-mx-dot[data-gp="blackstone"]');
    await expect(bx).toHaveAttribute('aria-label', /Grösse 92, Fokus 18/);

    const xGroup = page.getByRole('group', { name: 'X-Achse' });
    await xGroup.getByRole('button', { name: 'Eigentum' }).click();
    await expect(xGroup.getByRole('button', { name: 'Eigentum' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(bx).toHaveAttribute('aria-label', /Eigentum 96, Fokus 18/);
    // picking the y axis for x swaps them
    await xGroup.getByRole('button', { name: 'Fokus' }).click();
    const yGroup = page.getByRole('group', { name: 'Y-Achse' });
    await expect(yGroup.getByRole('button', { name: 'Eigentum' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(bx).toHaveAttribute('aria-label', /Fokus 18, Eigentum 96/);
    await expect(page.locator('.at-mx-why')).toContainText('Partnergehalten');

    // keyboard order: left to right
    const xs = await dots.evaluateAll((els) =>
      els.map((e) => parseFloat((e as HTMLElement).style.left)),
    );
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);

    // dots can sit close together on phones: open by keyboard, then by the label
    await bx.focus();
    await page.keyboard.press('Enter');
    const sheet = page.getByRole('dialog', { name: 'Blackstone' });
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText('Think Blackstone');
    await expect(page.getByRole('button', { name: 'Schliessen' })).toBeFocused();
    await expectNoA11yViolations(page);
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(bx).toBeFocused();

    // a click on the label opens too; Tab stays in the sheet, the close button closes
    await page.locator('.at-mx-label', { hasText: /^(Blackstone|BX)$/ }).click();
    await expect(sheet).toBeVisible();
    for (let i = 0; i < 25; i++) await page.keyboard.press('Tab');
    const inside = await page.evaluate(() => !!document.activeElement?.closest('dialog'));
    expect(inside).toBe(true);
    await page.getByRole('button', { name: 'Schliessen' }).click();
    await expect(sheet).toBeHidden();

    await page.getByText('Positionen als Tabelle').click();
    await expect(page.locator('.at-mx-table table')).toContainText('Blackstone');
    await expectNoHorizontalScroll(page);
    await expectNoA11yViolations(page);
  });
});

test.describe('GP-Atlas heatmap', () => {
  test('sorts by sector and shows evidence', async ({ page }) => {
    await page.goto('gp-atlas/heatmap/');
    await hydrated(page, '.at-heat');
    const rows = page.locator('.at-heat tbody tr:not(.at-heat-detail)');
    await expect(rows).toHaveCount(GPS.length);
    await expect(rows.first()).toContainText('Advent International');

    const software = page.getByRole('button', { name: /^Software/ });
    await software.click();
    const th = page.locator('.at-heat thead th').nth(1);
    await expect(th).toHaveAttribute('aria-sort', 'descending');
    await expect(page.locator('.at-heat-status')).toContainText('Software, stärkste zuerst');
    await expect(rows.first().locator('.at-heat-cell').first()).toHaveClass(/lv-3/);
    await software.click();
    await expect(th).toHaveAttribute('aria-sort', 'ascending');
    await expect(rows.first().locator('.at-heat-cell').first()).toHaveClass(/lv-0/);

    const cell = page.getByRole('button', { name: /^Blackstone, Consumer: Core Edge/ });
    await cell.click();
    await expect(cell).toHaveAttribute('aria-expanded', 'true');
    const detail = page.locator('.at-heat-detail');
    await expect(detail).toContainText('Hilton, Merlin Entertainments');
    await expectNoA11yViolations(page);
    // arrow keys move between cells
    await cell.focus();
    await page.keyboard.press('ArrowRight');
    await expect(
      page.getByRole('button', { name: /^Blackstone, Financial Services/ }),
    ).toBeFocused();
    await page.getByRole('button', { name: 'Beleg schliessen' }).click();
    await expect(detail).toHaveCount(0);
    await expectNoHorizontalScroll(page);
    await expectNoA11yViolations(page);
  });
});

test.describe('GP-Atlas comparison', () => {
  test('defaults to three houses and marks differences', async ({ page }) => {
    await page.goto('gp-atlas/vergleich/');
    await hydrated(page, '.at-cmp');
    await expect(page.getByLabel('Haus 1')).toHaveValue('blackstone');
    await expect(page.getByLabel('Haus 2')).toHaveValue('kkr');
    await expect(page.getByLabel('Haus 3')).toHaveValue('partners');
    const segment = page.locator('.at-cmp-row', { hasText: 'Segment' });
    await expect(segment.locator('.at-cmp-mark')).toHaveText('Unterschied');
    const spec = page.locator('.at-cmp-row', { hasText: 'Spezialisierung' });
    await expect(spec.locator('.at-cmp-mark')).toHaveText('gleich');

    await page.getByLabel('Haus 3').selectOption('eqt');
    await expect(page).toHaveURL(/\?a=blackstone&b=kkr&c=eqt$/);
    await expect(spec.locator('.at-cmp-mark')).toHaveText('Unterschied');
    await expect(page.locator('.at-cmp-row', { hasText: 'DNA' }).first()).toContainText('EQT');
    await page.getByLabel('Haus 3').selectOption('');
    await expect(page.locator('.at-cmp-row--short').first().locator('.at-cmp-cell')).toHaveCount(2);
    await expectNoHorizontalScroll(page);
    await expectNoA11yViolations(page);
  });

  test('reads the selection from the URL', async ({ page }) => {
    await page.goto('gp-atlas/vergleich/?a=advent&b=bain');
    await hydrated(page, '.at-cmp');
    await expect(page.getByLabel('Haus 1')).toHaveValue('advent');
    await expect(page.getByLabel('Haus 2')).toHaveValue('bain');
    await expect(page.getByLabel('Haus 3')).toHaveValue('');
  });
});

test.describe('GP-Atlas quiz', () => {
  test('plays a round of six and starts a new one', async ({ page }) => {
    await page.goto('gp-atlas/quiz/');
    await hydrated(page, '.at-quiz');
    for (let i = 1; i <= 6; i++) {
      await expect(page.locator('.at-q-progress')).toHaveText(`Frage ${i} von 6`);
      const opts = page.locator('.at-q-opt');
      await expect(opts).toHaveCount(4);
      await opts.first().click();
      await expect(page.locator('.at-q-verdict')).toBeVisible();
      await expect(page.locator('.at-q-live')).toHaveAttribute('aria-live', 'polite');
      await expect(page.locator('.at-q-opt.is-ok')).toHaveCount(1);
      await expect(page.locator('.at-q-opt.is-ok')).toContainText('Lösung');
      await expect(page.locator('.at-q-feedback')).toContainText('Warum nicht');
      await expect(page.locator('.at-q-feedback')).toContainText('Der Deal');
      if (i === 1) await expectNoA11yViolations(page);
      await page.getByRole('button', { name: i < 6 ? 'Nächste Frage' : 'Zur Auswertung' }).click();
    }
    await expect(page.locator('.at-quiz--end h2')).toContainText('von 6 richtig');
    await expect(page.locator('.at-q-recap li')).toHaveCount(6);
    await expect(page.locator('.at-quiz--end h2')).toBeFocused();
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Neue Runde' }).click();
    await expect(page.locator('.at-q-progress')).toHaveText('Frage 1 von 6');
    await expect(page.locator('.at-q-score')).toHaveText('Punkte: 0');
    await expectNoHorizontalScroll(page);
  });

  test('a correct answer scores a point', async ({ page }) => {
    await page.goto('gp-atlas/quiz/');
    await hydrated(page, '.at-quiz');
    // find the solution through the feedback of a wrong first try is not possible, so read the
    // option that the feedback marks as solution after answering, then check the score logic
    await page.locator('.at-q-opt').first().click();
    const solved = await page.locator('.at-q-opt.is-ok').count();
    expect(solved).toBe(1);
    const firstWasRight = await page
      .locator('.at-q-opt')
      .first()
      .evaluate((e) => e.classList.contains('is-ok'));
    await expect(page.locator('.at-q-score')).toHaveText(firstWasRight ? 'Punkte: 1' : 'Punkte: 0');
  });
});

test.describe('GP-Atlas with reduced motion', () => {
  test('sorting, axis switch and sheet work without animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('gp-atlas/');
    await hydrated(page, '.at-gallery');
    const fill = page.locator('.at-aum-fill').first();
    const anim = await fill.evaluate((e) => {
      const cs = getComputedStyle(e);
      return cs.animationName === 'none' || parseFloat(cs.animationDuration) < 0.01;
    });
    expect(anim).toBe(true);
    await page.getByRole('button', { name: 'Name', exact: true }).click();
    await expect(page.locator('.at-cards .at-card').first()).toContainText('Advent International');

    await page.goto('gp-atlas/matrix/');
    await hydrated(page, '.at-matrix');
    const bx = page.locator('.at-mx-dot[data-gp="blackstone"]');
    const dur = await bx.evaluate((e) => parseFloat(getComputedStyle(e).transitionDuration));
    expect(dur).toBeLessThan(0.01);
    await page
      .getByRole('group', { name: 'Y-Achse' })
      .getByRole('button', { name: 'Plattform' })
      .click();
    await expect(bx).toHaveAttribute('aria-label', /Plattform 95/);
    await bx.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Blackstone' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(bx).toBeFocused();
  });
});

test('data texts without dated forecasts or unsourced return figures', async ({ page }) => {
  await page.goto('gp-atlas/eqt/');
  await expect(page.locator('.at-watch')).not.toContainText('erwartet');
  await page.goto('gp-atlas/partners/');
  await expect(page.locator('.at-watch')).not.toContainText('%');
  await expect(page.locator('main')).not.toContainText('(pos,');
  await expect(page.locator('main')).not.toContainText('ECB');
});
