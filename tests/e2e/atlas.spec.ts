import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
} from './fixtures';
import { isPhone } from './device';

/** Houses in data order (the pager follows it); 11 from the input, more with D-10. */
const GPS = (
  JSON.parse(readFileSync(join(process.cwd(), 'src/data/gp/gp-atlas.json'), 'utf8')) as {
    gps: Array<{ id: string }>;
  }
).gps;

test.describe('GP-Atlas gallery', () => {
  test('filters, sorts and shows the size comparison', async ({ page }, info) => {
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
    // cards come first: on phones the first card is on the first screen
    const firstTop = (await cards.first().boundingBox())!.y;
    expect(firstTop).toBeLessThan(isPhone(info.project.name) ? 760 : 700);
    // richer cards: size ruler with rank, anchor deals with their years
    await expect(cards.first().locator('.at-card-rank')).toContainText('Rang 1 von');
    await expect(cards.first().locator('.at-card-deals')).toContainText(/Ankerdeals? · \d{4}/);
    // on phones the filter groups fold away behind one button
    const toggle = page.locator('.at-filter-toggle');
    if (await toggle.isVisible()) {
      await expect(page.locator('#at-filter-groups')).toBeHidden();
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    }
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
    // stronger head: facts strip and AuM ruler; deals as a time graphic from 760 px
    await expect(page.locator('.at-facts')).toContainText('Gegründet');
    await expect(page.locator('.at-ruler')).toHaveAttribute('aria-label', /Rang 1 von \d+/);
    const tlg = page.locator('.at-tlg');
    if ((page.viewportSize()?.width ?? 0) >= 760) {
      await expect(tlg).toBeVisible();
      await expect(tlg).toHaveAttribute('aria-label', /^5 Ankerdeals auf der Zeitachse: /);
      await expect(tlg.locator('.at-tlg-name')).toHaveCount(5);
    } else {
      await expect(tlg).toBeHidden();
    }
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
    // no comparable AuM: plain words, never the big number style
    await expect(page.locator('.at-kpi-none')).toHaveText('keine vergleichbare AuM-Zahl');
    await expect(page.locator('.at-kpi-value')).toHaveCount(0);
    await expectNoHorizontalScroll(page);
    await expectNoA11yViolations(page);
  });
});

/** Picks an axis with the chips (≥ 760 px) or the compact select (phones). */
async function chooseAxis(page: Page, which: 'X' | 'Y', name: string) {
  const group = page.getByRole('group', { name: `${which}-Achse` });
  if (await group.isVisible()) await group.getByRole('button', { name, exact: true }).click();
  else await page.getByRole('combobox', { name: `${which}-Achse` }).selectOption({ label: name });
}

