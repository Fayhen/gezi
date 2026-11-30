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
});
