import { expect, test } from '@playwright/test';

test('the root redirects to the English page', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveURL(/\/gezi\/en\/$/);
});

test('the English page shows a 16 mm 田 cell drawn from the core', async ({ page }) => {
  await page.goto('en/');
  const cell = page.getByRole('img', { name: '16 mm 田字格 cell with dashed guides' });
  await expect(cell).toBeVisible();
  await expect(cell).toHaveAttribute('viewBox', '0 0 20 20');
  await expect(cell.locator('path')).toHaveCount(2);
});
