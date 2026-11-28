import { DEFAULT_CONFIG } from '../config/defaults';
import type { SheetConfig } from '../config/schema';
import { composition420Tian } from './composition-420-tian';
import { tian16 } from './tian-16';
import type { Preset, PresetOverrides } from './types';

export type { Preset, PresetOverrides } from './types';

export const PRESETS: readonly Preset[] = [composition420Tian, tian16];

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

export function resolvePreset(id: string): SheetConfig {
  const preset = findPreset(id);
  if (!preset) {
    throw new Error(`Unknown preset: ${id}`);
  }
  return applyOverrides(DEFAULT_CONFIG, preset.overrides);
}
