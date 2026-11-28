import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../../src/core/config/defaults';
import { layout } from '../../src/core/layout';
import { applyOverrides, resolvePreset } from '../../src/core/presets';
import {
  embeddable,
  type FontCatalog,
  type FontSource,
  fontFilesFor,
} from '../../src/render/fonts';
import { renderPdf } from '../../src/render/pdf';
import { fontSource } from '../support/fonts';
import { readPdf } from '../support/pdf-reader';
import { renderConfig } from '../support/render';

function recordingSource(): { source: FontSource; catalogs: FontCatalog[] } {
  const catalogs: FontCatalog[] = [];
  return {
    catalogs,
    source: {
      catalog: (name) => {
        catalogs.push(name);
        return fontSource.catalog(name);
      },
      bytes: fontSource.bytes,
    },
  };
}

const withTitle = (title: string, labels: 'zh' | 'ui' | 'both' = 'ui') =>
  applyOverrides(DEFAULT_CONFIG, { header: { enabled: true, title, labels } });

describe('fonts for a scene', () => {
  it('keeps pinyin tones and common punctuation on the build-time cut', async () => {
    const { source, catalogs } = recordingSource();
    await fontFilesFor(layout(withTitle('Lǚ Xíng “nǐ hǎo” – lesson 3…')), source);
    expect(catalogs).toEqual(['base']);
  });

  it('needs only the build-time cut for digits, Latin and the fixed labels', async () => {
    const { source, catalogs } = recordingSource();
    const scene = layout(withTitle('Practice sheet, día 1', 'both'));
    const files = await fontFilesFor(scene, source);
    expect(files.map((font) => font.file)).toEqual(
      (await fontSource.catalog('base')).map((font) => font.file),
    );
    expect(catalogs).toEqual(['base']);
  });

  it('adds the slices that cover a title with other Hanzi and other Latin letters', async () => {
    const { source, catalogs } = recordingSource();
    const files = await fontFilesFor(layout(withTitle('汉字练习 Erdős')), source);
    const slices = files.filter((font) => font.file.startsWith('slices/'));
    expect(catalogs).toEqual(['base', 'slices']);
    expect(slices.some((font) => font.file.includes('source-sans-3-latin-ext'))).toBe(true);
    expect(slices.filter((font) => font.file.includes('noto-sans-sc')).length).toBeGreaterThan(0);
  });

  it('draws the on-demand glyphs and embeds only those used', async () => {
    const { bytes, warnings } = await renderConfig(withTitle('汉字练习 nǐ hǎo'));
    const [page] = await readPdf(bytes);
    expect(warnings).toEqual([]);
    expect(page?.texts[0]?.text).toBe('汉字练习 nǐ hǎo');
    expect(bytes.length).toBeLessThan(40_000);
  });

  it('reports characters that no font covers and leaves them out', async () => {
    const config = withTitle('A\u{E000}B');
    const scene = layout(config);
    const fonts = await Promise.all(
      (await fontSource.catalog('base')).map((font) => embeddable(font, fontSource)),
    );
    const { bytes, warnings } = await renderPdf(scene, config.style, fonts, { title: 't' });
    expect(warnings).toEqual([{ code: 'text-glyph-missing', params: { chars: '\u{E000}' } }]);
    const [page] = await readPdf(bytes);
    expect(page?.texts[0]?.text).toBe('AB');
  });

  it('keeps the golden sheet on the build-time cut', async () => {
    const { source, catalogs } = recordingSource();
    await fontFilesFor(layout(resolvePreset('composition-420-tian')), source);
    expect(catalogs).toEqual(['base']);
  });
});
