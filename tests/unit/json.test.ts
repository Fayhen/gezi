import { describe, expect, it } from 'vitest';

import { DEFAULT_TRACE } from '@/core/config/defaults';
import { parseConfigJson, serializeConfig } from '@/core/config/json';
import { resolvePreset } from '@/core/presets';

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

  it('opens a calligraphy sheet exported before M6, without strokeOrder, unchanged', () => {
    const config = {
      ...resolvePreset('pinyin-tian-16'),
      trace: { ...DEFAULT_TRACE, text: '你好' },
    };
    expect(config.trace).not.toHaveProperty('strokeOrder');
    expect(parseConfigJson(serializeConfig(config))).toEqual({ ok: true, config, warnings: [] });
  });

  it('round-trips stroke order on', () => {
    const trace = { ...DEFAULT_TRACE, text: '你好', strokeOrder: true };
    const config = { ...resolvePreset('pinyin-tian-16'), trace };
    expect(parseConfigJson(serializeConfig(config))).toEqual({ ok: true, config, warnings: [] });
  });
});
