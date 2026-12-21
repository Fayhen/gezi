import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

import { LOCALE_CASES, openEditor } from './editor';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const BLOCKING = new Set(['serious', 'critical']);
const WITH_WARNINGS = '?v=1&m=composition-420-tian&mt=3&ruler=1&mb=3&hd=1&ht=Lesson';
// Pinyin automático sem a faixa (aviso com ação), um caractere ignorado e as leituras de 好 e 着.
const CALLIGRAPHY = `?v=1&m=tian-16#${new URLSearchParams({ t: '你好A着' })}`;
const SEVERAL_PAGES = '?v=1&m=composition-420-tian&pages=3';

async function blockingViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return violations
    .filter((violation) => BLOCKING.has(violation.impact ?? ''))
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      targets: violation.nodes.map((node) => node.target.join(' ')),
    }));
}

async function showErrorState(page: Page) {
  const field = page.locator('#gz-cell');
  await field.fill('45');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
}

for (const { locale, m } of LOCALE_CASES) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test.describe(`${locale}, ${colorScheme}`, () => {
      test.use({ colorScheme });

      test('desktop with every section open, a warning and an error', async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await openEditor(page, locale, WITH_WARNINGS);
        const collapsed = page.locator('.gz-section-toggle[aria-expanded="false"]');
        while ((await collapsed.count()) > 0) await collapsed.first().click();
        await showErrorState(page);
        expect(await blockingViolations(page)).toEqual([]);
      });

      test('desktop with the Caracteres section open', async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await openEditor(page, locale, CALLIGRAPHY);
        const heading = page.locator('#gz-heading-characters');
        await expect(heading).toBeVisible();
        await heading.click();
        await expect(page.locator('.gz-reading').first()).toBeVisible();
        await expect(page.locator('.gz-action-message')).toBeVisible();
        expect(await blockingViolations(page)).toEqual([]);
      });

      test('phone with the drawer open on Caracteres', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await openEditor(page, locale, CALLIGRAPHY);
        await page.getByRole('button', { name: m.panel.expand }).click();
        await page.getByRole('tab', { name: m.panel.sections.characters }).click();
        await expect(page.locator('.gz-reading').first()).toBeVisible();
        expect(await blockingViolations(page)).toEqual([]);
      });

      test('phone with the drawer open on Grid and on Page', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await openEditor(page, locale, WITH_WARNINGS);
        await page.getByRole('button', { name: m.panel.expand }).click();
        await showErrorState(page);
        expect(await blockingViolations(page)).toEqual([]);
        await page.getByRole('tab', { name: m.panel.sections.page }).click();
        expect(await blockingViolations(page)).toEqual([]);
      });

      test('desktop with the page thumbnails open', async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await openEditor(page, locale, SEVERAL_PAGES);
        const stage = page.locator('.gz-stage');
        await stage.getByRole('button', { name: m.preview.pages, exact: true }).click();
        const thumbnails = stage.getByRole('navigation', { name: m.preview.pageList });
        await thumbnails.getByRole('button').nth(1).click();
        await expect(thumbnails.locator('[aria-current="page"]')).toHaveCount(1);
        expect(await blockingViolations(page)).toEqual([]);
      });

      test('phone full-screen preview with the page thumbnails open', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await openEditor(page, locale, SEVERAL_PAGES);
        await page.getByRole('button', { name: m.preview.fullscreen }).click();
        const dialog = page.getByRole('dialog', { name: m.preview.label });
        await dialog.getByRole('button', { name: m.preview.pages, exact: true }).click();
        await expect(dialog.getByRole('navigation', { name: m.preview.pageList })).toBeVisible();
        expect(await blockingViolations(page)).toEqual([]);
      });
    });
  }
}

const SITE_PAGES = [
  'templates/',
  'tian-zi-ge-16mm/',
  'si-xian-san-ge/',
  'zuo-wen-zhi-420-tian-zi-ge/',
  'how-to-print/',
  'about/',
  'licenses/',
];
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };

for (const { locale, path } of LOCALE_CASES) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test.describe(`site pages, ${locale}, ${colorScheme}`, () => {
      test.use({ colorScheme });

      for (const [viewport, size] of Object.entries(VIEWPORTS)) {
        test(`${viewport}: gallery, three models and the text pages`, async ({ page }) => {
          await page.setViewportSize(size);
          for (const sitePage of SITE_PAGES) {
            await page.goto(`${path}${sitePage}`);
            const menu = page.locator('details[data-lang-menu]');
            await menu.evaluate((details) => {
              (details as HTMLDetailsElement).open = true;
            });
            expect(await blockingViolations(page), sitePage).toEqual([]);
          }
        });
      }
    });
  }
}
