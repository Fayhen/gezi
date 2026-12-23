import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { MAX_PAGES } from '@/core/config/limits';
import { validateConfig } from '@/core/config/validate';
import { layout } from '@/core/layout';
import { COUNTER_SIZE } from '@/core/layout/counter';
import { computeGrid } from '@/core/layout/grid';
import { STROKE_FRAME_GAP_RATIO } from '@/core/layout/stroke-order';
import { fillPage, MODEL_TEXT_COLOR } from '@/core/layout/trace';
import type { Item, OverlayItem, Page, PathItem } from '@/core/scene/types';
import { traceCharacters } from '@/core/trace/characters';

import { sheetConfigArbitrary, traceConfigArbitrary } from '../support/arbitraries';
import { pathPoints, strokeData, strokeIndex } from '../support/strokes';
import { bandMasks, frameOutlines, modelGlyphs, overlayTexts, strokePaths } from '../support/trace';

const TRACE_HAN = '你好世界着行了鹰一口的學習';

// Meio passo do roundMm (0,001 mm), mais a folga do ponto flutuante: um valor como 19,4625
// arredonda para 19,463, e a diferença passa de 0,0005 por 1e-15.
const ROUNDING = 0.0005 + 1e-9;
const RUNS = 200;
const PROPERTY_TIMEOUT_MS = 30_000;

type Bounds = { left: number; top: number; right: number; bottom: number };

type Drawn = Item | OverlayItem;

function points(item: Drawn): [number, number][] {
  if (item.t === 'path') return pathPoints(item.d);
  if (item.t === 'line') {
    return [
      [item.x1, item.y1],
      [item.x2, item.y2],
    ];
  }
  if (item.t === 'rect') {
    return [
      [item.x, item.y],
      [item.x + item.w, item.y + item.h],
    ];
  }
  return [[item.x, item.y]];
}

function isCounter(item: Item): boolean {
  return item.t === 'text' && item.anchor === 'end' && item.size === COUNTER_SIZE;
}

function firstItemOutside(items: Drawn[], bounds: Bounds): Drawn | undefined {
  return items.find((item) => !points(item).every((point) => inside(point, bounds)));
}

function inside([x, y]: [number, number], bounds: Bounds): boolean {
  return (
    x >= bounds.left - ROUNDING &&
    x <= bounds.right + ROUNDING &&
    y >= bounds.top - ROUNDING &&
    y <= bounds.bottom + ROUNDING
  );
}

// Os caracteres de uma página, um por grupo de rowsPerChar linhas com o mesmo modelo.
function placedCharacters(page: Page, rowsPerChar: number): string[] {
  const models = overlayTexts(page.overlay)
    .filter((item) => item.font === 'model' && item.color === MODEL_TEXT_COLOR)
    .sort((a, b) => a.y - b.y);
  expect(models.length % rowsPerChar).toBe(0);
  const groups = Array.from({ length: models.length / rowsPerChar }, (_, index) =>
    models.slice(index * rowsPerChar, (index + 1) * rowsPerChar),
  );
  return groups.map((group) => {
    const texts = new Set(group.map((model) => model.text));
    expect(texts.size).toBe(1);
    return group[0]?.text ?? '';
  });
}

