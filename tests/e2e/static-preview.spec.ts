import { expect, test } from '@playwright/test';
import { messagesFor } from '../../src/i18n';

const m = messagesFor('en');

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the built HTML already shows the sheet with its description', async ({ page }) => {
    await page.goto('en/');
    const sheet = page.getByRole('img', { name: 'A4, 田字格 9 mm, 20 × 21 = 420 cells' });
    await expect(sheet).toBeVisible();
    await expect(sheet).toHaveAttribute('viewBox', '0 0 210 297');
    await expect(page.getByRole('button', { name: m.actions.download })).toBeVisible();
    await expect(page.locator('.gz-noscript')).toHaveText(m.noscript);
    await expect(page.locator('.gz-noscript')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: m.meta.title })).toBeAttached();
  });
});

test('only the editor is hydrated', async ({ page }) => {
  await page.goto('en/');
  await expect(page.locator('astro-island')).toHaveCount(1);
});
