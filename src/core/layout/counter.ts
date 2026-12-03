import type { SheetConfig } from '@/core/config/schema';
import type { Mm, TextItem, Warning } from '@/core/scene/types';

import type { GridGeometry } from './grid';
import { rulerBox } from './ruler';
import { estimateTextWidth, uiText } from './text';

export const COUNTER_MIN_ROW_GAP: Mm = 2.5;
export const COUNTER_SIZE: Mm = 1.9;
export const COUNTER_BASELINE_OFFSET: Mm = 1.94;

const PAGE_TOLERANCE: Mm = 1e-9;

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
  let leftPage = 0;
  let hitRuler = 0;
  const right = grid.block.x + grid.block.w;
  const ruler = config.ruler ? rulerBox(config, grid) : undefined;
  grid.rowTops.forEach((_, row) => {
    const total = grid.cols * (row + 1);
    if (total % counter.every !== 0) return;
    const baseline = grid.cellTop(row) + grid.cell + COUNTER_BASELINE_OFFSET;
    const text = uiText(right, baseline, String(total), COUNTER_SIZE, 'end');
    if (baseline > grid.page.height + PAGE_TOLERANCE) {
      leftPage++;
      return;
    }
    if (ruler && overlaps(counterBox(text), ruler)) {
      hitRuler++;
      return;
    }
    texts.push(text);
  });

  if (leftPage > 0) {
    warnings.push({
      code: 'counter-outside-page',
      path: 'counter.enabled',
      params: { omitted: leftPage },
    });
  }
  if (hitRuler > 0) {
    warnings.push({
      code: 'counter-overlaps-ruler',
      path: 'counter.enabled',
      params: { omitted: hitRuler },
    });
  }
  return { texts, warnings };
}

type Bounds = { left: Mm; top: Mm; right: Mm; bottom: Mm };

function counterBox(text: TextItem): Bounds {
  return {
    left: text.x - estimateTextWidth(text.text, text.size),
    top: text.y - text.size,
    right: text.x,
    bottom: text.y,
  };
}

function overlaps(a: Bounds, b: Bounds): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}
