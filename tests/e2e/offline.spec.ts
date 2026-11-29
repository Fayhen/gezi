import { expect, test } from '@playwright/test';
import { messagesFor } from '../../src/i18n';
import { openEditor, pdfOf } from './editor';

const m = messagesFor('en');

test.use({ serviceWorkers: 'allow' });

test('the editor works offline after the first visit', async ({ page, context }) => {
  await openEditor(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);

  await context.setOffline(true);
  await openEditor(page, 'en', '?v=1&m=tian-16');
  await expect(page.getByRole('img', { name: /16 mm/ })).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: m.actions.download }).click();
  const [first] = await pdfOf(await download);
  expect(first?.widthPt).toBeCloseTo(595.276, 2);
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
