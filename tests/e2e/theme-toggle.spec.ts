import { expect, type Locator, type Page, test } from '@playwright/test';

import { openEditor } from './editor';

const COLOR_SCHEMES = ['light', 'dark'] as const;

async function verticalCentre(locator: Locator): Promise<number> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('element is not rendered');
  return box.y + box.height / 2;
}

function visibleThemeIcon(page: Page): Locator {
  return page.locator('[data-theme-toggle] svg').filter({ visible: true });
}

for (const colorScheme of COLOR_SCHEMES) {
  test(`the theme icon is centred like the other header icons (${colorScheme})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ colorScheme });
    await openEditor(page, 'en');

    const themeIcon = await verticalCentre(visibleThemeIcon(page));
    const toggle = await verticalCentre(page.locator('[data-theme-toggle]'));
    const repositoryIcon = await verticalCentre(page.locator('a.gz-icon-button.gz-nav-wide svg'));

    expect(themeIcon).toBeCloseTo(toggle, 0);
    expect(themeIcon).toBeCloseTo(repositoryIcon, 0);
  });
}
