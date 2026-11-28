import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../../src/core/config/defaults';
import type { SheetConfig } from '../../src/core/config/schema';
import { computeGrid } from '../../src/core/layout/grid';
import { applyOverrides, type PresetOverrides, resolvePreset } from '../../src/core/presets';

const config = (overrides: PresetOverrides): SheetConfig =>
  applyOverrides(DEFAULT_CONFIG, overrides);

describe('computeGrid', () => {
  it('fits 20 × 21 cells of 9 mm on the reference composition sheet', () => {
    const grid = computeGrid(resolvePreset('composition-420-tian'));
    expect(grid).toMatchObject({ cols: 20, rows: 21, cell: 9 });
    expect(grid.block.x).toBeCloseTo(15, 9);
    expect(grid.block.y).toBeCloseTo(14.266, 9);
  });

  it('centres tian-16 on both axes', () => {
    const grid = computeGrid(resolvePreset('tian-16'));
    expect(grid).toMatchObject({ cols: 11, rows: 15 });
    expect(grid.block.x).toBeCloseTo(17, 9);
    expect(grid.block.y).toBeCloseTo(28.5, 9);
    expect(grid.block.w).toBeCloseTo(176, 9);
    expect(grid.block.h).toBeCloseTo(240, 9);
  });

  it('swaps width and height in landscape', () => {
    const grid = computeGrid(config({ page: { orientation: 'landscape' } }));
    expect(grid.page).toEqual({ width: 297, height: 210 });
  });

  it('reduces fixed columns and rows that do not fit, with warnings', () => {
    const grid = computeGrid(config({ grid: { cols: 40, rows: 40 } }));
    expect(grid).toMatchObject({ cols: 11, rows: 16 });
    expect(grid.warnings).toEqual([
      { code: 'cols-reduced', path: 'grid.cols', params: { max: 11 } },
      { code: 'rows-reduced', path: 'grid.rows', params: { max: 16 } },
    ]);
  });

  it('stretches the cell to fill the width', () => {
    const grid = computeGrid(config({ grid: { fit: 'fill-width', colGap: 2 } }));
    expect(grid.cols).toBe(10);
    expect(grid.cell).toBeCloseTo((180 - 9 * 2) / 10, 9);
    expect(grid.block.w).toBeCloseTo(180, 9);
  });

  it('reserves the header band above the grid', () => {
    const grid = computeGrid(config({ header: { enabled: true } }));
    expect(grid.header).toEqual({ x: 15, y: 15, w: 180, h: 12 });
    expect(grid.area).toEqual({ x: 15, y: 27, w: 180, h: 255 });
  });

  it('adds the pinyin band to the row height and puts cells under it', () => {
    const grid = computeGrid(config({ pinyin: { enabled: true, height: 8, gapToGrid: 1 } }));
    expect(grid.rowHeight).toBe(25);
    expect(grid.rows).toBe(10);
    expect(grid.cellTop(0)).toBe(24);
  });

  it('lays out bands only for the pinyin-only kind', () => {
    const grid = computeGrid(config({ grid: { kind: 'none', rowGap: 6 }, pinyin: { height: 12 } }));
    expect(grid).toMatchObject({ cols: 0, rows: 15, rowHeight: 12, cell: 0 });
    expect(grid.block).toEqual({ x: 15, y: 15, w: 180, h: 15 * 12 + 14 * 6 });
  });

  it('warns and lays out nothing when not even one cell fits', () => {
    const grid = computeGrid(
      config({
        page: { size: 'A5', orientation: 'landscape', margins: { top: 50, bottom: 50 } },
        grid: { cell: 30 },
        pinyin: { enabled: true, height: 20 },
      }),
    );
    expect(grid).toMatchObject({ cols: 0, rows: 0 });
    expect(grid.warnings).toContainEqual({ code: 'grid-does-not-fit', path: 'grid.cell' });
  });
});