test.describe('GP-Atlas matrix', () => {
  test('switches axes and opens the side sheet', async ({ page }) => {
    await page.goto('gp-atlas/matrix/');
    await expect(page.locator('[data-estimate-note]').first()).toBeVisible();
    await hydrated(page, '.at-matrix');
    const dots = page.locator('.at-mx-dot');
    await expect(dots).toHaveCount(GPS.length);
    expect(GPS.length).toBeGreaterThanOrEqual(11);
    const n = GPS.length;
    const bx = page.locator('.at-mx-dot[data-gp="blackstone"]');
    await expect(bx).toHaveAttribute('aria-label', /Grösse 92, Fokus 18/);
    // size and ownership are part of the name: AuM with its date, listed or partner-owned
    await expect(bx).toHaveAttribute('aria-label', /kotiert, Total AuM USD\s1’368\sMrd\.\s\(Stand/);
    await expect(page.locator('.at-mx-dot[data-gp="permira"]')).toHaveAttribute(
      'aria-label',
      /partnergehalten, keine vergleichbare AuM-Zahl/,
    );
    await expect(page.locator('.at-mx-legend')).toContainText('eigene Einschätzung');

    await chooseAxis(page, 'X', 'Eigentum');
    await expect(bx).toHaveAttribute('aria-label', /Eigentum 96, Fokus 18/);
    // picking the y axis for x swaps them
    await chooseAxis(page, 'X', 'Fokus');
    await expect(bx).toHaveAttribute('aria-label', /Fokus 18, Eigentum 96/);
    await expect(page.locator('.at-mx-why')).toContainText('Partnergehalten');

    // keyboard order: left to right
    const xs = await dots.evaluateAll((els) =>
      els.map((e) => parseFloat((e as HTMLElement).style.left)),
    );
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
    // every label is shown (never hidden) and the quadrants count every house once
    await expect(page.locator('.at-mx-label')).toHaveCount(n);
    const counts = await page
      .locator('.at-mx-quad-n')
      .evaluateAll((els) => els.reduce((s, e) => s + Number(e.textContent), 0));
    expect(counts).toBe(n);
    await expect(page.locator('.at-mx-quad-house')).toHaveCount(n);

    // keyboard: Enter on a bubble opens the sheet, Esc gives focus back
    await bx.focus();
    await page.keyboard.press('Enter');
    const sheet = page.getByRole('dialog', { name: 'Blackstone' });
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText('Think Blackstone');
    await expect(page.getByRole('button', { name: 'Schliessen' })).toBeFocused();
    await expect(sheet.locator('.at-sheet-mini')).toHaveAttribute('aria-label', /Fokus 18/);
    await expectNoA11yViolations(page);
    // browse without closing: the next house in reading order
    await sheet.getByRole('button', { name: /^Nächstes Haus: / }).click();
    await expect(page.locator('#at-sheet-title')).not.toHaveText('Blackstone');
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog.at-sheet')).toBeHidden();
    await expect(bx).toBeFocused();

    // a click on the label opens too; Tab stays in the sheet, the close button closes
    await page.locator('.at-mx-label', { hasText: /^(Blackstone|BX)$/ }).click();
    await expect(sheet).toBeVisible();
    for (let i = 0; i < 25; i++) await page.keyboard.press('Tab');
    const inside = await page.evaluate(() => !!document.activeElement?.closest('dialog'));
    expect(inside).toBe(true);
    await expect(sheet.getByRole('link', { name: /^Vergleichen mit / })).toHaveAttribute(
      'href',
      /vergleich\/\?a=blackstone&b=/,
    );
    await page.getByRole('button', { name: 'Schliessen' }).click();
    await expect(sheet).toBeHidden();

    // the quadrant summary opens the sheet as well
    await page.locator('.at-mx-quad-house', { hasText: 'KKR' }).click();
    await expect(page.getByRole('dialog', { name: 'KKR' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.at-mx-quad-house', { hasText: 'KKR' })).toBeFocused();

    await page.getByText('Positionen als Tabelle').click();
    await expect(page.locator('.at-mx-table table')).toContainText('Blackstone');
    await expectNoHorizontalScroll(page);
    await expectNoA11yViolations(page);
  });

  test('nearest-dot hit testing: every bubble answers 10 px off its centre', async ({ page }) => {
    await page.goto('gp-atlas/matrix/');
    await hydrated(page, '.at-matrix');
    // plot top under the sticky header
    await page.evaluate(() =>
      window.scrollBy(0, document.querySelector('.at-mx-plot')!.getBoundingClientRect().top - 90),
    );
    const ids = await page
      .locator('.at-mx-dot')
      .evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.gp!));
    for (const id of ids) {
      const box = (await page.locator(`.at-mx-dot[data-gp="${id}"]`).boundingBox())!;
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      // aim 10 px off the centre, away from the closest neighbour
      const off = await page.evaluate(
        ([me, x, y]) => {
          let best = { dx: 0, dy: 0, d: Infinity };
          for (const el of document.querySelectorAll<HTMLElement>('.at-mx-dot')) {
            if (el.dataset.gp === me) continue;
            const r = el.getBoundingClientRect();
            const dx = r.left + r.width / 2 - (x as number);
            const dy = r.top + r.height / 2 - (y as number);
            const d = Math.hypot(dx, dy);
            if (d < best.d) best = { dx, dy, d };
          }
          return { x: (-best.dx / best.d) * 10, y: (-best.dy / best.d) * 10 };
        },
        [id, cx, cy] as const,
      );
      await page.mouse.click(cx + off.x, cy + off.y);
      const sheet = page.locator('dialog.at-sheet');
      await expect(sheet).toBeVisible();
      await expect(page.locator(`.at-mx-dot[data-gp="${id}"]`)).toHaveClass(/is-open/);
      await page.keyboard.press('Escape');
      await expect(sheet).toBeHidden();
    }
  });

  test('hover card with cue and AuM, bubbles glide on an axis switch', async ({ page }, info) => {
    test.skip(isPhone(info.project.name), 'hover needs a fine pointer');
    await page.goto('gp-atlas/matrix/');
    await hydrated(page, '.at-matrix');
    await page.evaluate(() =>
      window.scrollBy(0, document.querySelector('.at-mx-plot')!.getBoundingClientRect().top - 90),
    );
    const kkr = page.locator('.at-mx-dot[data-gp="kkr"]');
    const box = (await kkr.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2 + 3, box.y + box.height / 2);
    const peek = page.locator('.at-mx-peek');
    await expect(peek).toBeVisible();
    await expect(peek).toContainText('KKR');
    await expect(peek).toContainText(/USD\s\d.*\sMrd\./);
    await expect(peek).toContainText('Stand');
    const plot = (await page.locator('.at-mx-plot').boundingBox())!;
    const pb = (await peek.boundingBox())!;
    expect(pb.x).toBeGreaterThanOrEqual(plot.x - 1);
    expect(pb.x + pb.width).toBeLessThanOrEqual(plot.x + plot.width + 1);
    await page.mouse.move(plot.x + 2, plot.y + plot.height + 200);
    await expect(peek).toHaveCount(0);

    // keyboard focus shows the card as well
    await kkr.focus();
    await expect(peek).toContainText('KKR');
    await kkr.blur();

    // the spring: shortly after the switch the bubbles are between start and end
    const before = await page
      .locator('.at-mx-dot')
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().left));
    await page
      .getByRole('group', { name: 'X-Achse' })
      .getByRole('button', { name: 'Plattform' })
      .click();
    await page.waitForTimeout(60);
    const running = await page.evaluate(
      () => document.getAnimations().filter((a) => a.playState === 'running').length,
    );
    expect(running).toBeGreaterThan(5);
    await page.waitForTimeout(1100);
    const after = await page
      .locator('.at-mx-dot')
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().left));
    expect(after).not.toEqual(before);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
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

    // let the rows settle (the spring overshoots briefly) before aiming at one cell
    await page.waitForFunction(() =>
      document.getAnimations().every((a) => a.playState !== 'running'),
    );
    const cell = page.getByRole('button', { name: /^Blackstone, Consumer: Core Edge/ });
    await cell.click();
    await expect(cell).toHaveAttribute('aria-expanded', 'true');
    const detail = page.locator('.at-heat-detail');
    await expect(detail).toContainText('Hilton, Merlin Entertainments');
    // with a fine pointer the evidence shows on hover, row and column are highlighted
    if (!page.viewportSize() || page.viewportSize()!.width >= 1000) {
      const other = page.getByRole('button', { name: /^Blackstone, Software/ });
      await other.hover();
      const pop = page.locator('.at-heat-pop');
      await expect(pop).toBeVisible();
      await expect(pop).toContainText('Blackstone');
      await expect(pop).toContainText('Software');
      await expect(page.locator('.at-heat thead th.is-cross')).toContainText('Software');
      await expect(page.locator('.at-heat tbody tr.is-cross')).toContainText('Blackstone');
    }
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
    await chooseAxis(page, 'Y', 'Plattform');
    await expect(bx).toHaveAttribute('aria-label', /Plattform 95/);
    // no glide at all: no FLIP animation and nothing longer than the global 0.01 ms floor
    const moving = await page.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => a.id === 'dp-flip' || Number(a.effect?.getComputedTiming().duration) > 1)
        .map((a) => (a.effect as KeyframeEffect | null)?.target?.className ?? a.id),
    );
    expect(moving).toEqual([]);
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
