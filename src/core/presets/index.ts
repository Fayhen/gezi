import { DEFAULT_CONFIG } from '@/core/config/defaults';
import type { SheetConfig } from '@/core/config/schema';

import { composition400 } from './composition-400';
import { composition420Tian } from './composition-420-tian';
import { fang12 } from './fang-12';
import { fang16 } from './fang-16';
import { huigong16 } from './huigong-16';
import { jing16 } from './jing-16';
import { mi16 } from './mi-16';
import { mi20 } from './mi-20';
import { mihuigong20 } from './mihuigong-20';
import { pinyinLines } from './pinyin-lines';
import { pinyinTian16 } from './pinyin-tian-16';
import { pinyinTian20 } from './pinyin-tian-20';
import { tian12 } from './tian-12';
import { tian16 } from './tian-16';
import { tian20 } from './tian-20';
import type { Preset, PresetOverrides } from './types';

export type { Preset, PresetOverrides, PresetTitle } from './types';

export const PRESETS: readonly Preset[] = [
  tian20,
  tian16,
  tian12,
  mi20,
  mi16,
  fang16,
  fang12,
  jing16,
  huigong16,
  mihuigong20,
  pinyinTian20,
  pinyinTian16,
  pinyinLines,
  composition400,
  composition420Tian,
];

export const DEFAULT_PRESET_ID = composition420Tian.id;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mergeDeep<T>(base: T, overrides: unknown): T {
  if (!isPlainObject(base) || !isPlainObject(overrides)) {
    return (overrides === undefined ? base : overrides) as T;
  }
  const merged: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(overrides)) {
    merged[key] = mergeDeep(base[key], value);
  }
  return merged as T;
}

export function applyOverrides(base: SheetConfig, overrides: PresetOverrides): SheetConfig {
  return mergeDeep(structuredClone(base), structuredClone(overrides));
}

export function findPreset(id: string): Preset | undefined {
  return PRESETS.find((preset) => preset.id === id);
}

export function findPresetBySlug(slug: string): Preset | undefined {
  return PRESETS.find((preset) => preset.slug === slug);
}

export function resolvePreset(id: string): SheetConfig {
  const preset = findPreset(id);
  if (!preset) {
    throw new Error(`Unknown preset: ${id}`);
  }
  return applyOverrides(DEFAULT_CONFIG, preset.overrides);
}
