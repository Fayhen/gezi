import { roundMm } from '@/core/scene/round';
import type { LineItem, Mm, RectItem } from '@/core/scene/types';

import type { GridGeometry } from './grid';
import { line } from './line';

export type Borders = { dividers: LineItem[]; outlines: RectItem[] };

function outlineRect(x: Mm, y: Mm, w: Mm, h: Mm): RectItem {
  const left = roundMm(x);
  const top = roundMm(y);
  return {
    t: 'rect',
    x: left,
    y: top,
    w: roundMm(roundMm(x + w) - left),
    h: roundMm(roundMm(y + h) - top),
    style: 'outline',
  };
}

function isContinuous(grid: GridGeometry): boolean {
  return grid.rowGap === 0 && grid.band === undefined;
}

function cellOutlines(grid: GridGeometry): Borders {
  const outlines = grid.rowTops.flatMap((_, row) =>
    grid.colLefts.map((left) => outlineRect(left, grid.cellTop(row), grid.cell, grid.cell)),
  );
  return { dividers: [], outlines };
}

function rowOutlines(grid: GridGeometry): Borders {
  const { block, cell, colLefts } = grid;
  const innerLefts = colLefts.slice(1);
  const outlines: RectItem[] = [];
  const dividers: LineItem[] = [];
  grid.rowTops.forEach((_, row) => {
    const top = grid.cellTop(row);
    outlines.push(outlineRect(block.x, top, block.w, cell));
    for (const left of innerLefts) {
      dividers.push(line(left, top, left, top + cell, 'divider'));
    }
  });
  return { dividers, outlines };
}

function blockOutline(grid: GridGeometry): Borders {
  const { block } = grid;
  const right = block.x + block.w;
  const bottom = block.y + block.h;
  const horizontal = grid.rowTops.slice(1).map((top) => line(block.x, top, right, top, 'divider'));
  const vertical = grid.colLefts
    .slice(1)
    .map((left) => line(left, block.y, left, bottom, 'divider'));
  return {
    dividers: [...horizontal, ...vertical],
    outlines: [outlineRect(block.x, block.y, block.w, block.h)],
  };
}

export function gridBorders(grid: GridGeometry): Borders {
  if (grid.cols === 0 || grid.rows === 0) return { dividers: [], outlines: [] };
  if (grid.colGap > 0) return cellOutlines(grid);
  if (isContinuous(grid)) return blockOutline(grid);
  return rowOutlines(grid);
}
