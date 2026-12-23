import { describe, expect, it } from 'vitest';

import { layout } from '@/core/layout';
import { computeGrid } from '@/core/layout/grid';
import {
  fillPage,
  fillsPage,
  MODEL_EM_CENTER,
  MODEL_SIZE_RATIO,
  MODEL_TEXT_COLOR,
  traceGray,
} from '@/core/layout/trace';
import { applyOverrides, resolvePreset } from '@/core/presets';
import type { TextItem } from '@/core/scene/types';

import {
  contextReadings,
  modelGlyphs,
  NIHAO,
  nihaoSheet,
  overlayTexts,
  withTrace,
} from '../support/trace';

const GRAY_25 = '#BFBFBF';

function byRow(glyphs: TextItem[]): TextItem[][] {
  const rows = new Map<number, TextItem[]>();
  for (const glyph of glyphs) rows.set(glyph.y, [...(rows.get(glyph.y) ?? []), glyph]);
  return [...rows.values()];
}

describe('calligraphy layout (SPEC-07)', () => {
  it('gives "你好世界" with 1 copy 4 model / gray / empty rows with nǐ hǎo shì jiè', () => {
    const config = nihaoSheet();
    const scene = layout(config, { trace: { readings: contextReadings(NIHAO) } });
    const grid = computeGrid(config);
    expect(scene.pages).toHaveLength(1);
    const overlay = scene.pages[0]?.overlay ?? [];
    const rows = byRow(modelGlyphs(overlay));
    expect(rows).toHaveLength(4);
    rows.forEach((row, index) => {
      expect(row.map((glyph) => [glyph.text, glyph.color])).toEqual([
        [NIHAO[index], MODEL_TEXT_COLOR],
        [NIHAO[index], GRAY_25],
      ]);
    });
    expect(grid.cols).toBeGreaterThan(2);
    const pinyin = overlayTexts(overlay)
      .filter((item) => item.font === 'ui')
      .map((item) => item.text);
    expect(pinyin).toEqual(['nǐ', 'hǎo', 'shì', 'jiè']);
  });

  it('draws the glyph at 85% of the cell, centred on the font body', () => {
    const config = nihaoSheet();
    const grid = computeGrid(config);
    const [first] = modelGlyphs(layout(config).pages[0]?.overlay);
    const size = grid.cell * MODEL_SIZE_RATIO;
    expect(first?.size).toBeCloseTo(size, 3);
    expect(first?.anchor).toBe('middle');
    expect(first?.x).toBeCloseTo((grid.colLefts[0] ?? 0) + grid.cell / 2, 3);
    expect(first?.y).toBeCloseTo(grid.cellTop(0) + grid.cell / 2 + MODEL_EM_CENTER * size, 3);
  });

  it('puts pinyin over each model, on the third line of the band', () => {
    const config = nihaoSheet();
    const grid = computeGrid(config);
    const overlay = layout(config, { trace: { readings: contextReadings(NIHAO) } }).pages[0]
      ?.overlay;
    const pinyin = overlayTexts(overlay).filter((item) => item.font === 'ui');
    const band = config.pinyin.height;
    pinyin.forEach((item, row) => {
      expect(item.x).toBeCloseTo((grid.colLefts[0] ?? 0) + grid.cell / 2, 3);
      expect(item.y).toBeCloseTo((grid.rowTops[row] ?? 0) + (2 * band) / 3, 3);
      expect(item.size).toBeLessThanOrEqual(grid.cell);
    });
  });

  it('turns the gray as light as the opacity asks, without transparency', () => {
    expect(traceGray(0.25)).toBe(GRAY_25);
    expect(traceGray(0.15)).toBe('#D9D9D9');
    expect(traceGray(0.4)).toBe('#999999');
  });

  it('fills the row with gray when there are 0 copies', () => {
    const config = withTrace(resolvePreset('tian-16'), { text: '口', traceCopies: 0 });
    const glyphs = modelGlyphs(layout(config).pages[0]?.overlay);
    expect(glyphs).toHaveLength(computeGrid(config).cols);
    expect(glyphs.slice(1).every((glyph) => glyph.color === GRAY_25)).toBe(true);
  });

  it('repeats the pattern on every row of a character', () => {
    const config = withTrace(resolvePreset('tian-16'), {
      text: '一口',
      rowsPerChar: 3,
      traceCopies: 2,
    });
    const rows = byRow(modelGlyphs(layout(config).pages[0]?.overlay));
    expect(rows.map((row) => row.map((glyph) => glyph.text).join(''))).toEqual([
      '一一一',
      '一一一',
      '一一一',
      '口口口',
      '口口口',
      '口口口',
    ]);
  });

  it('fills pages in order without splitting a character, ignoring config.pages', () => {
    const paper = applyOverrides(resolvePreset('tian-16'), { pages: 7 });
    const config = withTrace(paper, { text: '一二三四五六七', rowsPerChar: 4 });
    const scene = layout(config);
    const rows = computeGrid(config).rows;
    const perPage = Math.floor(rows / 4);
    expect(scene.pages).toHaveLength(Math.ceil(7 / perPage));
    expect(scene.summary.pages).toBe(scene.pages.length);
    const firstPage = byRow(modelGlyphs(scene.pages[0]?.overlay));
    expect(firstPage).toHaveLength(perPage * 4);
    expect(scene.pages.every((page) => page.items.length === scene.pages[0]?.items.length)).toBe(
      true,
    );
  });

  it('reduces rows per character to the rows of a page, with a warning', () => {
    const paper = applyOverrides(resolvePreset('tian-16'), { grid: { rows: 2 } });
    const scene = layout(withTrace(paper, { text: '一二', rowsPerChar: 5 }));
    expect(scene.warnings).toContainEqual({
      code: 'trace-rows-per-char-reduced',
      path: 'trace.rowsPerChar',
      params: { max: 2 },
    });
    expect(scene.pages).toHaveLength(2);
  });

  it('reduces copies to the cells after the model, with a warning', () => {
    const paper = applyOverrides(resolvePreset('tian-16'), { grid: { cols: 4 } });
    const config = withTrace(paper, { text: '口', traceCopies: 12 });
    const scene = layout(config);
    expect(modelGlyphs(scene.pages[0]?.overlay)).toHaveLength(4);
    expect(scene.warnings).toContainEqual({
      code: 'trace-copies-reduced',
      path: 'trace.traceCopies',
      params: { max: 3 },
    });
    expect(config.trace.traceCopies).toBe(12);
  });

  it('says only the model fits on a single-column grid', () => {
    const paper = applyOverrides(resolvePreset('tian-16'), { grid: { cols: 1 } });
    const scene = layout(withTrace(paper, { text: '口', traceCopies: 3 }));
    expect(modelGlyphs(scene.pages[0]?.overlay)).toHaveLength(1);
    expect(scene.warnings).toContainEqual({
      code: 'trace-no-room-for-copies',
      path: 'trace.traceCopies',
    });
    expect(scene.warnings.map((warning) => warning.code)).not.toContain('trace-copies-reduced');
  });

  it('draws every copy that fits without a warning', () => {
    const paper = applyOverrides(resolvePreset('tian-16'), { grid: { cols: 4 } });
    for (const traceCopies of [0, 3]) {
      const scene = layout(withTrace(paper, { text: '口', traceCopies }));
      expect(modelGlyphs(scene.pages[0]?.overlay)).toHaveLength(4);
      expect(scene.warnings.map((warning) => warning.code)).not.toContain('trace-copies-reduced');
    }
  });

  it('stops at 50 pages, with a warning', () => {
    const paper = applyOverrides(resolvePreset('tian-16'), { grid: { rows: 1 } });
    const scene = layout(withTrace(paper, { text: '字'.repeat(60) }));
    expect(scene.pages).toHaveLength(50);
    expect(scene.warnings).toContainEqual({
      code: 'trace-text-truncated',
      path: 'trace.text',
      params: { kept: 50, total: 60, omitted: 10, rowsPerChar: 1 },
    });
  });

  it('gives an empty text one page of empty grid', () => {
    const paper = applyOverrides(resolvePreset('tian-16'), { pages: 3 });
    const scene = layout(withTrace(paper, { text: '' }));
    expect(scene.pages).toHaveLength(1);
    expect(scene.pages[0]?.overlay).toEqual([]);
  });

  it('draws nothing on pinyin lines and asks for a grid with cells', () => {
    const scene = layout(withTrace(resolvePreset('pinyin-lines'), { text: NIHAO }));
    expect(scene.pages.every((page) => page.overlay === undefined)).toBe(true);
    expect(scene.warnings).toContainEqual({ code: 'trace-needs-cells', path: 'grid.kind' });
  });

  it('warns about small cells and pinyin without a band', () => {
    const paper = applyOverrides(resolvePreset('composition-420-tian'), {});
    const scene = layout(withTrace(paper, { text: NIHAO }));
    expect(scene.warnings).toContainEqual({
      code: 'trace-small-cell',
      path: 'grid.cell',
      params: { min: 10, cell: 9, model: 7.7 },
    });
    expect(scene.warnings).toContainEqual({
      code: 'trace-pinyin-needs-band',
      path: 'pinyin.enabled',
    });
    expect(overlayTexts(scene.pages[0]?.overlay).some((item) => item.font === 'ui')).toBe(false);
  });

  it('leaves the scene without trace unchanged', () => {
    const scene = layout(resolvePreset('tian-16'));
    expect(scene.pages.every((page) => !('overlay' in page))).toBe(true);
  });
});

