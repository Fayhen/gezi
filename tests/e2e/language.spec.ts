import { expect, test } from '@playwright/test';

for (const [locale, path] of [
  ['pt-BR', 'pt-br'],
  ['zh-CN', 'zh'],
  ['de-DE', 'en'],
] as const) {
  test.describe(`browser in ${locale}`, () => {
    test.use({ locale });

    test(`the root opens /${path}/`, async ({ page }) => {
      await page.goto('./');
      await expect(page).toHaveURL(new RegExp(`/gezi/${path}/`));
    });
  });
}

test.describe('a saved choice', () => {
  test.use({ locale: 'pt-BR' });

  test('wins over the browser language and keeps the sheet', async ({ page }) => {
    await page.goto('pt-br/?v=1&m=tian-16');
    await page.getByRole('button', { name: 'Idioma: Português (Brasil)' }).click();
    await page.getByRole('link', { name: '简体中文' }).click();
    await expect(page).toHaveURL(/\/gezi\/zh\/\?v=1&m=tian-16/);
    await page.goto('./');
    await expect(page).toHaveURL(/\/gezi\/zh\//);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, locale: 'pt-BR' });

  test('the root falls back to English', async ({ page }) => {
    await page.goto('./');
    await expect(page).toHaveURL(/\/gezi\/en\/$/);
  });
});
