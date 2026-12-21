import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { CHINESE_HEADER_LABELS } from '@/core/layout/header';
import { coversCodePoint } from '@/core/trace/coverage';
import { GRID_NAMES } from '@/i18n/grid-names';
import { KAI_TEXT } from '@/i18n/kai-text';
import { openFont } from '@/render/font-file';
import type { FontFile } from '@/render/fonts';

const ROOT = join(import.meta.dirname, '..', '..');
const KAI_DIR = join(ROOT, 'src', 'styles', 'generated', 'kai');
const MODEL_DIR = join(ROOT, 'public', 'fonts');
const MAX_BYTES = 20 * 1024;

const files = readdirSync(KAI_DIR).filter((file) => file.endsWith('.woff2'));
const fonts = files.map((file) => openFont(readFileSync(join(KAI_DIR, file))));
const modelCatalog = JSON.parse(readFileSync(join(MODEL_DIR, 'model.json'), 'utf8')) as FontFile[];

function interfaceGlyphPath(char: string): string | undefined {
  const codePoint = char.codePointAt(0) ?? 0;
  const font = fonts.find((candidate) => candidate.hasGlyphForCodePoint(codePoint));
  return font?.glyphForCodePoint(codePoint)?.path.toSVG();
}

function modelGlyphPath(char: string): string {
  const codePoint = char.codePointAt(0) ?? 0;
  const slice = modelCatalog.find((candidate) => coversCodePoint(candidate.ranges, codePoint));
  const font = openFont(readFileSync(join(MODEL_DIR, slice?.file ?? '')));
  return font.glyphForCodePoint(codePoint)?.path.toSVG() ?? '';
}

describe('interface kai font cut (Gezi Kai)', () => {
  it('covers every Hanzi the interface writes in kai', () => {
    const shown = [
      ...Object.values(GRID_NAMES).flatMap((grid) => [grid.name, grid.compact, grid.glyph]),
      ...Object.values(CHINESE_HEADER_LABELS),
    ].join('');
    for (const char of shown) {
      expect(KAI_TEXT, char).toContain(char);
      expect(interfaceGlyphPath(char), char).toBeDefined();
    }
    for (const char of KAI_TEXT) expect(interfaceGlyphPath(char), char).toBeDefined();
  });

  it('covers the space, so its faces set the line metrics where the interface writes Hanzi', () => {
    expect(interfaceGlyphPath(' ')).toBeDefined();
  });

  it('stays a small cut, not the model font', () => {
    const bytes = files.reduce((sum, file) => sum + statSync(join(KAI_DIR, file)).size, 0);
    expect(bytes).toBeLessThan(MAX_BYTES);
    const characters = fonts.reduce((sum, font) => sum + font.characterSet.length, 0);
    expect(characters).toBeLessThan(KAI_TEXT.length + 10);
  });

  it('draws the same forms as the model font, so 文 方 音 字 宫 match the sheet', () => {
    for (const char of '文方音字宫') {
      expect(interfaceGlyphPath(char), char).toBe(modelGlyphPath(char));
    }
  });

  it('is renamed, since LXGW reserves its names', () => {
    for (const font of fonts) expect(font.familyName).toBe('Gezi Kai');
  });
});
