import type { GridKind, SheetConfig } from '@/core/config/schema';
import type { Summary } from '@/core/scene/types';

const GRID_NAMES: Record<GridKind, string> = {
  fang: '方格',
  tian: '田字格',
  mi: '米字格',
  jing: '井字格',
  huigong: '回宫格',
  mihuigong: '米字回宫格',
  none: '四线三格',
};

const PINYIN_ONLY_SLUG = 'pinyin-lines';
const PRACTICE_SLUG = 'practice';
const TITLE_CHARACTERS = 10;

function titleCharacters(characters: string): string {
  const chars = [...characters];
  const shown = chars.slice(0, TITLE_CHARACTERS).join('');
  return chars.length > TITLE_CHARACTERS ? `${shown}…` : shown;
}

export function pdfTitle(config: SheetConfig, summary: Summary): string {
  const { kind } = config.grid;
  const name = kind === 'none' ? GRID_NAMES.none : `${GRID_NAMES[kind]} ${summary.cell} mm`;
  const parts = summary.characters ? [name, titleCharacters(summary.characters)] : [name];
  return [...parts, config.page.size].join(' — ');
}

export function pdfFileName(config: SheetConfig, summary: Summary): string {
  const paper = paperSlug(config);
  const { kind } = config.grid;
  if (kind === 'none') return `gezi-${PINYIN_ONLY_SLUG}-${paper}-${summary.rows}lines.pdf`;
  if (summary.characters !== undefined) {
    const count = [...summary.characters].length;
    return `gezi-${PRACTICE_SLUG}-${kind}-${summary.cell}mm-${paper}-${count}chars.pdf`;
  }
  return `gezi-${kind}-${summary.cell}mm-${paper}-${summary.rows}x${summary.cols}.pdf`;
}

function paperSlug(config: SheetConfig): string {
  const size = config.page.size.toLowerCase();
  return config.page.orientation === 'landscape' ? `${size}-landscape` : size;
}
