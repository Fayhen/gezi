import type { GridKind, SheetConfig } from '../core/config/schema';
import type { Summary } from '../core/scene/types';

const GRID_NAMES: Record<GridKind, string> = {
  fang: '方格',
  tian: '田字格',
  mi: '米字格',
  jing: '井字格',
  huigong: '回宫格',
  mihuigong: '米字回宫格',
  none: '四线三格',
};

const PINYIN_ONLY_SLUG = 'pinyin';

export function pdfTitle(config: SheetConfig, summary: Summary): string {
  const { kind } = config.grid;
  const name = kind === 'none' ? GRID_NAMES.none : `${GRID_NAMES[kind]} ${summary.cell} mm`;
  return `${name} — ${config.page.size}`;
}

export function pdfFileName(config: SheetConfig, summary: Summary): string {
  const size = config.page.size.toLowerCase();
  const { kind } = config.grid;
  if (kind === 'none') return `gezi-${PINYIN_ONLY_SLUG}-${size}-${summary.rows}.pdf`;
  return `gezi-${kind}-${summary.cell}mm-${size}-${summary.rows}x${summary.cols}.pdf`;
}
