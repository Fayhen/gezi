import { expect, test } from '@playwright/test';
import { PRESETS } from '../../src/core/presets';
import { LOCALE_PATHS, LOCALES } from '../../src/i18n';

const SITE_PAGES = ['', 'templates/', 'how-to-print/', 'about/', 'licenses/'];
const ORIGIN = 'https://fayhen.github.io/gezi/';

test('the sitemap lists every page of every language with hreflang', async ({ request }) => {
  const xml = await (await request.get('sitemap-0.xml')).text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  const expected = LOCALES.flatMap((locale) =>
    [...SITE_PAGES, ...PRESETS.map((preset) => `${preset.slug}/`)].map(
      (path) => `${ORIGIN}${LOCALE_PATHS[locale]}/${path}`,
    ),
  );
  expect(locs.sort()).toEqual(expected.sort());
  expect(xml.match(/hreflang="zh-Hans"/g)).toHaveLength(expected.length);
});

test('robots.txt points to the sitemap', async ({ request }) => {
  const robots = await (await request.get('robots.txt')).text();
  expect(robots).toContain(`Sitemap: ${ORIGIN}sitemap-index.xml`);
});

test('a model page has a unique title, canonical, alternates and an OG image', async ({
  page,
  request,
}) => {
  await page.goto('pt-br/tian-zi-ge-16mm/');
  await expect(page).toHaveTitle(/田字格 16\u00a0mm/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    `${ORIGIN}pt-br/tian-zi-ge-16mm/`,
  );
  await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(4);
  const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(ogImage).toBe(`${ORIGIN}og/tian-zi-ge-16mm.png`);
  const image = await request.get(new URL(ogImage ?? '').pathname.replace('/gezi/', ''));
  expect(image.headers()['content-type']).toBe('image/png');

  const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
  const types = jsonLd.map((text) => JSON.parse(text)['@type']);
  expect(types.sort()).toEqual(['BreadcrumbList', 'FAQPage']);
});

test('every page title is unique', async ({ page }) => {
  const titles = new Set<string>();
  const paths = LOCALES.flatMap((locale) =>
    [...SITE_PAGES, ...PRESETS.map((preset) => `${preset.slug}/`)].map(
      (path) => `${LOCALE_PATHS[locale]}/${path}`,
    ),
  );
  for (const path of paths) {
    await page.goto(path);
    titles.add(await page.title());
  }
  expect(titles.size).toBe(paths.length);
});
