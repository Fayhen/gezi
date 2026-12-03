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
  band: PinyinBand | undefined;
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

type PinyinBand = { height: Mm; gapToGrid: Mm };

function pinyinBand(config: SheetConfig): PinyinBand | undefined {
  const { pinyin } = config;
  if (isPinyinOnly(config)) return { height: pinyin.height, gapToGrid: 0 };
  if (pinyin.enabled) return { height: pinyin.height, gapToGrid: pinyin.gapToGrid };
  return undefined;
}

type Columns = { cols: number; cell: Mm };

function fitColumns(config: SheetConfig, area: Box, colGap: Mm, warnings: Warning[]): Columns {
  const { grid } = config;
  if (isPinyinOnly(config)) return { cols: 0, cell: 0 };
  const maxCols = fitCount(area.w, grid.cell, colGap);
  const cols = resolveCount(grid.cols, maxCols, 'grid.cols', 'cols-reduced', warnings);
  const fillsWidth = grid.fit === 'fill-width' && cols > 0;
  const cell = fillsWidth ? (area.w - (cols - 1) * colGap) / cols : grid.cell;
  return { cols, cell };
}

export function computeGrid(config: SheetConfig): GridGeometry {
  const warnings: Warning[] = [];
  const { width, height } = pageSize(config.page);
  const { area, header } = usableArea(config, width, height);
  const { grid } = config;
  const pinyinOnly = isPinyinOnly(config);
  const band = pinyinBand(config);
  const colGap = pinyinOnly ? 0 : grid.colGap;
  const cellOffset = band ? band.height + band.gapToGrid : 0;

  const fitted = fitColumns(config, area, colGap, warnings);
  const { cell } = fitted;
  let { cols } = fitted;
  const rowHeight = cell + cellOffset;
  const maxRows = fitCount(area.h, rowHeight, grid.rowGap);
  let rows = resolveCount(grid.rows, maxRows, 'grid.rows', 'rows-reduced', warnings);

  if (rows === 0 || (!pinyinOnly && cols === 0)) {
    warnings.push({ code: 'grid-does-not-fit', path: 'grid.cell' });
    rows = 0;
    cols = 0;
  }

  const pinyinOnlyWidth = rows > 0 ? area.w : 0;
  const blockWidth = pinyinOnly ? pinyinOnlyWidth : span(cols, cell, colGap);
  const blockHeight = span(rows, rowHeight, grid.rowGap);
  const blockX = area.x + (area.w - blockWidth) / 2;
  const blockY = grid.vAlign === 'top' ? area.y : area.y + (area.h - blockHeight) / 2;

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
