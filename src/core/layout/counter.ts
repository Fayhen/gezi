import type { SheetConfig } from '../config/schema';
import type { Mm, TextItem, Warning } from '../scene/types';
import type { GridGeometry } from './grid';
import { uiText } from './text';

export const COUNTER_MIN_ROW_GAP: Mm = 2.5;
export const COUNTER_SIZE: Mm = 1.9;
export const COUNTER_BASELINE_OFFSET: Mm = 1.94;

const AREA_TOLERANCE: Mm = 1e-9;

export type Counter = { texts: TextItem[]; warnings: Warning[] };

export function rowCounters(config: SheetConfig, grid: GridGeometry): Counter {
  const { counter } = config;
  if (!counter.enabled || grid.cols === 0) return { texts: [], warnings: [] };
  if (grid.rowGap < COUNTER_MIN_ROW_GAP) {
    return {
      texts: [],
      warnings: [
        {
          code: 'counter-needs-row-gap',
          path: 'grid.rowGap',
          params: { min: COUNTER_MIN_ROW_GAP },
        },
      ],
    };
  }

  const warnings: Warning[] = [];
  if (counter.every % grid.cols !== 0) {
    warnings.push({
      code: 'counter-every-not-multiple-of-cols',
      path: 'counter.every',
      params: { cols: grid.cols },
    });
  }

  const texts: TextItem[] = [];
  let omitted = 0;
  const areaBottom = grid.area.y + grid.area.h;
  const right = grid.block.x + grid.block.w;
  grid.rowTops.forEach((_, row) => {
    const total = grid.cols * (row + 1);
    if (total % counter.every !== 0) return;
    const baseline = grid.cellTop(row) + grid.cell + COUNTER_BASELINE_OFFSET;
    if (baseline > areaBottom + AREA_TOLERANCE) {
      omitted++;
      return;
    }
    texts.push(uiText(right, baseline, String(total), COUNTER_SIZE, 'end'));
  });

  if (omitted > 0) {
    warnings.push({ code: 'counter-outside-area', path: 'counter.enabled', params: { omitted } });
  }
  return { texts, warnings };
}
