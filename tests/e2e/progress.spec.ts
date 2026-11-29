import { expect, test } from '@playwright/test';
import { messagesFor } from '../../src/i18n';
import { openEditor } from './editor';

const m = messagesFor('en');
const SLOW_MS = 800;

test('a slow PDF shows progress, then downloads', async ({ page }) => {
  await page.route('**/fonts/slices.json', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, SLOW_MS));
    await route.continue();
  });
  await openEditor(
    page,
    'en',
    '?v=1&m=composition-420-tian&hd=1&ht=%E6%B1%89%E5%AD%97%E7%BB%83%E4%B9%A0',
  );
  const downloadStarted = page.waitForEvent('download');
  await page.getByRole('button', { name: m.actions.download }).click();
  await expect(page.getByRole('progressbar', { name: m.actions.progress })).toBeVisible();
  const download = await downloadStarted;
  expect(download.suggestedFilename()).toBe('gezi-tian-9mm-a4-20x20.pdf');
  await expect(page.getByRole('progressbar')).toBeHidden();
});

test('a fast PDF never flashes the progress bar', async ({ page }) => {
  await openEditor(page);
  let sawProgress = false;
  page.on('console', () => {});
  await page.exposeFunction('markProgress', () => {
    sawProgress = true;
  });
  await page.evaluate(() => {
    new MutationObserver(() => {
      if (document.querySelector('[role="progressbar"]'))
        (window as unknown as { markProgress: () => void }).markProgress();
    }).observe(document.body, { childList: true, subtree: true });
  });
  const downloadStarted = page.waitForEvent('download');
  await page.getByRole('button', { name: m.actions.download }).click();
  await downloadStarted;
  expect(sawProgress).toBe(false);
});
