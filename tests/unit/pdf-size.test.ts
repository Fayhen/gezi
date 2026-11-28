import { describe, expect, it } from 'vitest';
import { applyOverrides, resolvePreset } from '../../src/core/presets';
import { renderConfig } from '../support/render';

const ONE_PAGE_LIMIT = 80 * 1024;
const FIFTY_PAGES_LIMIT = 400 * 1024;

describe('PDF file size', () => {
  const golden = applyOverrides(resolvePreset('composition-420-tian'), {
    header: { enabled: true, labels: 'both' },
    ruler: true,
  });

  it('keeps one 420-cell page with header and ruler within 80 KB', async () => {
    const { bytes } = await renderConfig(golden);
    expect(bytes.length).toBeLessThanOrEqual(ONE_PAGE_LIMIT);
  });

  it('keeps 50 pages within 400 KB by sharing one Form XObject', async () => {
    const { bytes } = await renderConfig({ ...golden, pages: 50 });
    expect(bytes.length).toBeLessThanOrEqual(FIFTY_PAGES_LIMIT);
  });
});
