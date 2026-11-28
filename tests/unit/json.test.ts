import { describe, expect, it } from 'vitest';
import { parseConfigJson, serializeConfig } from '../../src/core/config/json';
import { resolvePreset } from '../../src/core/presets';

describe('JSON import and export', () => {
  it('round-trips a config', () => {
    const config = resolvePreset('tian-16');
    expect(parseConfigJson(serializeConfig(config))).toEqual({ ok: true, config, warnings: [] });
  });

  it('rejects malformed JSON', () => {
    expect(parseConfigJson('{')).toEqual({ ok: false, issues: [{ path: '', code: 'invalid' }] });
  });

  it('rejects an unknown schema version at v', () => {
    const json = JSON.stringify({ ...resolvePreset('tian-16'), v: 2 });
    expect(parseConfigJson(json)).toEqual({ ok: false, issues: [{ path: 'v', code: 'invalid' }] });
  });
});
