import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { expect, type Page, test } from '@playwright/test';

import { messagesFor } from '@/i18n';
import { siteMessagesFor } from '@/i18n/site';

import { LOCALE_CASES, openEditor, pdfOf, sheet } from './editor';

const m = messagesFor('en');
const STROKE_LINK = `?v=1&m=pinyin-tian-16#${new URLSearchParams({ t: '你好你', so: '1' })}`;
// 你 tem 7 traços e 好 tem 6: um caminho por traço em cada quadro (1 + 2 + … + n), e 你 aparece
// duas vezes no texto.
const NI_PATHS = (7 * 8) / 2;
const HAO_PATHS = (6 * 7) / 2;
const NIHAO_STROKE_PATHS = 2 * NI_PATHS + HAO_PATHS;

function strokeFiles(requests: string[]): string[] {
  return requests
    .filter((url) => url.includes('/data/strokes/'))
    .map((url) => decodeURIComponent(new URL(url).pathname.split('/').at(-1) ?? ''));
}

function watchRequests(page: Page): string[] {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  return requests;
}

function cachedStrokeFiles(page: Page): Promise<number> {
  return page.evaluate(async () => {
    let count = 0;
    for (const name of await caches.keys()) {
      const requests = await (await caches.open(name)).keys();
      count += requests.filter((request) => request.url.includes('/data/strokes/')).length;
    }
    return count;
  });
}

async function openCharacters(page: Page): Promise<void> {
  const heading = page.locator('#gz-heading-characters');
  await expect(heading).toBeVisible();
  if ((await heading.getAttribute('aria-expanded')) === 'false') await heading.click();
}

function strokePaths(page: Page) {
  return sheet(page).locator('path[fill]:not([fill="none"])');
}

test('stroke order fetches only the characters of the sheet, from the site itself', async ({
  page,
  baseURL,
}) => {
  const requests = watchRequests(page);
  await openEditor(page, 'en', STROKE_LINK);
  await expect(strokePaths(page)).toHaveCount(NIHAO_STROKE_PATHS);

  expect([...new Set(strokeFiles(requests))].sort()).toEqual(['index.json', '你.json', '好.json']);
  const origin = new URL(baseURL ?? '').origin;
  expect(requests.filter((url) => !url.startsWith(origin) && !url.startsWith('data:'))).toEqual([]);

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: m.actions.download }).click();
  const [first] = await pdfOf(await download);
  expect(first?.fills).toHaveLength(NIHAO_STROKE_PATHS);
  expect(first?.operators.filter((name) => /Image/.test(name))).toEqual([]);
});

test.describe('offline', () => {
  test.use({ serviceWorkers: 'allow' });

  test('stroke order works offline after the characters were used once', async ({
    page,
    context,
  }) => {
    await openEditor(page, 'en', STROKE_LINK);
    await expect
      .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
      .toBe(true);
    await expect(strokePaths(page)).toHaveCount(NIHAO_STROKE_PATHS);
    await expect.poll(() => cachedStrokeFiles(page)).toBeGreaterThanOrEqual(3);
    // O worker do PDF e as fatias da fonte só ficam no cache depois de um download online.
    const online = page.waitForEvent('download');
    await page.getByRole('button', { name: m.actions.download }).click();
    await online;

    await context.setOffline(true);
    await openEditor(page, 'en', STROKE_LINK);
    await expect(strokePaths(page)).toHaveCount(NIHAO_STROKE_PATHS);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: m.actions.download }).click();
    const [first] = await pdfOf(await download);
    expect(first?.fills).toHaveLength(NIHAO_STROKE_PATHS);
  });
});

test('a character without stroke data keeps its model and is listed in a warning', async ({
  page,
}) => {
  const link = `?v=1&m=pinyin-tian-16#${new URLSearchParams({ t: '你齉', so: '1' })}`;
  await openEditor(page, 'en', link);
  await openCharacters(page);
  await expect(page.getByText(/No stroke order data for 1 character/)).toBeVisible();
  await expect(sheet(page).getByText('齉', { exact: true }).first()).toBeAttached();
});

for (const { locale, path } of LOCALE_CASES) {
  test(`the licenses page credits the Arphic data and serves its license (${locale})`, async ({
    page,
    request,
  }) => {
    const l = siteMessagesFor(locale).licenses;
    await page.goto(`${path}licenses/`);
    await expect(page.getByRole('heading', { name: l.strokes.title })).toBeVisible();
    await expect(page.getByText(l.sheets.strokesCaveat)).toBeVisible();
    const link = page.getByRole('link', { name: l.strokes.licenseLink });
    const href = await link.getAttribute('href');
    expect(href).toMatch(/\/data\/strokes\/ARPHICPL\.TXT$/);
    const response = await request.get(href ?? '');
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain('ARPHIC PUBLIC LICENSE');
  });
}

test('the built bundle never points at a CDN for the stroke data', async () => {
  const assets = join(import.meta.dirname, '..', '..', 'dist', '_astro');
  const files = (await readdir(assets)).filter((file) => file.endsWith('.js'));
  for (const file of files) {
    const code = await readFile(join(assets, file), 'utf8');
    expect(code, file).not.toMatch(/jsdelivr|unpkg|hanzi-writer-data@/);
  }
});
