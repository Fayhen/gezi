import { describe, expect, it } from 'vitest';
import { DEFAULT_PRESET_ID } from '../../src/core/presets';
import { featuredPresetIds } from '../../src/ui/panel/featured-presets';

const DESIGN_TRIO = [DEFAULT_PRESET_ID, 'tian-16', 'mi-16'];

describe('featuredPresetIds', () => {
  it.each([DEFAULT_PRESET_ID, 'tian-16', 'mi-16'])('shows the design trio for %s', (id) => {
    expect(featuredPresetIds(id)).toEqual(DESIGN_TRIO);
  });

  it('puts the current template first, followed by the fixed picks', () => {
    expect(featuredPresetIds('fang-12')).toEqual(['fang-12', 'tian-16', 'mi-16']);
  });

  it('falls back to the design trio for an unknown template', () => {
    expect(featuredPresetIds('no-such-template')).toEqual(DESIGN_TRIO);
  });
});
