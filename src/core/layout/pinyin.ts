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

export function pinyinLines(config: SheetConfig, grid: GridGeometry): PinyinLines {
  const { band } = grid;
  const result: PinyinLines = { dashed: [], solid: [] };
  if (!band) return result;
  const spacing = band.height / (BAND_LINES - 1);
  for (const top of grid.rowTops) {
    for (let index = 0; index < BAND_LINES; index++) {
      const y = top + index * spacing;
      if (OUTER_LINES.has(index)) {
        for (const { left, right } of dashedSpans(grid)) {
          result.dashed.push(guideLine(left, y, right, y, config.style.guide));
        }
      } else {
        for (const { left, right } of solidSpans(grid)) {
          result.solid.push(line(left, y, right, y, 'pinyinLine'));
        }
      }
    }
  }
  return result;
}
