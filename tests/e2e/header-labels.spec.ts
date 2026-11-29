import { expect, type Page, test } from '@playwright/test';
import type { Locale } from '../../src/i18n';
import { LOCALE_CASES, openEditor } from './editor';

async function openHeaderSection(page: Page, locale: Locale) {
  const { m } = LOCALE_CASES.find((entry) => entry.locale === locale) ?? LOCALE_CASES[0];
  await openEditor(page, locale);
  await page.getByRole('button', { name: m.panel.sections.header }).click();
  return page.getByRole('group', { name: m.header.labels });
}

test('offers the label language outside Chinese', async ({ page }) => {
  await expect(await openHeaderSection(page, 'en')).toBeVisible();
});

test('hides the label language in Chinese, where every choice gives the same labels', async ({
  page,
}) => {
  await expect(await openHeaderSection(page, 'zh-Hans')).toHaveCount(0);
});
