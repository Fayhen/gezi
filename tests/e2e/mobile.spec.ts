import { expect, test } from '@playwright/test';

import { messagesFor } from '@/i18n';

import { openEditor, pageStepper } from './editor';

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

test('the full-screen preview keeps the zoom on top and the pages at the bottom', async ({
  page,
}) => {
  await openEditor(page, 'en', '?v=1&m=composition-420-tian&pages=2');
  await expect(pageStepper(page.locator('.gz-stage'), m).group).toBeHidden();
  await page.getByRole('button', { name: m.preview.fullscreen }).click();
  const dialog = page.getByRole('dialog', { name: m.preview.label });
  await expect(dialog.getByRole('group', { name: m.preview.rulersGroup })).toHaveCount(0);
  const { group, count, next } = pageStepper(dialog, m);
  const zoom = await dialog.getByRole('group', { name: m.preview.zoom }).boundingBox();
  const close = await dialog.getByRole('button', { name: m.preview.closeFullscreen }).boundingBox();
  const pages = await group.boundingBox();
  expect(close?.y).toBeLessThan((zoom?.y ?? 0) + (zoom?.height ?? 0));
  expect(pages?.y).toBeGreaterThan(844 / 2);

  await next.click();
  await expect(count).toHaveText('2 of 2');
  await count.click();
  const thumbnails = dialog.getByRole('navigation', { name: m.preview.pageList });
  await expect(thumbnails).toBeInViewport();
  const strip = await thumbnails.boundingBox();
  const sheet = await dialog.locator('.gz-sheet-main').boundingBox();
  expect((strip?.y ?? 0) + (strip?.height ?? 0)).toBeLessThanOrEqual(pages?.y ?? 0);
  expect((sheet?.y ?? 0) + (sheet?.height ?? 0)).toBeLessThanOrEqual(strip?.y ?? 0);
  await thumbnails.getByRole('button', { name: 'Page 1', exact: true }).click();
  await expect(count).toHaveText('1 of 2');
});

test('the page picked in full screen stays when it closes and opens again', async ({ page }) => {
  await openEditor(page, 'en', '?v=1&m=composition-420-tian&pages=3');
  const openFullscreen = page.getByRole('button', { name: m.preview.fullscreen });
  const dialog = page.getByRole('dialog', { name: m.preview.label });
  await openFullscreen.click();
  const { count, next } = pageStepper(dialog, m);
  await next.click();
  await next.click();
  await expect(count).toHaveText('3 of 3');

  await dialog.getByRole('button', { name: m.preview.closeFullscreen }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('.gz-stage .gz-page-info-short')).toHaveText('3 of 3');

  await openFullscreen.click();
  await expect(count).toHaveText('3 of 3');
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

test('the drawer has eight tabs, with Characters after Template', async ({ page }) => {
  await openEditor(page);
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

test('at 320 px the full-screen toolbar keeps every label on one line', async ({ page }) => {
  const zh = messagesFor('zh-Hans');
  await page.setViewportSize({ width: 320, height: 640 });
  await openEditor(page, 'zh-Hans', '?v=1&m=composition-420-tian&pages=3');
  await page.getByRole('button', { name: zh.preview.fullscreen }).click();
  const dialog = page.getByRole('dialog', { name: zh.preview.label });
  const fit = dialog.getByRole('button', { name: zh.preview.fit, exact: true });
  const lines = await fit.evaluate((button) => {
    const range = document.createRange();
    range.selectNodeContents(button);
    return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
  });
  expect(lines).toBe(1);

  const zoom = await dialog.getByRole('group', { name: zh.preview.zoom }).boundingBox();
  const close = await dialog
    .getByRole('button', { name: zh.preview.closeFullscreen })
    .boundingBox();
  if (!zoom || !close) throw new Error('toolbar not laid out');
  const overlaps =
    close.x < zoom.x + zoom.width &&
    zoom.x < close.x + close.width &&
    close.y < zoom.y + zoom.height &&
    zoom.y < close.y + close.height;
  expect(overlaps).toBe(false);
  expect(close.x + close.width).toBeLessThanOrEqual(320);
});
