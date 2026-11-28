import { expect, test } from '@playwright/test';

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
