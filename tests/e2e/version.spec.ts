import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { LOCALE_PATHS, LOCALES } from '@/i18n';
import { GITHUB_URL } from '@/i18n/brand';

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
const escapedVersion = version.replaceAll('.', '\\.');
const BUILD_ID = new RegExp(`${escapedVersion}\\+[0-9a-f]{7}$`);

for (const locale of LOCALES) {
  test(`the footer links the current version to its release notes (${locale})`, async ({
    page,
  }) => {
    await page.goto(`${LOCALE_PATHS[locale]}/templates/`);
    const link = page.locator('.gz-footer a.gz-footer-version');
    await expect(link).toContainText(version);
    await expect(link).toHaveAttribute('href', `${GITHUB_URL}/releases/tag/v${version}`);
    await expect(link).toHaveAttribute('title', BUILD_ID);
  });
}

test('the About page shows the version, the build and a link to every release', async ({
  page,
}) => {
  await page.goto('en/about/');
  const section = page.locator('section', { has: page.getByRole('heading', { name: 'Version' }) });
  await expect(section).toContainText(new RegExp(`Gézi ${escapedVersion} \\(build [0-9a-f]{7}\\)`));
  await expect(section.getByRole('link')).toHaveAttribute('href', `${GITHUB_URL}/releases`);
});
