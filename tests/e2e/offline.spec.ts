import { expect, test } from '@playwright/test';

import { messagesFor } from '@/i18n';

import { openEditor, pdfOf, sheet } from './editor';

const m = messagesFor('en');
const HEADER_HANZI = '姓名日期班级';

test.use({ serviceWorkers: 'allow' });

test('the editor works offline after the first visit', async ({ page, context }) => {
  await openEditor(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
  // A primeira visita baixa as fontes antes de o service worker controlar a página: sem o
  // pré-cache, só as que alguma página pediu depois chegam ao cache.
  const precache = await page.evaluate(async () => {
    const source = await (await fetch(navigator.serviceWorker.controller?.scriptURL ?? '')).text();
    const kaiFaces = [...document.fonts].filter((face) => face.family === 'Gezi Kai').length;
    return { source, kaiFaces };
  });
  expect(precache.source.match(/\/gezi-sans-latin(-ext)?-\d+-normal\.[^"]+\.woff2/g)).toHaveLength(
    8,
  );
  expect(precache.source.match(/\/ui-kai-\d+\.[^"]+\.woff2/g)).toHaveLength(precache.kaiFaces);

  await context.setOffline(true);
  await openEditor(page, 'en', '?v=1&m=tian-16');
  await expect(page.getByRole('img', { name: /16 mm/ })).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: m.actions.download }).click();
  const [first] = await pdfOf(await download);
  expect(first?.widthPt).toBeCloseTo(595.276, 2);
});

test('calligraphy works offline after it was opened once', async ({ page, context }) => {
  const link = `?v=1&m=pinyin-tian-16#${new URLSearchParams({ t: '你好' })}`;
  await openEditor(page, 'en', link);
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
  await expect(sheet(page).getByText('nǐ', { exact: true })).toBeAttached();
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const urls = await Promise.all(
          (await caches.keys()).map(async (name) =>
            (await (await caches.open(name)).keys()).map((request) => request.url),
          ),
        );
        return urls.flat().filter((url) => /calligraphy-section|pinyin-readings|model-/.test(url))
          .length;
      }),
    )
    .toBeGreaterThanOrEqual(4);
  const online = page.waitForEvent('download');
  await page.getByRole('button', { name: m.actions.download }).click();
  await online;

  await context.setOffline(true);
  await openEditor(page, 'en', link);
  await expect(sheet(page).getByText('nǐ', { exact: true })).toBeAttached();
  await expect
    .poll(() =>
      page.evaluate(async () => {
        await document.fonts.load('16px "Gezi Model Kai"', '你好');
        return document.fonts.check('16px "Gezi Model Kai"', '你好');
      }),
    )
    .toBe(true);

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: m.actions.download }).click();
  const pages = await pdfOf(await download);
  const texts = pages.flatMap((pdfPage) => pdfPage.texts.map((text) => text.text));
  expect(texts).toEqual(expect.arrayContaining(['你', '好', 'nǐ', 'hǎo']));
});

test('the header Hanzi keep Noto Sans SC offline after a visit with a header', async ({
  page,
  context,
}) => {
  const link = '?v=1&hd=1&hl=zh';
  await openEditor(page, 'en', link);
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
  await page.evaluate((text) => document.fonts.load('16px "Noto Sans SC"', text), HEADER_HANZI);
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const urls = await Promise.all(
          (await caches.keys()).map(async (name) =>
            (await (await caches.open(name)).keys()).map((request) => request.url),
          ),
        );
        const cached = urls.flat();
        return (
          cached.some((url) => url.includes('preview-cjk')) &&
          cached.some((url) => url.includes('noto-sans-sc'))
        );
      }),
    )
    .toBe(true);

  await context.setOffline(true);
  await openEditor(page, 'en', link);
  await expect
    .poll(() =>
      page.evaluate(async (text) => {
        await document.fonts.load('16px "Noto Sans SC"', text);
        return [...document.fonts].some(
          (face) => face.family.includes('Noto Sans SC') && face.status === 'loaded',
        );
      }, HEADER_HANZI),
    )
    .toBe(true);
});

test('the web app manifest names the app and its icons', async ({ request }) => {
  const manifest = await (await request.get('manifest.webmanifest')).json();
  expect(manifest).toMatchObject({
    short_name: 'Gézi',
    start_url: '/gezi/',
    display: 'standalone',
  });
  for (const icon of manifest.icons) {
    const response = await request.get(icon.src.replace('/gezi/', ''));
    expect(response.status(), icon.src).toBe(200);
  }
});
