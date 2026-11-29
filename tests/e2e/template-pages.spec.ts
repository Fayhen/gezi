import { expect, type Page, test } from '@playwright/test';
import { PRESETS } from '../../src/core/presets';
import { LOCALE_PATHS, LOCALES } from '../../src/i18n';
import { siteMessagesFor } from '../../src/i18n/site';
import { readPdf } from '../support/pdf-reader';

const PAGE_SIZE_PT = { A4: [595.276, 841.89], Letter: [612, 792] } as const;

async function expectPdf(page: Page, href: string | null, paper: keyof typeof PAGE_SIZE_PT) {
  expect(href, `${paper} link`).toBeTruthy();
  const response = await page.request.get(new URL(href ?? '', page.url()).href);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/pdf');
  const bytes = new Uint8Array(await response.body());
  expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
  const [first] = await readPdf(bytes);
  const [width, height] = PAGE_SIZE_PT[paper];
  expect(first?.widthPt).toBeCloseTo(width, 2);
  expect(first?.heightPt).toBeCloseTo(height, 2);
}

test.describe('model pages without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const locale of LOCALES) {
    test(`every preset has a page in ${locale} with A4 and Letter PDFs`, async ({ page }) => {
      const t = siteMessagesFor(locale).template;
      for (const preset of PRESETS) {
        const response = await page.goto(`${LOCALE_PATHS[locale]}/${preset.slug}/`);
        expect(response?.status(), preset.slug).toBe(200);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page.locator('astro-island')).toHaveCount(0);
        await expect(page.locator('.gz-hero svg[role="img"]')).toHaveCount(1);
        const a4 = page.getByRole('link', { name: t.downloadA4, exact: true });
        const letter = page.getByRole('link', { name: t.downloadLetter, exact: true });
        await expectPdf(page, await a4.getAttribute('href'), 'A4');
        await expectPdf(page, await letter.getAttribute('href'), 'Letter');
      }
    });
  }

  test('the language menu leads to the same model in another language', async ({ page }) => {
    await page.goto('pt-br/tian-zi-ge-16mm/');
    await page.locator('summary', { hasText: 'Português (Brasil)' }).click();
    await page.getByRole('link', { name: '简体中文' }).click();
    await expect(page).toHaveURL(/\/gezi\/zh\/tian-zi-ge-16mm\/$/);
  });
});

test('a model page loads no script beyond the header one', async ({ page }) => {
  await page.goto('en/tian-zi-ge-16mm/');
  await expect(page.locator('astro-island')).toHaveCount(0);
  const scripts = await page.locator('script[src], script[type="module"]').count();
  expect(scripts).toBeLessThanOrEqual(1);
});

test('the other colours link to their own PDFs', async ({ page }) => {
  await page.goto('en/tian-zi-ge-16mm/');
  const links = page.locator('.gz-other-colors a');
  await expect(links).toHaveCount(6);
  const hrefs = await links.evaluateAll((anchors) => anchors.map((a) => a.getAttribute('href')));
  expect(new Set(hrefs).size).toBe(6);
  for (const style of ['green', 'black', 'blue']) {
    expect(hrefs.filter((href) => href?.includes(`/${style}/`))).toHaveLength(2);
  }
});

test.describe('gallery', () => {
  const s = siteMessagesFor('en');

  test('shows every preset with a thumbnail drawn by the renderer', async ({ page }) => {
    await page.goto('en/templates/');
    const cards = page.locator('.gz-card');
    await expect(cards).toHaveCount(PRESETS.length);
    await expect(page.locator('.gz-card .gz-card-sheet svg')).toHaveCount(PRESETS.length);
    await expect(page.locator('.gz-card img')).toHaveCount(0);
  });

  test('filters by grid type and announces the count', async ({ page }) => {
    await page.goto('en/templates/');
    await page.getByRole('button', { name: '田字格' }).click();
    await expect(page.locator('.gz-cards > li:visible')).toHaveCount(3);
    await expect(page.getByRole('status')).toHaveText('3 templates');
    await page.getByRole('button', { name: s.gallery.all }).click();
    await expect(page.locator('.gz-cards > li:visible')).toHaveCount(PRESETS.length);
  });

  test('switches every download to Letter', async ({ page }) => {
    await page.goto('en/templates/');
    await page.getByRole('radio', { name: 'Letter' }).check();
    const downloads = page.locator('.gz-card-download:visible');
    await expect(downloads).toHaveCount(PRESETS.length);
    const hrefs = await downloads.evaluateAll((anchors) =>
      anchors.map((a) => a.getAttribute('href')),
    );
    expect(hrefs.every((href) => href?.includes('-letter'))).toBe(true);
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('lists every card with an A4 download and hides the controls', async ({ page }) => {
      await page.goto('en/templates/');
      await expect(page.locator('.gz-cards > li:visible')).toHaveCount(PRESETS.length);
      await expect(page.locator('[data-gallery-filter]')).toBeHidden();
      const hrefs = await page
        .locator('.gz-card-download:visible')
        .evaluateAll((anchors) => anchors.map((a) => a.getAttribute('href')));
      expect(hrefs).toHaveLength(PRESETS.length);
      expect(hrefs.every((href) => href?.includes('-a4'))).toBe(true);
    });
  });
});

test('pages reflow at 320 px without horizontal scrolling (WCAG 1.4.10)', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of ['en/', 'pt-br/templates/', 'zh/tian-zi-ge-16mm/', 'pt-br/how-to-print/']) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(320);
  }
});