describe('fill the page (SPEC-07)', () => {
  function filledSheet(text: string, grid: { cols?: number; rows?: number } = {}) {
    const paper = withTrace(applyOverrides(resolvePreset('tian-16'), { grid }), { text });
    const geometry = computeGrid(paper);
    return { geometry, config: { ...paper, trace: fillPage(paper.trace, geometry) } };
  }

  it('fills every cell of one page with one character', () => {
    const { geometry, config } = filledSheet('永');
    const scene = layout(config);
    expect(scene.pages).toHaveLength(1);
    const glyphs = modelGlyphs(scene.pages[0]?.overlay);
    expect(new Set(glyphs.map(({ x, y }) => `${x},${y}`)).size).toBe(geometry.cols * geometry.rows);
  });

  it('gives each character its own full page', () => {
    const { geometry, config } = filledSheet('你好世界');
    const pages = layout(config).pages.map((page) => modelGlyphs(page.overlay));
    expect(pages.map((glyphs) => new Set(glyphs.map(({ text }) => text)))).toEqual(
      [...'你好世界'].map((char) => new Set([char])),
    );
    expect(pages.every((glyphs) => glyphs.length === geometry.cols * geometry.rows)).toBe(true);
  });

  it('fills a single-column grid with the model alone, without a warning', () => {
    const { geometry, config } = filledSheet('永', { cols: 1 });
    const scene = layout(config);
    expect(modelGlyphs(scene.pages[0]?.overlay)).toHaveLength(geometry.rows);
    expect(scene.warnings.map(({ path }) => path)).not.toContain('trace.traceCopies');
  });

  it('keeps a valid row count when no row fits', () => {
    const { config } = filledSheet('永');
    expect(fillPage(config.trace, { cols: 0, rows: 0 })).toMatchObject({
      rowsPerChar: 1,
      traceCopies: 0,
    });
  });

  it('knows when the page is already full', () => {
    const { trace } = filledSheet('永').config;
    const grid = { cols: 5, rows: 4 };
    const full = fillPage(trace, grid);
    expect(fillsPage(full, grid)).toBe(true);
    expect(fillsPage({ ...full, traceCopies: 0 }, grid)).toBe(true);
    expect(fillsPage(full, { cols: 4, rows: 3 })).toBe(true);
    expect(fillsPage(full, { cols: 6, rows: 4 })).toBe(false);
    expect(fillsPage(full, { cols: 5, rows: 5 })).toBe(false);
    expect(fillsPage({ ...full, traceCopies: 3 }, grid)).toBe(false);
  });
});
