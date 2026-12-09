import { expect, type Page, test } from '@playwright/test';

import { messagesFor } from '@/i18n';

import { openEditor, pdfOf, sheet } from './editor';

const m = messagesFor('en');

const NIHAO_LINK = `?labs=calligraphy&v=1&m=pinyin-tian-16#${new URLSearchParams({ t: '你好世界' })}`;
const CALLIGRAPHY_ASSET = /calligraphy-|pinyin-readings|model-kai|fonts\/model/;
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

const LABS = '?labs=calligraphy&v=1&m=pinyin-tian-16';

async function openCharacters(page: Page): Promise<void> {
  const heading = page.locator('#gz-heading-characters');
  await expect(heading).toBeVisible();
  if ((await heading.getAttribute('aria-expanded')) === 'false') await heading.click();
}

test('typing characters fills the preview and the PDF', async ({ page }) => {
  await openEditor(page, 'en', LABS);
  await openCharacters(page);
  await page.getByRole('switch', { name: m.calligraphy.fill }).click();
  const text = page.getByRole('textbox', { name: m.calligraphy.text });
  await text.fill('你好世界');
  await expect(page.locator('#gz-trace-count')).toContainText('4 / 100');
  await modelGlyphsReady(page);
  for (const char of '你好世界') {
    await expect(sheet(page).getByText(char, { exact: true })).toHaveCount(2);
  }
  await expect(sheet(page).getByText('jiè', { exact: true })).toHaveCount(1);
  expect(new URL(page.url()).hash).toBe(`#${new URLSearchParams({ t: '你好世界' })}`);

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: m.actions.download }).click();
  const texts = (await pdfOf(await download)).flatMap((pdfPage) =>
    pdfPage.texts.map((item) => item.text),
  );
  expect(texts.filter((item) => item === '界')).toHaveLength(2);
  expect(texts).toEqual(expect.arrayContaining(['nǐ', 'hǎo', 'shì', 'jiè']));
});

test('a reading picked for 着 goes to the sheet, the PDF and the link', async ({ page }) => {
  await openEditor(page, 'en', `${LABS}#${new URLSearchParams({ t: '睡着了' })}`);
  await openCharacters(page);
  const zhe = page.getByRole('radiogroup', { name: `Reading of 着` });
  await expect(zhe.getByRole('radio', { name: 'zháo' })).toBeChecked();
  await expect(sheet(page).getByText('zháo', { exact: true })).toHaveCount(1);

  await zhe.getByRole('radio', { name: 'zhe', exact: true }).click();
  await expect(zhe.getByRole('radio', { name: 'zhe', exact: true })).toBeChecked();
  await expect(sheet(page).getByText('zhe', { exact: true })).toHaveCount(1);
  expect(new URLSearchParams(new URL(page.url()).hash.slice(1)).get('po')).toBe('1:zhe');

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: m.actions.download }).click();
  const texts = (await pdfOf(await download)).flatMap((pdfPage) =>
    pdfPage.texts.map((item) => item.text),
  );
  expect(texts).toContain('zhe');
  expect(texts).not.toContain('zháo');
});

test('pinyin lines disable the section and point to the grid', async ({ page }) => {
  await openEditor(
    page,
    'en',
    `?labs=calligraphy&v=1&m=pinyin-lines#${new URLSearchParams({ t: '你好' })}`,
  );
  await expect(page.locator('#gz-heading-characters')).toContainText(m.panel.summaries.unavailable);
  await openCharacters(page);
  await expect(page.getByRole('textbox', { name: m.calligraphy.text })).toBeDisabled();
  await page.getByRole('button', { name: m.calligraphy.pickGrid }).click();
  await expect(page.locator('input[name="gz-grid-kind"]:checked')).toBeFocused();
});

test('on pinyin lines, text from a link can still be turned off, but not back on', async ({
  page,
}) => {
  await openEditor(
    page,
    'en',
    `?labs=calligraphy&v=1&m=pinyin-lines#${new URLSearchParams({ t: '你好' })}`,
  );
  await openCharacters(page);
  const fill = page.getByRole('switch', { name: m.calligraphy.fill });
  await expect(fill).toBeChecked();
  await fill.click();
  await expect(fill).not.toBeChecked();
  await expect(fill).toBeDisabled();
  await expect.poll(() => new URL(page.url()).hash).not.toContain('t=');
});

