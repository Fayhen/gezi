import { decodePDFRawStream, PDFDict, PDFDocument, PDFName, PDFRawStream } from '@cantoo/pdf-lib';
import { describe, expect, it } from 'vitest';
import type { SheetConfig } from '../../src/core/config/schema';
import { applyOverrides, resolvePreset } from '../../src/core/presets';
import type { Item, LineItem, RectItem, StyleKey, TextItem } from '../../src/core/scene/types';
import { openFont } from '../../src/render/font-file';
import { lineCapFor } from '../../src/render/stroke';
import { type ReadPath, type ReadText, readPdf } from '../support/pdf-reader';
import { renderConfig } from '../support/render';

const TOLERANCE_MM = 0.01;
const BUTT_CAP = 0;
const ROUND_CAP = 1;

const CASES: Record<string, SheetConfig> = {
  'golden #1 (composition-420-tian)': resolvePreset('composition-420-tian'),
  'golden #2 (tian-16)': resolvePreset('tian-16'),
  'mi with dotted guides, pinyin, header and ruler': applyOverrides(resolvePreset('tian-16'), {
    grid: { kind: 'mi', rows: 'auto', rowGap: 4 },
    pinyin: { enabled: true, height: 8 },
    style: { guide: { pattern: 'dotted' } },
    header: { enabled: true, title: '汉字练习', labels: 'both' },
    counter: { enabled: true, every: 11 },
    ruler: true,
    pages: 2,
  }),
};

type StrokedItem = LineItem | RectItem;
type ExpectedGroup = { style: StyleKey; dash: LineItem['dash']; items: StrokedItem[] };

function expectedGroups(items: Item[]): ExpectedGroup[] {
  const groups = new Map<string, ExpectedGroup>();
  for (const item of items) {
    if (item.t === 'text') continue;
    const dash = item.t === 'line' ? item.dash : undefined;
    const key = `${item.style}|${dash?.join(' ') ?? ''}`;
    const group = groups.get(key) ?? { style: item.style, dash, items: [] };
    group.items.push(item);
    groups.set(key, group);
  }
  return [...groups.values()];
}

function expectClose(actual: number, expected: number, what: string) {
  expect(Math.abs(actual - expected), `${what}: ${actual} vs ${expected}`).toBeLessThanOrEqual(
    TOLERANCE_MM,
  );
}

function expectShapes(path: ReadPath, group: ExpectedGroup) {
  expect(path.shapes).toHaveLength(group.items.length);
  group.items.forEach((item, index) => {
    const shape = path.shapes[index];
    expect(shape?.t).toBe(item.t);
    if (item.t === 'line' && shape?.t === 'line') {
      expectClose(shape.x1, item.x1, 'x1');
      expectClose(shape.y1, item.y1, 'y1');
      expectClose(shape.x2, item.x2, 'x2');
      expectClose(shape.y2, item.y2, 'y2');
    }
    if (item.t === 'rect' && shape?.t === 'rect') {
      expectClose(shape.x, item.x, 'x');
      expectClose(shape.y, item.y, 'y');
      expectClose(shape.w, item.w, 'w');
      expectClose(shape.h, item.h, 'h');
    }
  });
}

function anchorPoint(text: ReadText, anchor: TextItem['anchor']): number {
  if (anchor === 'start') return text.start;
  if (anchor === 'end') return text.end;
  return (text.start + text.end) / 2;
}

async function embeddedFonts(bytes: Uint8Array) {
  const document = await PDFDocument.load(bytes);
  const fonts: Array<{ name: string; glyphs: number }> = [];
  let images = 0;
  for (const [, object] of document.context.enumerateIndirectObjects()) {
    const dict = object instanceof PDFRawStream ? object.dict : object;
    if (!(dict instanceof PDFDict)) continue;
    if (dict.get(PDFName.of('Subtype')) === PDFName.of('Image')) images++;
    if (dict.get(PDFName.of('Type')) !== PDFName.of('FontDescriptor')) continue;
    const file = dict.lookup(PDFName.of('FontFile2'));
    if (!(file instanceof PDFRawStream)) continue;
    const font = openFont(decodePDFRawStream(file).decode());
    fonts.push({ name: String(dict.get(PDFName.of('FontName'))), glyphs: font.numGlyphs });
  }
  return { fonts, images };
}

