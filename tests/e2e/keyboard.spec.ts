import { expect, type Page, test } from '@playwright/test';

import { messagesFor } from '@/i18n';

import { openEditor } from './editor';

const m = messagesFor('en');
const MAX_TABS = 120;

async function tabTo(page: Page, matches: string): Promise<void> {
  for (let presses = 0; presses < MAX_TABS; presses++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate((selector) => document.activeElement?.matches(selector), matches))
      return;
  }
  throw new Error(`Tab never reached ${matches}`);
}

async function outlineOf(page: Page, selector: string): Promise<string> {
  return page.evaluate((target) => {
    const element = document.querySelector(target);
    return element ? getComputedStyle(element).outlineStyle : 'missing';
  }, selector);
}

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

test('the whole flow works with the keyboard only', async ({ page }) => {
  await openEditor(page);

  await tabTo(page, 'input[name="gz-grid-kind"]');
  expect(await outlineOf(page, 'input[name="gz-grid-kind"]:focus + .gz-grid-kind-face')).toBe(
    'solid',
  );
  await expect(page.getByRole('tooltip').filter({ visible: true })).toContainText(
    m.grid.hints.tian,
  );
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: '米字格 (mǐzìgé)' })).toBeChecked();

  await tabTo(page, '#gz-cell');
  expect(await outlineOf(page, '.gz-input:focus-within')).toBe('solid');
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('12');

  await tabTo(page, '#gz-heading-lines');
  await page.keyboard.press('Enter');
  await tabTo(page, 'input[name="gz-line-style"]');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: m.lines.styles.green })).toBeChecked();

  await tabTo(page, '.gz-copy');
  await page.keyboard.press('Enter');
  await expect(page.getByText(m.actions.copiedHint)).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('g=mi');
  expect(copied).toContain('cell=12');

  await tabTo(page, '.gz-download');
  expect(await outlineOf(page, '.gz-download')).toBe('solid');
  const downloadStarted = page.waitForEvent('download');
  await page.keyboard.press('Enter');
  expect((await downloadStarted).suggestedFilename()).toMatch(/^gezi-mi-12mm-a4-\d+x\d+\.pdf$/);
  await expect(page.locator('.gz-download')).toBeFocused();
});

test('the calligraphy steppers and the reading picker work with the keyboard', async ({ page }) => {
  await openEditor(
    page,
    'en',
    `?labs=calligraphy&v=1&m=pinyin-tian-16#${new URLSearchParams({ t: '着' })}`,
  );
  await tabTo(page, '#gz-heading-characters');
  await page.keyboard.press('Enter');

  await tabTo(
    page,
    `#gz-trace-rows-label + .gz-stepper button[aria-label="${m.calligraphy.moreRows}"]`,
  );
  await page.keyboard.press('Enter');
  await expect(page.locator('#gz-trace-rows')).toHaveValue('2');
  await tabTo(
    page,
    `#gz-trace-copies-label + .gz-stepper button[aria-label="${m.calligraphy.fewerCopies}"]`,
  );
  await page.keyboard.press('Space');
  await expect(page.locator('#gz-trace-copies')).toHaveValue('0');

  await tabTo(page, 'input[name="gz-reading-0"]');
  const group = page.getByRole('radiogroup', { name: 'Reading of 着' });
  const first = await group.getByRole('radio').first().getAttribute('value');
  await page.keyboard.press('ArrowRight');
  const second = await group.getByRole('radio').nth(1).getAttribute('value');
  await expect(group.getByRole('radio', { name: second ?? '', exact: true })).toBeChecked();
  expect(new URLSearchParams(new URL(page.url()).hash.slice(1)).get('po')).toBe(`0:${second}`);
  await page.keyboard.press('ArrowLeft');
  await expect(group.getByRole('radio', { name: first ?? '', exact: true })).toBeChecked();
  expect(new URLSearchParams(new URL(page.url()).hash.slice(1)).get('po')).toBeNull();
});
