import type { SheetConfig } from '../config/schema';
import { roundMm } from '../scene/round';
import type { Item, LineItem, Page, Scene } from '../scene/types';
import { gridBorders } from './borders';
import { computeGrid, type GridGeometry } from './grid';
import { cellGuides } from './guides';
import { pinyinLines } from './pinyin';

function allCellGuides(config: SheetConfig, grid: GridGeometry): LineItem[] {
  return grid.rowTops.flatMap((_, row) =>
    grid.colLefts.flatMap((left) =>
      cellGuides(
        config.grid.kind,
        { x: left, y: grid.cellTop(row), size: grid.cell },
        config.grid.innerRatio,
        config.style.guide,
      ),
    ),
  );
}

export function layout(config: SheetConfig): Scene {
  const grid = computeGrid(config);
  const { dividers, outlines } = gridBorders(grid);
  const pinyin = pinyinLines(config, grid);
  const items: Item[] = [
    ...allCellGuides(config, grid),
    ...pinyin.dashed,
    ...pinyin.solid,
    ...dividers,
    ...outlines,
  ];
  const width = roundMm(grid.page.width);
  const height = roundMm(grid.page.height);
  const pages: Page[] = Array.from({ length: config.pages }, () => ({
    width,
    height,
    items: [...items],
  }));
  return {
    pages,
    summary: {
      cols: grid.cols,
      rows: grid.rows,
      cellsPerPage: grid.cols * grid.rows,
      cell: roundMm(grid.cell),
      pages: config.pages,
    },
    warnings: grid.warnings,
  };
}
