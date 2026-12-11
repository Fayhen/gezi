import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { DEFAULT_TRACE } from '@/core/config/defaults';
import { decodeSheet, decodeTrace, encodeTrace } from '@/core/config/trace-url';
import { decodeConfig, encodeConfig } from '@/core/config/url';
import { validateConfig } from '@/core/config/validate';
import { resolvePreset } from '@/core/presets';

import { sheetConfigArbitrary, traceConfigArbitrary } from '../support/arbitraries';

describe('calligraphy text in the URL fragment', () => {
  it('round-trips random trace configs', () => {
    fc.assert(
      fc.property(traceConfigArbitrary, (trace) => {
        expect(decodeTrace(encodeTrace(trace))).toEqual({ trace, warnings: [] });
      }),
      { numRuns: 1000 },
    );
  });

  it('round-trips a whole sheet through query and fragment', () => {
    fc.assert(
      fc.property(sheetConfigArbitrary, traceConfigArbitrary, (paper, trace) => {
        const config = { ...paper, trace };
        const decoded = decodeSheet(encodeConfig(config, 'tian-16'), encodeTrace(trace));
        expect(decoded).toEqual({ config, presetId: 'tian-16', warnings: [] });
      }),
      { numRuns: 300 },
    );
  });

  it('writes the text even when it is empty, and only fields that differ from the default', () => {
    expect(encodeTrace(DEFAULT_TRACE)).toBe('t=');
    expect(
      encodeTrace({
        ...DEFAULT_TRACE,
        text: '你好',
        traceCopies: 0,
        pinyinOverrides: { 1: 'hào' },
      }),
    ).toBe(new URLSearchParams({ t: '你好', tc: '0', po: '1:hào' }).toString());
  });

  it('has no trace without the t key', () => {
    expect(encodeTrace(undefined)).toBe('');
    expect(decodeTrace('')).toEqual({ trace: undefined, warnings: [] });
    expect(decodeTrace('#tc=2')).toEqual({ trace: undefined, warnings: [] });
  });

  it('keeps the text out of the query', () => {
    const config = { ...resolvePreset('tian-16'), trace: { ...DEFAULT_TRACE, text: '你好世界' } };
    const query = encodeConfig(config, 'tian-16');
    expect(query).toBe('v=1&m=tian-16');
    expect(decodeSheet(query, `#${encodeTrace(config.trace)}`).config).toEqual(config);
  });

  it('falls back to the default, with a warning, for each bad trace field', () => {
    const decoded = decodeTrace('#t=你好&rpc=50&to=0.3&po=1-hao&dd=x');
    expect(decoded.trace).toEqual({ ...DEFAULT_TRACE, text: '你好', traceOpacity: 0.3 });
    expect(decoded.warnings.map((warning) => warning.path)).toEqual([
      'trace.rowsPerChar',
      'trace.pinyinOverrides',
      'trace.dedupe',
    ]);
  });

  it('leaves a v1 link without a fragment unchanged', () => {
    const query = 'v=1&m=composition-420-tian&g=fang';
    expect(decodeSheet(query, '')).toEqual(decodeConfig(query));
    expect(decodeConfig(query).config.trace).toBeUndefined();
  });
});

describe('calligraphy text limits', () => {
  const withText = (text: string) => ({
    ...resolvePreset('tian-16'),
    trace: { ...DEFAULT_TRACE, text },
  });

  it('accepts up to 100 Chinese characters, whatever else is typed', () => {
    expect(validateConfig(withText(`${'字'.repeat(100)} abc`)).ok).toBe(true);
  });

  it('rejects the 101st Chinese character on trace.text', () => {
    const result = validateConfig(withText('字'.repeat(101)));
    expect(result.ok).toBe(false);
    expect(!result.ok && result.issues).toEqual([
      { path: 'trace.text', code: 'too-big', params: { max: 100 } },
    ]);
  });

  it('reports the 400-character limit, not the Chinese one, for long text with few characters', () => {
    const result = validateConfig(withText(`字${'a'.repeat(400)}`));
    expect(!result.ok && result.issues).toEqual([
      { path: 'trace.text', code: 'too-big', params: { max: 400 } },
    ]);
  });
});

describe('stroke order in the URL fragment (M6)', () => {
  it('writes so=1 only when stroke order is on', () => {
    expect(encodeTrace({ ...DEFAULT_TRACE, text: '你', strokeOrder: true })).toBe(
      't=%E4%BD%A0&so=1',
    );
    expect(encodeTrace({ ...DEFAULT_TRACE, text: '你' })).toBe('t=%E4%BD%A0');
  });

  it('opens a fragment from before M6 without the field and without warnings', () => {
    const decoded = decodeTrace('#t=你好&tc=2');
    expect(decoded).toEqual({
      trace: { ...DEFAULT_TRACE, text: '你好', traceCopies: 2 },
      warnings: [],
    });
    expect(decoded.trace).not.toHaveProperty('strokeOrder');
  });

  it('reads so=1 as stroke order on', () => {
    expect(decodeTrace('#t=你&so=1').trace?.strokeOrder).toBe(true);
  });
});
