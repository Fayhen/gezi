import type { SheetConfig } from '@/core/config/schema';
import type { LineItem, Mm, TextItem, Warning } from '@/core/scene/types';

import type { GridGeometry } from './grid';
import { line } from './line';
import { estimateTextWidth, uiText } from './text';

export const RULER_LENGTH: Mm = 50;
export const RULER_TICK_STEP: Mm = 10;
export const RULER_MIN_MARGIN: Mm = 4;

const TICK_HALF: Mm = 1;
const LABEL_SIZE: Mm = 1.9;
const LABEL_GAP: Mm = 1.5;
const LABEL_BASELINE_DROP: Mm = 0.65;

export type Ruler = { lines: LineItem[]; texts: TextItem[]; warnings: Warning[] };

function rulerY(config: SheetConfig, grid: GridGeometry): Mm {
  return Math.min(grid.page.height - config.page.margins.bottom / 2, grid.page.height - TICK_HALF);
}

const LABEL_TEXT = '50 mm';

export function rulerBox(
  config: SheetConfig,
  grid: GridGeometry,
): { left: Mm; top: Mm; right: Mm; bottom: Mm } {
  const y = rulerY(config, grid);
  const left = config.page.margins.left;
  const labelRight = left + RULER_LENGTH + LABEL_GAP + estimateTextWidth(LABEL_TEXT, LABEL_SIZE);
  const labelTop = y + LABEL_BASELINE_DROP - LABEL_SIZE;
  return { left, top: Math.min(y - TICK_HALF, labelTop), right: labelRight, bottom: y + TICK_HALF };
}

export function checkRuler(config: SheetConfig, grid: GridGeometry): Ruler {
  if (!config.ruler) return { lines: [], texts: [], warnings: [] };
  const { bottom, left } = config.page.margins;
  const y = rulerY(config, grid);
  const right = left + RULER_LENGTH;
  const ticks = Array.from({ length: RULER_LENGTH / RULER_TICK_STEP + 1 }, (_, index) => {
    const x = left + index * RULER_TICK_STEP;
    return line(x, y - TICK_HALF, x, y + TICK_HALF, 'divider');
  });
  const warnings: Warning[] =
    bottom < RULER_MIN_MARGIN
      ? [
          {
            code: 'ruler-margin-too-small',
            path: 'page.margins.bottom',
            params: { min: RULER_MIN_MARGIN },
          },
        ]
      : [];
  return {
    lines: [line(left, y, right, y, 'divider'), ...ticks],
    texts: [uiText(right + LABEL_GAP, y + LABEL_BASELINE_DROP, LABEL_TEXT, LABEL_SIZE, 'start')],
    warnings,
  };
}