test('with characters, the page count comes from the text', async ({ page }) => {
  const text = '一二三四五六七八九十'.repeat(2);
  await openEditor(page, 'en', `${LABS}#${new URLSearchParams({ t: text })}`);
  await expect(page.locator('#gz-heading-characters')).toBeVisible();
  const heading = page.locator('#gz-heading-page');
  if ((await heading.getAttribute('aria-expanded')) === 'false') await heading.click();
  const pages = page.locator('#gz-pages');
  await expect(pages).toHaveAttribute('readonly', '');
  await expect(pages).toHaveValue('3');
});

test('copies above the row keep their value and warn, with the stepper capped by the grid', async ({
  page,
}) => {
  const hash = `#${new URLSearchParams({ t: '你好', tc: '30' })}`;
  await openEditor(page, 'en', `?labs=calligraphy&v=1&m=pinyin-tian-16${hash}`);
  await modelGlyphsReady(page);
  await openCharacters(page);

  await expect(page.getByRole('textbox', { name: m.calligraphy.copiesField })).toHaveValue('30');
  await expect(page.getByText('Only 10 copies fit in a row, so each row uses 10.')).toBeVisible();
  await expect(page.getByRole('button', { name: m.calligraphy.moreCopies })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  expect(new URL(page.url()).hash).toContain('tc=30');

  await page.getByRole('button', { name: 'Use 10 copies, the most a row fits' }).click();
  await expect(page.getByRole('textbox', { name: m.calligraphy.copiesField })).toHaveValue('10');
  await expect(page.getByText('Only 10 copies fit in a row, so each row uses 10.')).toHaveCount(0);
  await expect(page.getByRole('button', { name: m.calligraphy.fewerCopies })).toBeVisible();
});

test('a re-render during an IME composition keeps the pinyin being typed', async ({ page }) => {
  await openEditor(page, 'en', `${LABS}#${new URLSearchParams({ t: '你好' })}`);
  await openCharacters(page);
  const text = page.getByRole('textbox', { name: m.calligraphy.text });
  await text.click();
  await page.keyboard.press('End');
  const ime = await page.context().newCDPSession(page);
  await ime.send('Input.imeSetComposition', { text: 'shi', selectionStart: 3, selectionEnd: 3 });
  // Um render vindo de fora (como o fim da carga da fonte) não tira o foco da caixa.
  await page.getByRole('switch', { name: m.calligraphy.dedupe }).evaluate((input) => {
    (input as HTMLInputElement).click();
  });
  await expect(page.getByRole('switch', { name: m.calligraphy.dedupe })).toBeChecked();
  await expect(text).toHaveValue('你好shi');

  await ime.send('Input.insertText', { text: '世' });
  await expect(text).toHaveValue('你好世');
  await expect(page.locator('#gz-trace-count')).toContainText('3 / 100');
});

test('the Characters section appears only with its stylesheet', async ({ page }) => {
  await page.route(/calligraphy-section\.[^/]+\.css$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.continue();
  });
  await openEditor(page, 'en', LABS);
  await expect(page.locator('#gz-heading-characters')).toBeVisible();
  const styled = await page.evaluate(() =>
    [...document.styleSheets].some((sheet) => sheet.href?.includes('calligraphy-section')),
  );
  expect(styled).toBe(true);
});

test('without its stylesheet, the Characters section still appears', async ({ page }) => {
  await page.route(/calligraphy-section\.[^/]+\.css$/, (route) => route.abort());
  await openEditor(page, 'en', LABS);
  await openCharacters(page);
  await expect(page.getByRole('switch', { name: m.calligraphy.fill })).toBeEnabled();
});

test('after Restore default, turning the mode back on starts with no text', async ({ page }) => {
  await openEditor(page, 'en', `${LABS}#${new URLSearchParams({ t: '你好' })}`);
  await openCharacters(page);
  const fill = page.getByRole('switch', { name: m.calligraphy.fill });
  const text = page.getByRole('textbox', { name: m.calligraphy.text });
  await fill.click();
  await fill.click();
  await expect(text).toHaveValue('你好');

  await fill.click();
  const advanced = page.locator('#gz-heading-advanced');
  if ((await advanced.getAttribute('aria-expanded')) === 'false') await advanced.click();
  await page.getByRole('button', { name: m.advanced.restore }).click();
  await openCharacters(page);
  await fill.click();
  await expect(text).toHaveValue('');
});
