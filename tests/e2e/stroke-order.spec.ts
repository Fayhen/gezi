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
// Além dos traços, cada quadro tem um contorno e cada linha com quadros, uma máscara branca.
const NIHAO_FRAMES = 7 + 6 + 7;
const NIHAO_ROWS = 3;
const NIHAO_FILLS = NIHAO_STROKE_PATHS + NIHAO_FRAMES + NIHAO_ROWS;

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

// Os traços ficam num cache próprio, com a versão dos dados no nome, que sobrevive aos deploys.
function cachedStrokeFiles(page: Page): Promise<number> {
  return page.evaluate(async () => {
    let count = 0;
    const names = await caches.keys();
    for (const name of names.filter((key) => /^gezi-strokes-\d/.test(key))) {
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
  await expect(strokePaths(page)).toHaveCount(NIHAO_FILLS);

  expect([...new Set(strokeFiles(requests))].sort()).toEqual(['index.json', '你.json', '好.json']);
  const origin = new URL(baseURL ?? '').origin;
  expect(requests.filter((url) => !url.startsWith(origin) && !url.startsWith('data:'))).toEqual([]);

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: m.actions.download }).click();
  const [first] = await pdfOf(await download);
  expect(first?.fills).toHaveLength(NIHAO_FILLS);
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
    await expect(strokePaths(page)).toHaveCount(NIHAO_FILLS);
    await expect.poll(() => cachedStrokeFiles(page)).toBeGreaterThanOrEqual(3);
    // O worker do PDF e as fatias da fonte só ficam no cache depois de um download online.
    const online = page.waitForEvent('download');
    await page.getByRole('button', { name: m.actions.download }).click();
    await online;

    await context.setOffline(true);
    await openEditor(page, 'en', STROKE_LINK);
    await expect(strokePaths(page)).toHaveCount(NIHAO_FILLS);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: m.actions.download }).click();
    const [first] = await pdfOf(await download);
    expect(first?.fills).toHaveLength(NIHAO_FILLS);
  });
});

test('offline on first use shows the error, and "Try again" loads the frames', async ({ page }) => {
  await page.route('**/data/strokes/**', (route) => route.abort('internetdisconnected'));
  await openEditor(page, 'en', STROKE_LINK);
  await openCharacters(page);
  await expect(page.getByText(m.warnings['trace-strokes-unavailable'])).toBeVisible();
  await expect(strokePaths(page)).toHaveCount(0);
  await page.unroute('**/data/strokes/**');
  await page.getByRole('button', { name: m.calligraphy.retry }).click();
  await expect(strokePaths(page)).toHaveCount(NIHAO_FILLS);
  await expect(page.locator('#gz-trace-strokes-message')).toHaveCount(0);
});

test('a character without stroke data keeps its model and is listed in a warning', async ({
  page,
}) => {
  const link = `?v=1&m=pinyin-tian-16#${new URLSearchParams({ t: '你齉', so: '1' })}`;
  await openEditor(page, 'en', link);
  await openCharacters(page);
  await expect(
    page.getByText('No stroke order for: 齉. The band of that row stays empty.'),
  ).toBeVisible();
  await expect(sheet(page).getByText('齉', { exact: true }).first()).toBeAttached();
});

function strokeSwitch(page: Page) {
  return page.getByRole('switch', { name: m.calligraphy.strokeOrder });
}

test('the switch turns the stroke order frames on and off', async ({ page }) => {
  const link = `?v=1&m=pinyin-tian-16#${new URLSearchParams({ t: '你' })}`;
  await openEditor(page, 'en', link);
  await openCharacters(page);
  await expect(strokePaths(page)).toHaveCount(0);
  await strokeSwitch(page).click();
  await expect(strokeSwitch(page)).toHaveAttribute('aria-checked', 'true');
  await expect(strokePaths(page)).toHaveCount(NI_PATHS + 7 + 1);
  expect(page.url()).toContain('so=1');
  await strokeSwitch(page).click();
  await expect(strokePaths(page)).toHaveCount(0);
});

test('a long character offers more rows, and the action shows one stroke per frame', async ({
  page,
}) => {
  const link = `?v=1&m=pinyin-tian-16#${new URLSearchParams({ t: '囊', so: '1' })}`;
  await openEditor(page, 'en', link);
  await openCharacters(page);
  await expect(
    page.getByText(
      '囊 has 22 strokes and the band has 18 frames, so the last 4 frames show 2 new strokes each.',
    ),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Use 2 rows per character' }).click();
  await expect(page.locator('#gz-trace-rows')).toHaveValue('2');
  await expect(page.locator('#gz-trace-strokes-message')).toHaveCount(0);
});

test('without the pinyin band one message covers pinyin and stroke order', async ({ page }) => {
  const link = `?v=1&m=pinyin-tian-16&py=0#${new URLSearchParams({ t: '你', so: '1' })}`;
  await openEditor(page, 'en', link);
  await openCharacters(page);
  await expect(page.getByText(m.calligraphy.bandOffPinyinAndStrokes)).toBeVisible();
  await expect(page.getByRole('button', { name: m.calligraphy.turnOnBand })).toHaveCount(1);
  await expect(strokeSwitch(page)).toHaveAccessibleDescription(
    new RegExp(m.calligraphy.bandOffPinyinAndStrokes),
  );
  await page.getByRole('button', { name: m.calligraphy.turnOnBand }).click();
  await expect(strokePaths(page)).toHaveCount(NI_PATHS + 7 + 1);
});

test('without the band and automatic pinyin, the stroke order message turns the band on', async ({
  page,
}) => {
  const link = `?v=1&m=pinyin-tian-16&py=0#${new URLSearchParams({ t: '你', so: '1', tp: 'off' })}`;
  await openEditor(page, 'en', link);
  await openCharacters(page);
  await expect(page.getByText(m.warnings['trace-stroke-order-needs-band'])).toBeVisible();
  await page
    .locator('#gz-trace-strokes-message')
    .getByRole('button', { name: m.calligraphy.turnOnBand })
    .click();
  await expect(strokePaths(page)).toHaveCount(NI_PATHS + 7 + 1);
});

test('a one-column grid disables the switch and says why', async ({ page }) => {
  const link = `?v=1&m=pinyin-tian-16&cols=1#${new URLSearchParams({ t: '你' })}`;
  await openEditor(page, 'en', link);
  await openCharacters(page);
  await expect(strokeSwitch(page)).toBeDisabled();
  await expect(
    page.getByText(
      'The stroke order starts over the 2nd cell and needs 2 or more columns. The grid has 1.',
    ),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: m.calligraphy.adjustColumns })).toBeVisible();
});

test('a low band warns about small frames and raises the band to 6 mm', async ({ page }) => {
  const link = `?v=1&m=pinyin-tian-16&pyh=5#${new URLSearchParams({ t: '你', so: '1' })}`;
  await openEditor(page, 'en', link);
  await openCharacters(page);
  await expect(
    page.getByText(
      'With a 5 mm band, the character in the frames is 4.5 mm tall. To read the strokes clearly, use a band of 6 mm or more.',
    ),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Use a 6 mm band' }).click();
  await expect(page.locator('#gz-trace-strokes-message')).toHaveCount(0);
  await expect.poll(() => page.url()).toContain('pyh=6');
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
