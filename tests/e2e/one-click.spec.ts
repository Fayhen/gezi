import { expect, test } from '@playwright/test';
import { layout } from '../../src/core/layout';
import { resolvePreset } from '../../src/core/presets';
import { LOCALE_CASES, openEditor, pdfOf } from './editor';

for (const { locale, m } of LOCALE_CASES) {
  test(`${locale}: one click from the home page downloads the default sheet`, async ({ page }) => {
    await openEditor(page, locale);
    const downloadStarted = page.waitForEvent('download');
    await page.getByRole('button', { name: m.actions.download }).click();
    const download = await downloadStarted;
    expect(download.suggestedFilename()).toBe('gezi-tian-9mm-a4-21x20.pdf');

    const [pdfPage] = await pdfOf(download);
    expect(pdfPage?.widthPt).toBe(595.276);
    expect(pdfPage?.heightPt).toBe(841.89);
    const [scenePage] = layout(resolvePreset('composition-420-tian')).pages;
    const strokes = scenePage?.items.filter((item) => item.t !== 'text') ?? [];
    expect(pdfPage?.paths.flatMap((path) => path.shapes)).toHaveLength(strokes.length);
  });
}
