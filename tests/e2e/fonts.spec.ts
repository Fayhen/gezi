import { expect, test } from '@playwright/test';
import { openEditor } from './editor';

test('interface fonts come from the site, never from Google Fonts', async ({ page }) => {
  const fontHosts = new Set<string>();
  page.on('request', (request) => {
    if (request.resourceType() === 'font') fontHosts.add(new URL(request.url()).host);
  });
  await openEditor(page);
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('16px "Source Sans 3"'))).toBe(true);
  expect(await page.evaluate(() => document.fonts.check('16px "LXGW WenKai"', '田'))).toBe(true);
  const loadedFaces = await page.evaluate(() =>
    [...document.fonts].filter((face) => face.status === 'loaded').map((face) => face.family),
  );
  expect(loadedFaces).toContain('Source Sans 3');
  expect([...fontHosts]).toEqual(['localhost:4321']);
  expect(
    await page.evaluate(() =>
      [...document.styleSheets].some((sheet) => sheet.href?.includes('googleapis')),
    ),
  ).toBe(false);
});
