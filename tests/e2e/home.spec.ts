import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { layout } from '../../src/core/layout';
import { resolvePreset } from '../../src/core/presets';
import { readPdf } from '../support/pdf-reader';

test('the root redirects to the English page', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveURL(/\/gezi\/en\/$/);
});

test('the English page shows the tian-16 sheet laid out by the core', async ({ page }) => {
  await page.goto('en/');
  const sheet = page.getByRole('img', { name: 'A4, 田字格 16 mm, 11 × 15 = 165 cells' });
  await expect(sheet).toBeVisible();
  await expect(sheet).toHaveAttribute('viewBox', '0 0 210 297');
  await expect(sheet.locator('path')).toHaveCount(3);
});

test('the English page downloads the tian-16 sheet as an exact A4 vector PDF', async ({ page }) => {
  await page.goto('en/');
  const downloadStarted = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PDF' }).click();
  const download = await downloadStarted;
  expect(download.suggestedFilename()).toBe('gezi-tian-16mm-a4-15x11.pdf');

  const bytes = new Uint8Array(await readFile(await download.path()));
  const [sheet] = await readPdf(bytes);
  expect(sheet?.widthPt).toBe(595.276);
  expect(sheet?.heightPt).toBe(841.89);
  const [scenePage] = layout(resolvePreset('tian-16')).pages;
  const strokes = scenePage?.items.filter((item) => item.t !== 'text') ?? [];
  expect(sheet?.paths.flatMap((path) => path.shapes)).toHaveLength(strokes.length);
});
