import { expect, type Page, test } from '@playwright/test';

import { messagesFor } from '@/i18n';

import { openEditor, pdfOf, sheet } from './editor';

const m = messagesFor('en');

const NIHAO_LINK = `?labs=calligraphy&v=1&m=pinyin-tian-16#${new URLSearchParams({ t: '你好世界' })}`;
const CALLIGRAPHY_ASSET = /calligraphy-runtime|pinyin-readings|model-kai|fonts\/model/;
const MODEL_SLICE = /_astro\/model-[^/]+\.woff2$/;

function recordRequests(page: Page): string[] {
  const urls: string[] = [];
  page.on('request', (request) => urls.push(request.url()));
  return urls;
}

async function modelGlyphsReady(page: Page): Promise<void> {
  await expect(sheet(page).getByText('你', { exact: true }).first()).toBeAttached();
  await page.evaluate(() => document.fonts.ready);
}

test('without the opt-in, nothing of the calligraphy mode is downloaded', async ({ page }) => {
  const urls = recordRequests(page);
  await openEditor(page, 'en', '?v=1&m=pinyin-tian-16');
  await expect(sheet(page)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(urls.filter((url) => CALLIGRAPHY_ASSET.test(url))).toEqual([]);
});

test('a calligraphy link draws models, gray copies and pinyin in the preview', async ({ page }) => {
  const urls = recordRequests(page);
  await openEditor(page, 'en', NIHAO_LINK);
  await modelGlyphsReady(page);

  for (const char of '你好世界') {
    await expect(sheet(page).getByText(char, { exact: true })).toHaveCount(2);
  }
  for (const reading of ['nǐ', 'hǎo', 'shì', 'jiè']) {
    await expect(sheet(page).getByText(reading, { exact: true })).toHaveCount(1);
  }
  expect(await page.evaluate(() => document.fonts.check('16px "Gezi Model Kai"', '你好世界'))).toBe(
    true,
  );
  const slices = urls.filter((url) => MODEL_SLICE.test(url));
  expect(slices.length).toBeGreaterThan(0);
  expect(slices.length).toBeLessThanOrEqual(2);
  expect(new URL(page.url()).hash).toBe(`#${new URLSearchParams({ t: '你好世界' })}`);
  expect(new URL(page.url()).search).not.toContain('%E4');
});

test('the PDF carries the same characters and pinyin as the preview', async ({ page }) => {
  await openEditor(page, 'en', NIHAO_LINK);
  await modelGlyphsReady(page);
  await expect(sheet(page).getByText('nǐ', { exact: true })).toBeAttached();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: m.actions.download }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('gezi-practice-tian-16mm-a4-4chars.pdf');
  const pages = await pdfOf(file);
  const texts = pages.flatMap((pdfPage) => pdfPage.texts.map((text) => text.text));
  for (const char of '你好世界') {
    expect(texts.filter((text) => text === char)).toHaveLength(2);
  }
  expect(texts).toEqual(expect.arrayContaining(['nǐ', 'hǎo', 'shì', 'jiè']));
});

test('?labs=off forgets the opt-in', async ({ page }) => {
  await openEditor(page, 'en', '?labs=calligraphy');
  expect(await page.evaluate(() => localStorage.getItem('gezi.labs'))).toBe('calligraphy');
  await openEditor(page, 'en', '?labs=off');
  expect(await page.evaluate(() => localStorage.getItem('gezi.labs'))).toBeNull();
});

test('a link that changes only the text opens the new text', async ({ page }) => {
  await openEditor(page, 'en', NIHAO_LINK);
  await modelGlyphsReady(page);
  const url = new URL(page.url());
  url.hash = new URLSearchParams({ t: '一口' }).toString();
  await page.evaluate((href) => {
    location.href = href;
  }, url.href);
  await expect(sheet(page).getByText('口', { exact: true }).first()).toBeAttached();
  await expect(sheet(page).getByText('你', { exact: true })).toHaveCount(0);
});

test('a visit without the opt-in keeps the stored text', async ({ page }) => {
  await openEditor(page, 'en', NIHAO_LINK);
  await modelGlyphsReady(page);
  await page.evaluate(() => localStorage.removeItem('gezi.labs'));
  await openEditor(page, 'en', '?v=1&m=pinyin-tian-16');
  await expect(sheet(page)).toBeVisible();
  expect(new URL(page.url()).hash).toBe('');
  await openEditor(page, 'en', '?labs=calligraphy&v=1&m=pinyin-tian-16');
  await modelGlyphsReady(page);
});
