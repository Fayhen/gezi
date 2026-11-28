import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { validateConfig } from '../../src/core/config/validate';
import { layout } from '../../src/core/layout';
import { COUNTER_SIZE } from '../../src/core/layout/counter';
import { computeGrid } from '../../src/core/layout/grid';
import type { Item } from '../../src/core/scene/types';
import { sheetConfigArbitrary } from '../support/arbitraries';

const ROUNDING = 0.0005;
const RUNS = 200;
const PROPERTY_TIMEOUT_MS = 30_000;

type Bounds = { left: number; top: number; right: number; bottom: number };

function points(item: Item): Array<[number, number]> {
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

function firstItemOutside(items: Item[], bounds: Bounds): Item | undefined {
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
        ] as Array<[number, number]>;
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
});
