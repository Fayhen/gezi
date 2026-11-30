import { DEFAULT_PRESET_ID, findPreset } from '../../core/presets';

const FIXED_PICKS = ['tian-16', 'mi-16'] as const;
const DESIGN_TRIO: readonly string[] = [DEFAULT_PRESET_ID, ...FIXED_PICKS];

export function featuredPresetIds(currentId: string): readonly string[] {
  const current = findPreset(currentId) ? currentId : DEFAULT_PRESET_ID;
  if (DESIGN_TRIO.includes(current)) return DESIGN_TRIO;
  return [current, ...FIXED_PICKS];
}
