import { expect, type Page, test } from '@playwright/test';
import { PRESETS } from '../../src/core/presets';
import { format, messagesFor } from '../../src/i18n';
import { openEditor } from './editor';

const m = messagesFor('en');

function templateList(page: Page) {
  return page.getByRole('list', { name: m.presets.label });
}

function templateButtons(page: Page) {
  return templateList(page).locator('.gz-preset');
}

function notice(page: Page) {
  return page.locator('.gz-notice');
}

async function editCellSize(page: Page) {
  await page.getByRole('button', { name: /^16 mm$/ }).click();
  await expect(page).toHaveURL(/cell=16/);
}

function seeAll(page: Page) {
  return page.getByRole('button', {
    name: format(m.presets.showAllLabel, { count: PRESETS.length }),
  });
}

test.describe('desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('shows three templates and keeps the Grid section in view', async ({ page }) => {
    await openEditor(page);
    await expect(templateButtons(page)).toHaveCount(3);
    await expect(templateButtons(page).first()).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText(m.presets.replaceHelp)).toBeVisible();
    for (const button of await templateButtons(page).all()) {
      await expect(button).toHaveAccessibleDescription(m.presets.replaceHelp);
    }
    await expect(
      page.getByRole('button', { name: m.panel.sections.grid, exact: true }),
    ).toBeInViewport();
  });

  test('puts the current template first, marked only while unchanged', async ({ page }) => {
    await openEditor(page, 'en', '?m=fang-12');
    const first = templateButtons(page).first();
    await expect(first).toContainText('方格');
    await expect(first).toHaveAttribute('aria-pressed', 'true');

    await page.getByRole('button', { name: /^16 mm$/ }).click();
    await expect(first).toContainText('方格');
    await expect(first).toHaveAttribute('aria-pressed', 'false');
  });

  test('undoes a template switch that discarded edits', async ({ page }) => {
    await openEditor(page);
    await editCellSize(page);

    await templateButtons(page).nth(1).click();
    await expect(page).not.toHaveURL(/cell=16/);
    await expect(notice(page)).toContainText(m.presets.replacedByTemplate);

    await page.getByRole('button', { name: m.presets.undo }).click();
    await expect(page).toHaveURL(/m=composition-420-tian&cell=16/);
    await expect(notice(page)).toHaveText(m.presets.restored);
    await expect(notice(page)).toBeFocused();

    await page.getByRole('button', { name: /^12 mm$/ }).click();
    await expect(notice(page)).toHaveCount(0);
  });

  test('says nothing when the previous sheet was an untouched template', async ({ page }) => {
    await openEditor(page);
    const next = templateButtons(page).nth(1);
    await next.click();
    await expect(next).toHaveAttribute('aria-pressed', 'true');
    await expect(notice(page)).toHaveCount(0);
  });

  test('brings back the last sheet after a link replaced it', async ({ page }) => {
    await openEditor(page);
    await editCellSize(page);

    await openEditor(page, 'en', '?m=fang-12');
    await expect(notice(page)).toContainText(m.presets.replacedByLink);
    await page.getByRole('button', { name: m.presets.restoreLastSheet }).click();
    await expect(page).toHaveURL(/m=composition-420-tian&cell=16/);
  });

  test('expands to every template and collapses back by keyboard', async ({ page }) => {
    await openEditor(page);
    const toggle = seeAll(page);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(templateButtons(page)).toHaveCount(PRESETS.length);
    const seeLess = page.getByRole('button', { name: m.presets.showLess });
    await expect(seeLess).toHaveAttribute('aria-expanded', 'true');
    await expect(seeLess).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(templateButtons(page)).toHaveCount(3);
    await expect(seeAll(page)).toBeFocused();
  });
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('the Template tab keeps the full list without a toggle', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('tab', { name: m.panel.sections.model }).click();
    await expect(templateButtons(page)).toHaveCount(PRESETS.length);
    await expect(seeAll(page)).toHaveCount(0);
  });

  test('opens the Template tab when a link replaced the last sheet', async ({ page }) => {
    await openEditor(page);
    await editCellSize(page);

    await openEditor(page, 'en', '?m=fang-12');
    await expect(page.getByRole('tab', { name: m.panel.sections.model })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(notice(page)).toBeVisible();
  });
});
