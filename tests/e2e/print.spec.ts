import { expect, test } from '@playwright/test';
import { messagesFor } from '../../src/i18n';
import { openEditor, pdfOf } from './editor';

const m = messagesFor('en');

test('Print opens the PDF itself, not the page, with the actual-size hint', async ({ page }) => {
  await openEditor(page);
  const print = page.getByRole('button', { name: m.actions.print });
  await expect(print).toHaveAccessibleDescription(m.actions.printHint);
  await expect(page.getByText(m.actions.printHint)).toBeVisible();

  const popupOpened = page.waitForEvent('popup');
  await print.click();
  const popup = await popupOpened;
  // O Chromium sem interface não tem visualizador de PDF: a navegação para o blob vira download.
  const download = await popup.waitForEvent('download');
  expect(download.url()).toMatch(/^blob:/);
  const [pdfPage] = await pdfOf(download);
  expect(pdfPage?.widthPt).toBe(595.276);
});
