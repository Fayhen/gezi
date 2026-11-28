import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../../src/core/config/defaults';
import { PAGE_SIZES } from '../../src/core/config/schema';
import { applyOverrides } from '../../src/core/presets';
import { readPdf } from '../support/pdf-reader';
import { renderConfig } from '../support/render';

const PORTRAIT_PT: Record<(typeof PAGE_SIZES)[number], [number, number]> = {
  A4: [595.276, 841.89],
  Letter: [612, 792],
  A5: [419.528, 595.276],
  B5: [498.898, 708.661],
};

const PT_DIGITS = 3;

describe('PDF page size', () => {
  for (const size of PAGE_SIZES) {
    for (const orientation of ['portrait', 'landscape'] as const) {
      it(`is exact for ${size} ${orientation}`, async () => {
        const config = applyOverrides(DEFAULT_CONFIG, { page: { size, orientation }, pages: 2 });
        const pages = await readPdf((await renderConfig(config)).bytes);
        const [width, height] = PORTRAIT_PT[size];
        const expected = orientation === 'portrait' ? [width, height] : [height, width];
        expect(pages).toHaveLength(2);
        for (const page of pages) {
          expect(page.widthPt).toBeCloseTo(expected[0] ?? 0, PT_DIGITS);
          expect(page.heightPt).toBeCloseTo(expected[1] ?? 0, PT_DIGITS);
        }
      });
    }
  }

  it('avoids the 595.92 × 842.88 pt drift of browser-printed A4', async () => {
    const [page] = await readPdf((await renderConfig(DEFAULT_CONFIG)).bytes);
    expect(page?.widthPt).toBe(595.276);
    expect(page?.heightPt).toBe(841.89);
  });
});
