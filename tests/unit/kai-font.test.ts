import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as fontkit from '@cantoo/fontkit';
import { describe, expect, it } from 'vitest';
import { CHINESE_HEADER_LABELS } from '../../src/core/layout/header';
import { GRID_NAMES } from '../../src/i18n/grid-names';
import { KAI_TEXT } from '../../src/i18n/kai-text';

const KAI_FONT = join(
  import.meta.dirname,
  '..',
  '..',
  'src',
  'styles',
  'generated',
  'ui-kai.woff2',
);

describe('interface kai font cut', () => {
  const font = fontkit.create(readFileSync(KAI_FONT)) as fontkit.Font;

  it('covers every Hanzi the interface writes in kai', () => {
    const shown = [
      ...Object.values(GRID_NAMES).flatMap((grid) => [grid.name, grid.compact, grid.glyph]),
      ...Object.values(CHINESE_HEADER_LABELS),
    ].join('');
    for (const char of shown) {
      expect(KAI_TEXT, char).toContain(char);
      expect(font.hasGlyphForCodePoint(char.codePointAt(0) ?? 0), char).toBe(true);
    }
  });

  it('stays a small cut, not the 7 MB model font', () => {
    expect(readFileSync(KAI_FONT).length).toBeLessThan(20_000);
    expect(font.characterSet.length).toBeLessThan(KAI_TEXT.length + 10);
  });
});
