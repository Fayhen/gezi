import { decodePDFRawStream, PDFDict, PDFDocument, PDFName, PDFRawStream } from '@cantoo/pdf-lib';
import { describe, expect, it } from 'vitest';

import type { SheetConfig } from '@/core/config/schema';
import type { LayoutOptions } from '@/core/layout';
import { applyOverrides, resolvePreset } from '@/core/presets';
import type {
  Item,
  LineItem,
  Page,
  PathItem,
  RectItem,
  StyleKey,
  TextItem,
} from '@/core/scene/types';
import { openFont } from '@/render/font-file';
import { lineCapFor } from '@/render/stroke';

import { type ReadPath, type ReadText, readPdf } from '../support/pdf-reader';
import { renderConfig } from '../support/render';
import { parsePath, strokeData, strokeIndex } from '../support/strokes';
import { contextReadings, NIHAO, nihaoSheet, overlayPaths, withTrace } from '../support/trace';

const TOLERANCE_MM = 0.01;
const BUTT_CAP = 0;
const ROUND_CAP = 1;

type Case = { config: SheetConfig; options?: LayoutOptions };

const CASES: Record<string, Case> = {
  'golden #1 (composition-420-tian)': { config: resolvePreset('composition-420-tian') },
  'golden #2 (tian-16)': { config: resolvePreset('tian-16') },
  'mi with dotted guides, pinyin, header and ruler': {
    config: applyOverrides(resolvePreset('tian-16'), {
      grid: { kind: 'mi', rows: 'auto', rowGap: 4 },
      pinyin: { enabled: true, height: 8 },
      style: { guide: { pattern: 'dotted' } },
      header: { enabled: true, title: '汉字练习', labels: 'both' },
      counter: { enabled: true, every: 11 },
      ruler: true,
      pages: 2,
    }),
  },
  'calligraphy "你好世界" with pinyin (SPEC-07)': {
    config: nihaoSheet(),
    options: { trace: { readings: contextReadings(NIHAO) } },
  },
  'calligraphy 一口鹰的 over two pages': {
    config: withTrace(applyOverrides(resolvePreset('tian-16'), { grid: { rows: 6 } }), {
      text: '一口鹰的',
      rowsPerChar: 3,
      traceCopies: 0,
    }),
  },
  'calligraphy "你好" with stroke order (M6)': {
    config: withTrace(nihaoSheet(), { text: '你好', traceCopies: 1, strokeOrder: true }),
    options: {
      trace: {
        readings: contextReadings('你好'),
        strokes: strokeData('你好'),
        strokeIndex: strokeIndex(),
      },
    },
  },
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

type DecodedGlyph = { components?: Array<{ glyphID: number }> } | null;

// Glifos que nenhum glifo composto usa como componente, sem contar o .notdef: são os desenhados.
function standaloneGlyphs(font: ReturnType<typeof openFont>): number {
  const ids = Array.from({ length: font.numGlyphs - 1 }, (_, index) => index + 1);
  const components = new Set(
    ids.flatMap((id) => {
      const glyph = font.getGlyph(id) as unknown as { _decode: () => DecodedGlyph };
      return glyph._decode()?.components?.map((component) => component.glyphID) ?? [];
    }),
  );
  return ids.filter((id) => !components.has(id)).length;
}

async function embeddedFonts(bytes: Uint8Array) {
  const document = await PDFDocument.load(bytes);
  const fonts: Array<{ name: string; standalone: number }> = [];
  let images = 0;
  for (const [, object] of document.context.enumerateIndirectObjects()) {
    const dict = object instanceof PDFRawStream ? object.dict : object;
    if (!(dict instanceof PDFDict)) continue;
    if (dict.get(PDFName.of('Subtype')) === PDFName.of('Image')) images++;
    if (dict.get(PDFName.of('Type')) !== PDFName.of('FontDescriptor')) continue;
    const file = dict.lookup(PDFName.of('FontFile2'));
    if (!(file instanceof PDFRawStream)) continue;
    const font = openFont(decodePDFRawStream(file).decode());
    fonts.push({
      name: String(dict.get(PDFName.of('FontName'))),
      standalone: standaloneGlyphs(font),
    });
  }
  return { fonts, images };
}

function pageTexts(page: Page | undefined): TextItem[] {
  return [...(page?.items ?? []), ...(page?.overlay ?? [])].filter(
    (item): item is TextItem => item.t === 'text',
  );
}

describe.each(Object.entries(CASES))('PDF of %s', (_, { config, options }) => {
  const rendered = renderConfig(config, options);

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
      const texts = pageTexts(scene.pages[pageIndex]);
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

  it('uses the native dash operator and fills only the stroke order', async () => {
    const { scene, bytes } = await rendered;
    const [page] = await readPdf(bytes);
    const operators = new Set(page?.operators);
    expect(operators.has('setDash')).toBe(true);
    for (const filled of ['eoFill', 'fillStroke', 'eoFillStroke']) {
      expect(operators.has(filled)).toBe(false);
    }
    expect(page?.fills.length ?? 0).toBe(overlayPaths(scene.pages[0]?.overlay).length);
  });

  it('fills every stroke order path at the scene position and colour, within 0.01 mm', async () => {
    const { scene, bytes } = await rendered;
    const pages = await readPdf(bytes);
    pages.forEach((page, pageIndex) => {
      const expected: PathItem[] = overlayPaths(scene.pages[pageIndex]?.overlay);
      expect(page.fills).toHaveLength(expected.length);
      expected.forEach((path, index) => {
        const fill = page.fills[index];
        expect(fill?.color).toBe(path.fill.toUpperCase());
        const segments = parsePath(path.d);
        expect(fill?.segments.map(([op]) => op)).toEqual(segments.map(([op]) => op));
        const actual = fill?.segments.flatMap(([, ...values]) => values) ?? [];
        const wanted = segments.flatMap(([, ...values]) => values);
        expect(
          Math.max(...actual.map((value, at) => Math.abs(value - (wanted[at] ?? 0)))),
        ).toBeLessThanOrEqual(TOLERANCE_MM);
      });
    });
  });

  it('holds only vectors and subset fonts, with no raster image', async () => {
    const { bytes } = await rendered;
    const pages = await readPdf(bytes);
    for (const page of pages) {
      expect(page.operators.filter((name) => /Image/.test(name))).toEqual([]);
    }
    const { fonts, images } = await embeddedFonts(bytes);
    expect(images).toBe(0);
    for (const font of fonts) {
      expect(font.name).toMatch(/^\/[A-Z]{6}\+(SourceSans3|NotoSansSC|GeziModelKai)-Regular$/);
    }
    // Contar glifos não basta: ǐ e ǎ são compostos e trazem os componentes para o subconjunto.
    const used = new Set(
      pages.flatMap((page) => [...page.glyphsByFont.values()].flatMap((glyphs) => [...glyphs])),
    );
    expect(fonts.reduce((sum, font) => sum + font.standalone, 0)).toBe(used.size);
  });
});
