import type { SheetConfig } from '../core/config/schema';
import type { Preset, PresetTitle } from '../core/presets';
import { GRID_NAMES } from './grid-names';

export const PRESET_FAMILIES = [
  'tian',
  'mi',
  'fang',
  'jing',
  'huigong',
  'mihuigong',
  'pinyin',
  'composition',
] as const;

export type PresetFamily = (typeof PRESET_FAMILIES)[number];

export type PresetDisplayName = PresetTitle & { compact: string };

export function presetDisplayName(preset: Preset, config: SheetConfig): PresetDisplayName {
  if (preset.title) {
    return { ...preset.title, compact: preset.title.hanzi };
  }
  const grid = GRID_NAMES[config.grid.kind];
  return { hanzi: grid.name, pinyin: grid.pinyin, compact: grid.compact };
}

const GRID_WORDS = Object.values(GRID_NAMES).flatMap((grid) => [grid.name, grid.compact]);

export function nameWords(name: string): string[] {
  const gridWord = GRID_WORDS.find((word) => name.length > word.length && name.endsWith(word));
  if (!gridWord) return [name];
  return [name.slice(0, -gridWord.length), gridWord];
}

function isComposition(config: SheetConfig): boolean {
  return config.counter.enabled && config.grid.rowGap > 0;
}

export function presetFamily(config: SheetConfig): PresetFamily {
  const { kind } = config.grid;
  if (kind === 'none' || config.pinyin.enabled) return 'pinyin';
  if (isComposition(config)) return 'composition';
  return kind;
}
