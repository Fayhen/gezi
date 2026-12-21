import { expect, type Response, test } from '@playwright/test';

import { siteMessagesFor } from '@/i18n/site';

import { LOCALE_CASES, openEditor } from './editor';

test('interface fonts come from the site, never from Google Fonts', async ({ page, baseURL }) => {
  const fontHosts = new Set<string>();
  page.on('request', (request) => {
    if (request.resourceType() === 'font') fontHosts.add(new URL(request.url()).host);
  });
  await openEditor(page);
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('16px "Gezi Sans"'))).toBe(true);
  expect(await page.evaluate(() => document.fonts.check('16px "Gezi Kai"', '田'))).toBe(true);
  const loadedFaces = await page.evaluate(() =>
    [...document.fonts].filter((face) => face.status === 'loaded').map((face) => face.family),
  );
  expect(loadedFaces).toContain('Gezi Sans');
  // A Adobe reserva o nome "Source": a interface só carrega o corte renomeado.
  expect(loadedFaces).not.toContain('Source Sans 3');
  expect([...fontHosts]).toEqual([new URL(baseURL ?? '').host]);
  expect(
    await page.evaluate(() =>
      [...document.styleSheets].some((sheet) => sheet.href?.includes('googleapis')),
    ),
  ).toBe(false);
});

const UI_KAI_FILE = /\/ui-kai-[^/]+\.woff2$/;
const MODEL_FONT = /model-kai|fonts\/model|_astro\/model-/;

test('interface Hanzi use the Gezi Kai cut, without any model font slice', async ({ page }) => {
  const kaiResponses: Response[] = [];
  const modelRequests: string[] = [];
  page.on('response', (response) => {
    if (UI_KAI_FILE.test(response.url())) kaiResponses.push(response);
    if (MODEL_FONT.test(response.url())) modelRequests.push(response.url());
  });
  await openEditor(page);
  await page.evaluate(() => document.fonts.ready);
  const loadedFaces = await page.evaluate(() =>
    [...document.fonts].filter((face) => face.status === 'loaded').map((face) => face.family),
  );
  expect(loadedFaces).toContain('Gezi Kai');
  expect(loadedFaces).not.toContain('LXGW WenKai');
  expect(modelRequests).toEqual([]);
  expect(kaiResponses.length).toBeGreaterThan(0);
  const bodies = await Promise.all(kaiResponses.map((response) => response.body()));
  expect(bodies.reduce((sum, body) => sum + body.length, 0)).toBeLessThan(20 * 1024);
});

const HEADER_HANZI = '姓名日期班级';

test('header Hanzi in the preview use Noto Sans SC, loaded only with a header', async ({
  page,
}) => {
  const notoRequests: string[] = [];
  const cssRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('noto-sans-sc')) notoRequests.push(request.url());
    if (request.url().includes('preview-cjk')) cssRequests.push(request.url());
  });
  await openEditor(page);
  await page.evaluate(() => document.fonts.ready);
  expect(notoRequests).toEqual([]);
  expect(cssRequests).toEqual([]);
  await expect(page.locator('link[href*="preview-cjk"]')).toHaveCount(0);

  await openEditor(page, 'en', '?v=1&hd=1&hl=zh');
  await expect.poll(() => cssRequests.length).toBe(1);
  await expect
    .poll(() =>
      page.evaluate((text) => document.fonts.check('16px "Noto Sans SC"', text), HEADER_HANZI),
    )
    .toBe(true);
  await page.evaluate((text) => document.fonts.load('16px "Noto Sans SC"', text), HEADER_HANZI);
  const loaded = await page.evaluate(() =>
    [...document.fonts]
      .filter((face) => face.family.includes('Noto Sans SC') && face.status === 'loaded')
      .map((face) => face.family),
  );
  expect(loaded.length).toBeGreaterThan(0);
  expect(loaded.length).toBeLessThanOrEqual(HEADER_HANZI.length);
});

for (const { locale, path } of LOCALE_CASES) {
  test(`the licenses page serves the font license with every copyright notice (${locale})`, async ({
    page,
    request,
  }) => {
    const l = siteMessagesFor(locale).licenses;
    await page.goto(`${path}licenses/`);
    const href = await page
      .getByText(l.fonts.intro)
      .getByRole('link', { name: l.licenseLink })
      .getAttribute('href');
    expect(href).toMatch(/\/fonts\/OFL\.txt$/);
    const response = await request.get(href ?? '');
    expect(response.status()).toBe(200);
    const text = await response.text();
    expect(text).toContain('SIL OPEN FONT LICENSE Version 1.1');
    expect(text).toContain("Reserved Font Name '霞鹜'");
  });
}
