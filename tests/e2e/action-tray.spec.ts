import { expect, type Page, test } from '@playwright/test';
import { LOCALES } from '../../src/i18n';
import { openEditor } from './editor';

const TRAY_PADDING_RIGHT = 10;
const DESKTOP_WIDTHS = [1024, 1180, 1440] as const;

async function rightEdge(page: Page, selector: string): Promise<number> {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`${selector} is not rendered`);
  return Math.round(box.x + box.width);
}

for (const width of DESKTOP_WIDTHS) {
  for (const locale of LOCALES) {
    test(`the print hint ends under Download PDF at ${width} px (${locale})`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openEditor(page, locale);

      const download = await rightEdge(page, '.gz-download');
      expect(await rightEdge(page, '.gz-print-hint')).toBe(download);
      expect(await rightEdge(page, '.gz-tray')).toBeLessThanOrEqual(
        download + TRAY_PADDING_RIGHT + 1,
      );
    });
  }
}
