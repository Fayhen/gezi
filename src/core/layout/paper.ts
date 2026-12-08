import type { HeaderField, SheetConfig } from '@/core/config/schema';
import { roundMm } from '@/core/scene/round';
import type { Item, LineItem, Page, Scene } from '@/core/scene/types';

import { gridBorders } from './borders';
import { rowCounters } from './counter';
import { computeGrid, type GridGeometry } from './grid';
import { cellGuides } from './guides';
import { FALLBACK_UI_HEADER_LABELS, headerItems } from './header';
import { pinyinLines } from './pinyin';
import { checkRuler } from './ruler';
import type { TraceLayoutOptions } from './trace';

export type LayoutOptions = {
  headerLabels?: Partial<Record<HeaderField, string>>;
  trace?: TraceLayoutOptions;
};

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

// Só o papel: a mesma página repetida config.pages vezes. O modo caligrafia fica em layout()
// (index.ts), fora da ilha do editor, que carrega só esta função até o modo ser aberto.
export function layoutPaper(config: SheetConfig, options: LayoutOptions = {}): Scene {
  const grid = computeGrid(config);
  const { dividers, outlines } = gridBorders(grid);
  const pinyin = pinyinLines(config, grid);
  const header = headerItems(config, grid.header, {
    ...FALLBACK_UI_HEADER_LABELS,
    ...options.headerLabels,
  });
  const counter = rowCounters(config, grid);
  const ruler = checkRuler(config, grid);
  const items: Item[] = [
    ...allCellGuides(config, grid),
    ...pinyin.dashed,
    ...pinyin.solid,
    ...dividers,
    ...header.lines,
    ...ruler.lines,
    ...outlines,
    ...header.texts,
    ...counter.texts,
    ...ruler.texts,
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
    warnings: [...grid.warnings, ...counter.warnings, ...ruler.warnings],
  };
}
