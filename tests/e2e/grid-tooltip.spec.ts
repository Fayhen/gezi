import { expect, type Page, test } from '@playwright/test';
import { messagesFor } from '../../src/i18n';
import { openEditor } from './editor';

const m = messagesFor('en');

function visibleTooltip(page: Page) {
  return page.getByRole('tooltip').filter({ visible: true });
}

function gridKind(page: Page, kind: string) {
  return page.locator('.gz-grid-kind').filter({ has: page.locator(`input[value="${kind}"]`) });
}

test('a clicked grid type shows its tooltip only while hovered', async ({ page }) => {
  await openEditor(page);
  const mihuigong = gridKind(page, 'mihuigong');

  await mihuigong.hover();
  await expect(visibleTooltip(page)).toContainText(m.grid.hints.mihuigong);

  await mihuigong.click();
  await expect(page.locator('input[value="mihuigong"]')).toBeChecked();
  await page.mouse.move(0, 0);
  await expect(visibleTooltip(page)).toHaveCount(0);
});

test('the keyboard keeps the tooltip on the focused grid type until Escape', async ({ page }) => {
  await openEditor(page);
  await gridKind(page, 'tian').click();
  await page.mouse.move(0, 0);

  await page.keyboard.press('ArrowRight');
  await expect(page.locator('input[value="mi"]')).toBeChecked();
  await expect(visibleTooltip(page)).toContainText(m.grid.hints.mi);

  await page.keyboard.press('Escape');
  await expect(visibleTooltip(page)).toHaveCount(0);
});

test.describe('on a touch screen', () => {
  test.use({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });

  test('a tapped grid type does not keep its tooltip open', async ({ page }) => {
    await openEditor(page);
    expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(false);
    const mihuigong = gridKind(page, 'mihuigong');

    await mihuigong.tap();
    await expect(page.locator('input[value="mihuigong"]')).toBeChecked();
    await mihuigong.hover();
    await expect(visibleTooltip(page)).toHaveCount(0);
  });
});
