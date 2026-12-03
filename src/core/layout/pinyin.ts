import type { SheetConfig } from '@/core/config/schema';
import type { LineItem, Mm } from '@/core/scene/types';

import type { GridGeometry } from './grid';
import { guideLine, line } from './line';

type Span = { left: Mm; right: Mm };

export type PinyinLines = { dashed: LineItem[]; solid: LineItem[] };

const BAND_LINES = 4;
const OUTER_LINES = new Set([0, BAND_LINES - 1]);

function cellSpans(grid: GridGeometry): Span[] {
  return grid.colLefts.map((left) => ({ left, right: left + grid.cell }));
}

function blockSpan(grid: GridGeometry): Span[] {
  return [{ left: grid.block.x, right: grid.block.x + grid.block.w }];
}

function dashedSpans(grid: GridGeometry): Span[] {
  return grid.cols === 0 ? blockSpan(grid) : cellSpans(grid);
}

function solidSpans(grid: GridGeometry): Span[] {
  return grid.colGap > 0 ? cellSpans(grid) : blockSpan(grid);
}

function addBandLine(
  result: PinyinLines,
  config: SheetConfig,
  grid: GridGeometry,
  index: number,
  y: Mm,
): void {
  if (OUTER_LINES.has(index)) {
    const guide = config.style.guide;
    result.dashed.push(
      ...dashedSpans(grid).map(({ left, right }) => guideLine(left, y, right, y, guide)),
    );
    return;
  }
  result.solid.push(
    ...solidSpans(grid).map(({ left, right }) => line(left, y, right, y, 'pinyinLine')),
  );
}

export function pinyinLines(config: SheetConfig, grid: GridGeometry): PinyinLines {
  const { band } = grid;
  const result: PinyinLines = { dashed: [], solid: [] };
  if (!band) return result;
  const spacing = band.height / (BAND_LINES - 1);
  for (const top of grid.rowTops) {
    for (let index = 0; index < BAND_LINES; index++) {
      addBandLine(result, config, grid, index, top + index * spacing);
    }
  }
  return result;
}
