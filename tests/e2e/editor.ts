import { readFile } from 'node:fs/promises';

import type { Download, Locator, Page } from '@playwright/test';

import { LOCALE_PATHS, LOCALES, type Locale, type Messages, messagesFor } from '@/i18n';

import { readPdf } from '../support/pdf-reader';

export const LOCALE_CASES = LOCALES.map((locale) => ({
  locale,
  path: `${LOCALE_PATHS[locale]}/`,
  m: messagesFor(locale),
}));

export async function openEditor(page: Page, locale: Locale = 'en', query = ''): Promise<void> {
  await page.goto(`${LOCALE_PATHS[locale]}/${query}`);
  await page.locator('astro-island:not([ssr])').waitFor({ state: 'attached' });
}

export async function pdfOf(download: Download) {
  const bytes = new Uint8Array(await readFile(await download.path()));
  return readPdf(bytes);
}

export function sheet(page: Page) {
  return page.locator('.gz-stage .gz-sheet-main svg');
}

export function pageStepper(root: Locator, m: Messages) {
  const group = root.getByRole('group', { name: m.preview.pages, exact: true });
  return {
    group,
    count: group.locator('button[aria-expanded]'),
    previous: group.getByRole('button', { name: m.preview.previousPage }),
    next: group.getByRole('button', { name: m.preview.nextPage }),
  };
}