describe.each(Object.entries(CASES))('PDF of %s', (_, config) => {
  const rendered = renderConfig(config);

  it('draws every line and rectangle at the scene position, within 0.01 mm', async () => {
    const { scene, bytes } = await rendered;
    const pages = await readPdf(bytes);
    expect(pages).toHaveLength(scene.pages.length);
    pages.forEach((page, pageIndex) => {
      const groups = expectedGroups(scene.pages[pageIndex]?.items ?? []);
      expect(page.paths).toHaveLength(groups.length);
      groups.forEach((group, index) => {
        const path = page.paths[index];
        if (!path) throw new Error('missing path');
        const style = config.style[group.style];
        const cap = lineCapFor(group.style, config.style) === 'round' ? ROUND_CAP : BUTT_CAP;
        expect(path.stroke.color).toBe(style.color.toUpperCase());
        expectClose(path.stroke.width, style.width, 'stroke width');
        expect(path.stroke.cap).toBe(cap);
        expect(path.stroke.dash).toHaveLength(group.dash?.length ?? 0);
        for (const [dashIndex, value] of (group.dash ?? []).entries()) {
          expectClose(path.stroke.dash[dashIndex] ?? Number.NaN, value, 'dash');
        }
        expectShapes(path, group);
      });
    });
  });

  it('writes every text at its anchor, size and colour', async () => {
    const { scene, bytes, warnings } = await rendered;
    const pages = await readPdf(bytes);
    expect(warnings).toEqual([]);
    pages.forEach((page, pageIndex) => {
      const texts = (scene.pages[pageIndex]?.items ?? []).filter(
        (item): item is TextItem => item.t === 'text',
      );
      expect(page.texts.map((text) => text.text)).toEqual(texts.map((text) => text.text));
      texts.forEach((expected, index) => {
        const actual = page.texts[index];
        if (!actual) throw new Error('missing text');
        expectClose(anchorPoint(actual, expected.anchor), expected.x, `x of ${expected.text}`);
        expectClose(actual.y, expected.y, `y of ${expected.text}`);
        expectClose(actual.size, expected.size, `size of ${expected.text}`);
        expect(actual.color).toBe(expected.color.toUpperCase());
      });
    });
  });

  it('uses the native dash operator and no filled shapes', async () => {
    const [page] = await readPdf((await rendered).bytes);
    const operators = new Set(page?.operators);
    expect(operators.has('setDash')).toBe(true);
    for (const filled of ['fill', 'eoFill', 'fillStroke', 'eoFillStroke']) {
      expect(operators.has(filled)).toBe(false);
    }
  });

  it('holds only vectors and subset fonts, with no raster image', async () => {
    const { bytes } = await rendered;
    const pages = await readPdf(bytes);
    for (const page of pages) {
      expect(page.operators.filter((name) => /Image/.test(name))).toEqual([]);
    }
    const { fonts, images } = await embeddedFonts(bytes);
    expect(images).toBe(0);
    const usedGlyphs = [...(pages[0]?.glyphsByFont.values() ?? [])].reduce(
      (sum, glyphs) => sum + glyphs.size,
      0,
    );
    for (const font of fonts) {
      expect(font.name).toMatch(/^\/[A-Z]{6}\+(SourceSans3|NotoSansSC)-Regular$/);
    }
    const notdefPerFont = 1;
    expect(fonts.reduce((sum, font) => sum + font.glyphs, 0)).toBe(
      usedGlyphs + notdefPerFont * fonts.length,
    );
  });
});
