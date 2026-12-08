import { expect, test } from '@playwright/test';

import { messagesFor } from '@/i18n';

import { openEditor } from './editor';

const m = messagesFor('en');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

test('the full-screen preview zooms so the guides stay readable', async ({ page }) => {
  await openEditor(page);
  await page.getByRole('button', { name: m.preview.fullscreen }).click();
  const dialog = page.getByRole('dialog', { name: m.preview.label });
  await expect(dialog).toBeVisible();
  const sheet = dialog.locator('.gz-sheet-main');
  const fitted = (await sheet.boundingBox())?.width ?? 0;
  expect(fitted).toBeGreaterThan(0);

  while (Number.parseInt((await dialog.locator('.gz-zoom-level').textContent()) ?? '0', 10) < 200) {
    await dialog.getByRole('button', { name: m.preview.zoomIn }).click();
  }
  const zoomed = (await sheet.boundingBox())?.width ?? 0;
  expect(zoomed).toBeGreaterThanOrEqual(fitted * 2);

  await dialog.getByRole('button', { name: m.preview.closeFullscreen }).click();
  await expect(dialog).toBeHidden();
});

test('the drawer tabs follow the arrow keys and Download stays in view', async ({ page }) => {
  await openEditor(page);
  await expect(page.getByRole('button', { name: m.actions.download })).toBeInViewport();
  const grid = page.getByRole('tab', { name: m.panel.sections.grid });
  await expect(grid).toHaveAttribute('aria-selected', 'true');
  await grid.focus();
  await page.keyboard.press('ArrowRight');
  const lines = page.getByRole('tab', { name: m.panel.sections.lines });
  await expect(lines).toBeFocused();
  await expect(lines).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: m.panel.sections.lines })).toBeVisible();
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: m.panel.sections.advanced })).toBeFocused();
});

test('with the calligraphy opt-in, the drawer gains an eighth tab after Template', async ({
  page,
}) => {
  await openEditor(page, 'en', '?labs=calligraphy');
  const tabs = page.getByRole('tab');
  await expect(tabs).toHaveCount(8);
  await expect(tabs.nth(1)).toHaveText(m.panel.sections.characters);
  const template = page.getByRole('tab', { name: m.panel.sections.model });
  await template.click();
  await page.keyboard.press('ArrowRight');
  const characters = page.getByRole('tab', { name: m.panel.sections.characters });
  await expect(characters).toBeFocused();
  await expect(characters).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('switch', { name: m.calligraphy.fill })).toBeVisible();
});

test('without the opt-in, the drawer keeps seven tabs', async ({ page }) => {
  await openEditor(page);
  await expect(page.getByRole('tab', { name: m.panel.sections.grid })).toBeVisible();
  await expect(page.getByRole('tab')).toHaveCount(7);
});