describe('layout properties', { timeout: PROPERTY_TIMEOUT_MS }, () => {
  it('generates only valid configs', () => {
    fc.assert(
      fc.property(sheetConfigArbitrary, (config) => {
        expect(validateConfig(config).ok).toBe(true);
      }),
      { numRuns: RUNS },
    );
  });

  it('keeps every item inside the printable area, and counters inside the page', () => {
    fc.assert(
      fc.property(sheetConfigArbitrary, (generated) => {
        const config = { ...generated, ruler: false };
        const grid = computeGrid(config);
        const { margins } = config.page;
        const bounds: Bounds = {
          left: margins.left,
          top: margins.top,
          right: grid.page.width - margins.right,
          bottom: grid.page.height - margins.bottom,
        };
        const pageBounds: Bounds = {
          left: 0,
          top: 0,
          right: grid.page.width,
          bottom: grid.page.height,
        };
        for (const page of layout(config).pages) {
          const counters = page.items.filter(isCounter);
          const others = page.items.filter((item) => !isCounter(item));
          expect(firstItemOutside(others, bounds)).toBeUndefined();
          expect(firstItemOutside(counters, pageBounds)).toBeUndefined();
        }
      }),
      { numRuns: RUNS },
    );
  });

  it('keeps every cell inside the usable area, without overlaps', () => {
    fc.assert(
      fc.property(sheetConfigArbitrary, (config) => {
        const grid = computeGrid(config);
        const area: Bounds = {
          left: grid.area.x,
          top: grid.area.y,
          right: grid.area.x + grid.area.w,
          bottom: grid.area.y + grid.area.h,
        };
        const block = [
          [grid.block.x, grid.block.y],
          [grid.block.x + grid.block.w, grid.block.y + grid.block.h],
        ] as [number, number][];
        if (grid.rows > 0) {
          for (const corner of block) expect(inside(corner, area)).toBe(true);
        }
        grid.colLefts.slice(1).forEach((left, index) => {
          expect(left).toBeGreaterThanOrEqual((grid.colLefts[index] ?? 0) + grid.cell - ROUNDING);
        });
        grid.rowTops.slice(1).forEach((top, index) => {
          expect(top).toBeGreaterThanOrEqual(
            (grid.rowTops[index] ?? 0) + grid.rowHeight - ROUNDING,
          );
        });
      }),
      { numRuns: RUNS },
    );
  });

  it('keeps the check ruler on the page', () => {
    fc.assert(
      fc.property(sheetConfigArbitrary, (generated) => {
        const config = { ...generated, ruler: true };
        const [page] = layout(config).pages;
        if (!page) return;
        const bounds: Bounds = { left: 0, top: 0, right: page.width, bottom: page.height };
        expect(firstItemOutside(page.items, bounds)).toBeUndefined();
      }),
      { numRuns: RUNS },
    );
  });

  it('is deterministic', () => {
    fc.assert(
      fc.property(sheetConfigArbitrary, (config) => {
        expect(layout(structuredClone(config))).toEqual(layout(config));
      }),
      { numRuns: 50 },
    );
  });

  const tracedSheet = fc
    .tuple(sheetConfigArbitrary, traceConfigArbitrary)
    .filter(([config]) => config.grid.kind !== 'none')
    .map(([config, trace]) => ({ ...config, ruler: false, trace }));

  it('keeps calligraphy characters inside the printable area', () => {
    fc.assert(
      fc.property(tracedSheet, (config) => {
        const grid = computeGrid(config);
        const { margins } = config.page;
        const bounds: Bounds = {
          left: margins.left,
          top: margins.top,
          right: grid.page.width - margins.right,
          bottom: grid.page.height - margins.bottom,
        };
        for (const page of layout(config).pages) {
          expect(firstItemOutside(page.overlay ?? [], bounds)).toBeUndefined();
        }
      }),
      { numRuns: RUNS },
    );
  });

  const strokeSources = { trace: { strokes: strokeData(TRACE_HAN), strokeIndex: strokeIndex() } };

  // Cada traço cabe inteiro num quadrado de quadro da faixa de alguma linha, então os quadros
  // ficam na faixa, dentro da linha, e nunca se sobrepõem (há espaço entre eles).
  function frameSlotOf(path: PathItem, grid: ReturnType<typeof computeGrid>): string | undefined {
    const band = grid.band;
    const left = grid.colLefts[1];
    const right = (grid.colLefts.at(-1) ?? 0) + grid.cell;
    if (!band || left === undefined) return undefined;
    const pts = pathPoints(path.d);
    const minX = Math.min(...pts.map(([x]) => x));
    const maxX = Math.max(...pts.map(([x]) => x));
    const minY = Math.min(...pts.map(([, y]) => y));
    const maxY = Math.max(...pts.map(([, y]) => y));
    const row = grid.rowTops.findIndex(
      (top) => minY >= top - ROUNDING && maxY <= top + band.height + ROUNDING,
    );
    const pitch = band.height * (1 + STROKE_FRAME_GAP_RATIO);
    const slot = Math.floor((minX - left + ROUNDING) / pitch);
    const slotLeft = left + slot * pitch;
    const fits =
      row >= 0 &&
      minX >= slotLeft - ROUNDING &&
      maxX <= slotLeft + band.height + ROUNDING &&
      maxX <= right + ROUNDING;
    return fits ? `${row}|${slot}` : undefined;
  }

  // A máscara branca da faixa não pode cobrir nenhuma célula, nem a borda de cima nem a de baixo.
  function overlapsCells(mask: PathItem, grid: ReturnType<typeof computeGrid>): boolean {
    const ys = pathPoints(mask.d).map(([, y]) => y);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    return Array.from({ length: grid.rows }, (_, row) => grid.cellTop(row)).some(
      (cellTop) => top < cellTop + grid.cell - ROUNDING && bottom > cellTop + ROUNDING,
    );
  }

  it(
    'keeps stroke order frames in the pinyin band, inside the row, without overlaps',
    () => {
      fc.assert(
        fc.property(tracedSheet, (sheet) => {
          const config = {
            ...sheet,
            pinyin: { ...sheet.pinyin, enabled: true },
            trace: { ...sheet.trace, strokeOrder: true },
          };
          const grid = computeGrid(config);
          for (const page of layout(config, strokeSources).pages) {
            const paths = [...strokePaths(page.overlay), ...frameOutlines(page.overlay)];
            expect(paths.filter((path) => frameSlotOf(path, grid) === undefined)).toEqual([]);
            expect(bandMasks(page.overlay).filter((mask) => overlapsCells(mask, grid))).toEqual([]);
          }
        }),
        { numRuns: RUNS },
      );
    },
    PROPERTY_TIMEOUT_MS,
  );

  it('fills pages in order and never splits a character across pages', () => {
    fc.assert(
      fc.property(tracedSheet, (config) => {
        const grid = computeGrid(config);
        if (grid.rows === 0) return;
        const rowsPerChar = Math.min(config.trace.rowsPerChar, grid.rows);
        const placed = layout(config).pages.flatMap((page) => placedCharacters(page, rowsPerChar));
        const expected = traceCharacters(config.trace).characters.map(({ char }) => char);
        expect(placed).toEqual(expected.slice(0, placed.length));
        expect(placed.length).toBe(
          Math.min(expected.length, 50 * Math.floor(grid.rows / rowsPerChar)),
        );
      }),
      { numRuns: RUNS },
    );
  });

  it('fills every cell with one page per character after "Fill the page"', () => {
    fc.assert(
      fc.property(tracedSheet, (config) => {
        const grid = computeGrid(config);
        if (grid.rows === 0) return;
        const filled = { ...config, trace: fillPage(config.trace, grid) };
        const { characters } = traceCharacters(filled.trace);
        const drawn = layout(filled).pages.map((page) => modelGlyphs(page.overlay));
        expect(drawn).toHaveLength(Math.max(1, Math.min(characters.length, MAX_PAGES)));
        if (characters.length === 0) return;
        drawn.forEach((glyphs, page) => {
          expect(glyphs).toHaveLength(grid.cols * grid.rows);
          expect(new Set(glyphs.map(({ text }) => text))).toEqual(
            new Set([characters[page]?.char]),
          );
        });
      }),
      { numRuns: RUNS },
    );
  });
});
