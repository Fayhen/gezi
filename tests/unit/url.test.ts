import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { decodeConfig, encodeConfig } from '../../src/core/config/url';
import { PRESETS, resolvePreset } from '../../src/core/presets';
import { sheetConfigArbitrary } from '../support/arbitraries';

const presetIds = PRESETS.map((preset) => preset.id);
const MAX_PRESET_QUERY = 40;

describe('URL codec', () => {
  it.each(presetIds)('round-trips the %s preset', (id) => {
    const config = resolvePreset(id);
    expect(decodeConfig(encodeConfig(config, id))).toEqual({ config, presetId: id, warnings: [] });
  });

  it.each(presetIds)(`keeps an unchanged %s preset within ${MAX_PRESET_QUERY} characters`, (id) => {
    const query = encodeConfig(resolvePreset(id), id);
    expect(query).toBe(`v=1&m=${id}`);
    expect(query.length).toBeLessThanOrEqual(MAX_PRESET_QUERY);
  });

  it('round-trips 1,000 random configs against every preset', () => {
    fc.assert(
      fc.property(sheetConfigArbitrary, fc.constantFrom(...presetIds), (config, id) => {
        expect(decodeConfig(encodeConfig(config, id))).toEqual({
          config,
          presetId: id,
          warnings: [],
        });
      }),
      { numRuns: 1000 },
    );
  });

  it('writes only what differs from the preset, with short keys', () => {
    const config = resolvePreset('composition-420-tian');
    config.grid.kind = 'fang';
    config.grid.rows = 20;
    config.style.guide.color = '#9CC7AC';
    expect(encodeConfig(config, 'composition-420-tian')).toBe(
      'v=1&m=composition-420-tian&g=fang&rows=20&gc=9CC7AC',
    );
  });

  it('falls back to the preset value, with a warning, for each bad field', () => {
    const decoded = decodeConfig('v=1&m=tian-16&cell=99&oc=zzz&cols=3&py=maybe&pages=');
    const expected = resolvePreset('tian-16');
    expected.grid.cols = 3;
    expect(decoded.config).toEqual(expected);
    expect(decoded.warnings.map((warning) => warning.path)).toEqual([
      'grid.cell',
      'pinyin.enabled',
      'style.outline.color',
      'pages',
    ]);
  });

  it('falls back to the default preset when the preset is unknown', () => {
    const decoded = decodeConfig('m=nope');
    expect(decoded.presetId).toBe('composition-420-tian');
    expect(decoded.warnings).toEqual([
      { code: 'url-unknown-preset', path: 'm', params: { preset: 'nope' } },
    ]);
  });

  it('never throws, whatever the query', () => {
    fc.assert(
      fc.property(fc.string(), (query) => {
        expect(() => decodeConfig(query)).not.toThrow();
      }),
    );
  });
});
