import type { SheetConfig } from '@/core/config/schema';
import type { Mm, Warning } from '@/core/scene/types';

import { pageSize } from './page-size';

export const HEADER_HEIGHT: Mm = 12;

// Uma divisão que deveria dar um inteiro exato pode sair 20,999… em ponto flutuante e perder uma linha.
const FLOOR_TOLERANCE = 1e-9;

export type Box = { x: Mm; y: Mm; w: Mm; h: Mm };

export type GridGeometry = {
  page: { width: Mm; height: Mm };
  area: Box;
  header: Box | undefined;
  block: Box;
  cell: Mm;
  cols: number;
  rows: number;
  rowHeight: Mm;
  rowGap: Mm;
  colGap: Mm;
  band: { height: Mm; gapToGrid: Mm } | undefined;
  rowTops: Mm[];
  colLefts: Mm[];
  cellTop: (row: number) => Mm;
  warnings: Warning[];
};

function fitCount(available: Mm, size: Mm, gap: Mm): number {
  if (size <= 0) return 0;
  return Math.max(0, Math.floor((available + gap) / (size + gap) + FLOOR_TOLERANCE));
}

function span(count: number, size: Mm, gap: Mm): Mm {
  return count > 0 ? count * size + (count - 1) * gap : 0;
}

function resolveCount(
  requested: number | 'auto',
  max: number,
  path: string,
  code: 'cols-reduced' | 'rows-reduced',
  warnings: Warning[],
): number {
  if (requested === 'auto') return max;
  if (requested > max) {
    warnings.push({ code, path, params: { max } });
    return max;
  }
  return requested;
}

function usableArea(config: SheetConfig, width: Mm, height: Mm): { area: Box; header?: Box } {
  const { top, right, bottom, left } = config.page.margins;
  const content: Box = { x: left, y: top, w: width - left - right, h: height - top - bottom };
  if (!config.header.enabled) return { area: content };
  return {
    header: { ...content, h: HEADER_HEIGHT },
    area: { ...content, y: content.y + HEADER_HEIGHT, h: content.h - HEADER_HEIGHT },
  };
}

export function isPinyinOnly(config: SheetConfig): boolean {
  return config.grid.kind === 'none';
}

export function computeGrid(config: SheetConfig): GridGeometry {
  const warnings: Warning[] = [];
  const { width, height } = pageSize(config.page);
  const { area, header } = usableArea(config, width, height);
  const { grid, pinyin } = config;
  const pinyinOnly = isPinyinOnly(config);
  const band =
    pinyinOnly || pinyin.enabled
      ? { height: pinyin.height, gapToGrid: pinyinOnly ? 0 : pinyin.gapToGrid }
      : undefined;
  const colGap = pinyinOnly ? 0 : grid.colGap;

  let cols = 0;
  let cell = pinyinOnly ? 0 : grid.cell;
  if (!pinyinOnly) {
    const maxCols = fitCount(area.w, grid.cell, colGap);
    cols = resolveCount(grid.cols, maxCols, 'grid.cols', 'cols-reduced', warnings);
    if (grid.fit === 'fill-width' && cols > 0) {
      cell = (area.w - (cols - 1) * colGap) / cols;
    }
  }

  const rowHeight = cell + (band ? band.height + band.gapToGrid : 0);
  const maxRows = fitCount(area.h, rowHeight, grid.rowGap);
  let rows = resolveCount(grid.rows, maxRows, 'grid.rows', 'rows-reduced', warnings);

  if (rows === 0 || (!pinyinOnly && cols === 0)) {
    warnings.push({ code: 'grid-does-not-fit', path: 'grid.cell' });
    rows = 0;
    cols = 0;
  }

  const blockWidth = pinyinOnly ? (rows > 0 ? area.w : 0) : span(cols, cell, colGap);
  const blockHeight = span(rows, rowHeight, grid.rowGap);
  const blockX = area.x + (area.w - blockWidth) / 2;
  const blockY = grid.vAlign === 'top' ? area.y : area.y + (area.h - blockHeight) / 2;
  const cellOffset = band ? band.height + band.gapToGrid : 0;

  const rowTops = Array.from(
    { length: rows },
    (_, row) => blockY + row * (rowHeight + grid.rowGap),
  );
  const colLefts = Array.from({ length: cols }, (_, col) => blockX + col * (cell + colGap));

  return {
    page: { width, height },
    area,
    header,
    block: { x: blockX, y: blockY, w: blockWidth, h: blockHeight },
    cell,
    cols,
    rows,
    rowHeight,
    rowGap: grid.rowGap,
    colGap,
    band,
    rowTops,
    colLefts,
    cellTop: (row) => (rowTops[row] ?? 0) + cellOffset,
    warnings,
  };
}
