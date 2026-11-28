import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../../src/core/config/defaults';
import { validateConfig } from '../../src/core/config/validate';
import { DEFAULT_PRESET_ID, PRESETS, resolvePreset } from '../../src/core/presets';

describe('presets', () => {
  it.each(PRESETS.map((preset) => preset.id))('%s resolves to a valid config', (id) => {
    expect(validateConfig(resolvePreset(id)).ok).toBe(true);
  });

  it('starts the editor on the reference composition sheet', () => {
    expect(DEFAULT_PRESET_ID).toBe('composition-420-tian');
  });

  it('keeps defaults for fields a preset does not set', () => {
    const config = resolvePreset('tian-16');
    expect(config.grid).toMatchObject({ cell: 16, rows: 15, vAlign: 'center', cols: 'auto' });
    expect(config.style).toEqual(DEFAULT_CONFIG.style);
  });

  it('never mutates the defaults', () => {
    const before = structuredClone(DEFAULT_CONFIG);
    resolvePreset('composition-420-tian').grid.cell = 30;
    expect(DEFAULT_CONFIG).toEqual(before);
  });

  it('rejects an unknown id', () => {
    expect(() => resolvePreset('nope')).toThrow('Unknown preset: nope');
  });
});
