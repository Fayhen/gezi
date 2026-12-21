import { expect, type Page, test } from '@playwright/test';

import { messagesFor } from '@/i18n';

import { openEditor, pageStepper, sheet } from './editor';

const m = messagesFor('en');

const TWO_PAGES = '?v=1&m=composition-420-tian&pages=2';
const THREE_PAGES = '?v=1&m=composition-420-tian&pages=3';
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
  const { count } = pageStepper(stage(page), m);
  await expect(stage(page).getByText('Page 1 of 2')).toBeVisible();
  await expect(count).toHaveText('1 of 2');
  await expect(thumbnails(page)).toHaveCount(0);

  await count.click();
  await expect(count).toHaveAttribute('aria-expanded', 'true');
  await expect(thumbnails(page).getByRole('button')).toHaveCount(2);
  await expect(thumbnail(page, 1)).toHaveAttribute('aria-current', 'page');

  await thumbnail(page, 2).click();
  await expect(thumbnail(page, 2)).toHaveAttribute('aria-current', 'page');
  await expect(stage(page).getByText('Page 2 of 2')).toBeVisible();

  await count.click();
  await expect(count).toHaveAttribute('aria-expanded', 'false');
  await expect(thumbnails(page)).toHaveCount(0);
  await expect(count).toHaveText('2 of 2');
});

test('the arrows step through the pages and stop at both ends', async ({ page }) => {
  await openEditor(page, 'en', THREE_PAGES);
  const { count, previous, next } = pageStepper(stage(page), m);
  await expect(previous).toHaveAttribute('aria-disabled', 'true');

  await next.click();
  await expect(count).toHaveText('2 of 3');
  await next.click();
  await expect(count).toHaveText('3 of 3');
  await expect(next).toHaveAttribute('aria-disabled', 'true');
  await next.press('Enter');
  await expect(count).toHaveText('3 of 3');
  await expect(next).toBeFocused();

  await previous.click();
  await expect(count).toHaveText('2 of 3');
  await expect(stage(page).getByText('Page 2 of 3')).toBeVisible();
  await expect(thumbnails(page)).toHaveCount(0);
});

test('the selected page opens large', async ({ page }) => {
  await openEditor(page, 'en', TEXT_ON_SEVERAL_PAGES);
  await pageStepper(stage(page), m).count.click();
  const firstPage = await thumbnail(page, 1).locator('svg').textContent();
  const secondPage = await thumbnail(page, 2).locator('svg').textContent();
  expect(secondPage).not.toBe(firstPage);
  await expect(sheet(page)).toHaveText(firstPage ?? '');

  await thumbnail(page, 2).click();
  await expect(sheet(page)).toHaveText(secondPage ?? '');

  await pageStepper(stage(page), m).previous.click();
  await expect(sheet(page)).toHaveText(firstPage ?? '');
});

test('a single-page sheet has no page controls', async ({ page }) => {
  await openEditor(page, 'en');
  await expect(pageStepper(stage(page), m).group).toHaveCount(0);
});

test('the page controls keep their touch targets when the thumbnails overflow', async ({
  page,
}) => {
  await openEditor(page, 'en', '?v=1&m=composition-420-tian&pages=12');
  const { count, previous, next } = pageStepper(stage(page), m);
  await count.click();
  await expect(thumbnails(page).getByRole('button')).toHaveCount(12);
  const overflows = await thumbnails(page).evaluate((nav) => nav.scrollHeight > nav.clientHeight);
  expect(overflows).toBe(true);
  for (const control of [previous, count, next]) {
    expect((await control.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  }
});

test('after the sheet shrinks and grows back, the preview stays on the page it showed', async ({
  page,
}) => {
  await openEditor(page, 'en', '?v=1&m=composition-420-tian&pages=5');
  const { count, next } = pageStepper(stage(page), m);
  for (let step = 0; step < 4; step++) await next.click();
  await expect(count).toHaveText('5 of 5');

  const heading = page.locator('#gz-heading-page');
  if ((await heading.getAttribute('aria-expanded')) === 'false') await heading.click();
  const fewer = page.getByRole('button', { name: m.page.fewerPages });
  const more = page.getByRole('button', { name: m.page.morePages });
  for (let step = 0; step < 3; step++) await fewer.click();
  await expect(count).toHaveText('2 of 2');
  for (let step = 0; step < 3; step++) await more.click();
  await expect(count).toHaveText('2 of 5');
});
