import { expect, type Page, test } from '@playwright/test';

import { messagesFor } from '@/i18n';

import { openEditor, sheet } from './editor';

const m = messagesFor('en');

const TWO_PAGES = '?v=1&m=composition-420-tian&pages=2';
const TEXT_ON_SEVERAL_PAGES = `?v=1&m=pinyin-tian-16#${new URLSearchParams({ t: '一二三四五六七八九十百千万上下左右中' })}`;

function stage(page: Page) {
  return page.locator('.gz-stage');
}

function thumbnails(page: Page) {
  return stage(page).getByRole('navigation', { name: m.preview.pageList });
}

function thumbnail(page: Page, number: number) {
  return thumbnails(page).getByRole('button', {
    name: m.preview.pageNumber.replace('{page}', String(number)),
    exact: true,
  });
}

test('a 2-page sheet shows the other page as a thumbnail on request', async ({ page }) => {
  await openEditor(page, 'en', TWO_PAGES);
  const pagesButton = stage(page).getByRole('button', { name: m.preview.pages, exact: true });
  await expect(stage(page).getByText('Page 1 of 2')).toBeVisible();
  await expect(thumbnails(page)).toHaveCount(0);

  await pagesButton.click();
  await expect(pagesButton).toHaveAttribute('aria-expanded', 'true');
  await expect(thumbnails(page).getByRole('button')).toHaveCount(2);
  await expect(thumbnail(page, 1)).toHaveAttribute('aria-current', 'page');

  await thumbnail(page, 2).click();
  await expect(thumbnail(page, 2)).toHaveAttribute('aria-current', 'page');
  await expect(stage(page).getByText('Page 2 of 2')).toBeVisible();

  await pagesButton.click();
  await expect(thumbnails(page)).toHaveCount(0);
  await expect(stage(page).getByText('Page 2 of 2')).toBeVisible();
});

test('the selected page opens large', async ({ page }) => {
  await openEditor(page, 'en', TEXT_ON_SEVERAL_PAGES);
  await stage(page).getByRole('button', { name: m.preview.pages, exact: true }).click();
  const firstPage = await thumbnail(page, 1).locator('svg').textContent();
  const secondPage = await thumbnail(page, 2).locator('svg').textContent();
  expect(secondPage).not.toBe(firstPage);
  await expect(sheet(page)).toHaveText(firstPage ?? '');

  await thumbnail(page, 2).click();
  await expect(sheet(page)).toHaveText(secondPage ?? '');
});

test('a single-page sheet has no page thumbnails', async ({ page }) => {
  await openEditor(page, 'en');
  await expect(stage(page).getByRole('button', { name: m.preview.pages, exact: true })).toHaveCount(
    0,
  );
});

test('the Pages button keeps its touch target when the thumbnails overflow', async ({ page }) => {
  await openEditor(page, 'en', '?v=1&m=composition-420-tian&pages=12');
  const pagesButton = stage(page).getByRole('button', { name: m.preview.pages, exact: true });
  await pagesButton.click();
  await expect(thumbnails(page).getByRole('button')).toHaveCount(12);
  const overflows = await thumbnails(page).evaluate((nav) => nav.scrollHeight > nav.clientHeight);
  expect(overflows).toBe(true);
  expect((await pagesButton.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});
