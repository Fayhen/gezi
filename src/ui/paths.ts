import type { SheetConfig } from '../core/config/schema';
import type { PresetOverrides } from '../core/presets';

export function readPath(config: SheetConfig, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>((value, key) => (value as Record<string, unknown> | undefined)?.[key], config);
}

export function overridesAt(path: string, value: unknown): PresetOverrides {
  return path
    .split('.')
    .reduceRight<unknown>((inner, key) => ({ [key]: inner }), value) as PresetOverrides;
}
