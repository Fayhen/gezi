import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { MODEL_EM_CENTER, PINYIN_X_HEIGHT_EM } from '@/core/layout/trace';
import { coversCodePoint } from '@/core/trace/coverage';
import { openFont } from '@/render/font-file';
import type { FontFile } from '@/render/fonts';

const ROOT = join(import.meta.dirname, '..', '..');
const FONTS = join(ROOT, 'public', 'fonts');
const GENERATED_STYLES = join(ROOT, 'src', 'styles', 'generated');
const catalog = JSON.parse(readFileSync(join(FONTS, 'model.json'), 'utf8')) as FontFile[];
const coverage = catalog.flatMap((slice) => slice.ranges);

type NameTable = { name: { records: unknown } };

function nameStrings(records: unknown): string[] {
  if (typeof records === 'string') return [records];
  if (records === null || typeof records !== 'object') return [];
  return Object.values(records).flatMap(nameStrings);
}

function expandRange([first, last]: [number, number]): number[] {
  return Array.from({ length: last - first + 1 }, (_, offset) => first + offset);
}

function sliceFor(char: string): FontFile | undefined {
  return catalog.find((slice) => coversCodePoint(slice.ranges, char.codePointAt(0) ?? 0));
}

const MODEL_FAMILY = 'Gezi Model Kai';
const RESERVED_NAME = /LXGW|霞鹜|霞鶩|落霞孤/;

describe('model font slices (LXGW WenKai GB)', () => {
  it('covers simplified, traditional, rare and the SPEC-07 check characters', () => {
    for (const char of '你好世界一口鹰的着行了學習書寫讀龍齉') {
      expect(coversCodePoint(coverage, char.codePointAt(0) ?? 0), char).toBe(true);
    }
  });

  it('has a glyph for every code point its catalog claims', () => {
    for (const slice of catalog.slice(0, 20)) {
      const font = openFont(readFileSync(join(FONTS, slice.file)));
      for (const [first, last] of slice.ranges) {
        expect(font.hasGlyphForCodePoint(first), `${slice.file} U+${first.toString(16)}`).toBe(
          true,
        );
        expect(font.hasGlyphForCodePoint(last), `${slice.file} U+${last.toString(16)}`).toBe(true);
      }
    }
  });

  it('renames every slice, since the OFL reserves the LXGW names for the original font', () => {
    catalog.forEach((slice, index) => {
      const sfnt = openFont(readFileSync(join(FONTS, slice.file)));
      const woff2 = openFont(readFileSync(join(GENERATED_STYLES, 'model', `model-${index}.woff2`)));
      for (const font of [sfnt, woff2]) {
        expect(font.familyName, slice.file).toBe(MODEL_FAMILY);
        expect(font.postscriptName, slice.file).toBe(slice.postscriptName);
        const names = nameStrings((font as unknown as NameTable).name.records);
        const notCopyright = names.filter((text) => text !== font.copyright);
        expect(notCopyright.length, slice.file).toBeGreaterThan(0);
        for (const text of notCopyright) expect(text, slice.file).not.toMatch(RESERVED_NAME);
      }
    });
  });

  it('puts each code point in one slice only', () => {
    const codePoints = catalog.flatMap((slice) => slice.ranges.flatMap(expandRange));
    expect(new Set(codePoints).size).toBe(codePoints.length);
    expect(codePoints.length).toBeGreaterThan(20_000);
  });

  it('leaves the space and Latin out, so the preview never downloads a slice for line metrics', () => {
    for (const char of ' Aa0nǐ') expect(sliceFor(char), JSON.stringify(char)).toBeUndefined();
  });

  it('publishes a Han-only coverage table that matches the slices', () => {
    const table = JSON.parse(readFileSync(join(FONTS, 'model-coverage.json'), 'utf8')) as [
      number,
      number,
    ][];
    const tableCodePoints = table.flatMap(expandRange);
    const inSlices = catalog
      .flatMap((slice) => slice.ranges.flatMap(expandRange))
      .sort((a, b) => a - b);
    expect(tableCodePoints).toEqual(inSlices);
    const scriptHan = /\p{Script=Han}/u;
    expect(inSlices.every((codePoint) => scriptHan.test(String.fromCodePoint(codePoint)))).toBe(
      true,
    );
  });

  it('centres glyphs on the ideographic body the layout assumes', () => {
    const slice = sliceFor('口');
    const font = openFont(readFileSync(join(FONTS, slice?.file ?? '')));
    const os2 = (
      font as unknown as Record<'OS/2', { typoAscender: number; typoDescender: number }>
    )['OS/2'];
    const center = (os2.typoAscender + os2.typoDescender) / 2 / font.unitsPerEm;
    expect(MODEL_EM_CENTER).toBeCloseTo(center, 3);
  });
});

describe('pinyin font (Source Sans 3 build-time cut)', () => {
  const pinyinFont = openFont(readFileSync(join(FONTS, 'ui-latin-ext.ttf')));
  const latin = openFont(readFileSync(join(FONTS, 'ui-latin.ttf')));
  const hasGlyph = (char: string) =>
    [pinyinFont, latin].some((font) => font.hasGlyphForCodePoint(char.codePointAt(0) ?? 0));

  it('has ǖ ǘ ǚ ǜ and ü, lower and upper case', () => {
    for (const char of 'ǖǘǚǜüǕǗǙǛÜ') expect(hasGlyph(char), char).toBe(true);
  });

  it('has the x-height the layout assumes for the pinyin band', () => {
    expect(PINYIN_X_HEIGHT_EM).toBeCloseTo(latin.xHeight / latin.unitsPerEm, 3);
  });
});
