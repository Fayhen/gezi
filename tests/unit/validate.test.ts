import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../../src/core/config/defaults';
import { validateConfig } from '../../src/core/config/validate';

function withChanges(change: (config: typeof DEFAULT_CONFIG) => void): unknown {
  const config = structuredClone(DEFAULT_CONFIG);
  change(config);
  return config;
}

describe('validateConfig', () => {
  it('accepts the default config without warnings', () => {
    expect(validateConfig(DEFAULT_CONFIG)).toEqual({
      ok: true,
      config: DEFAULT_CONFIG,
      warnings: [],
    });
  });

  it('reports a cell size out of range with its field path', () => {
    const result = validateConfig(withChanges((c) => (c.grid.cell = 40)));
    expect(result).toEqual({
      ok: false,
      issues: [{ path: 'grid.cell', code: 'too-big', params: { max: 30 } }],
    });
  });

  it('reports a malformed colour', () => {
    const result = validateConfig(
      withChanges((c) => {
        (c.style.guide as { color: string }).color = 'red';
      }),
    );
    expect(result).toEqual({ ok: false, issues: [{ path: 'style.guide.color', code: 'invalid' }] });
  });

  it('reports every invalid field at once', () => {
    const result = validateConfig(
      withChanges((c) => {
        c.pages = 0;
        c.style.outline.width = 2;
        c.grid.innerRatio = 0.1;
      }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues).toEqual(
      expect.arrayContaining([
        { path: 'pages', code: 'too-small', params: { min: 1 } },
        { path: 'style.outline.width', code: 'too-big', params: { max: 1 } },
        { path: 'grid.innerRatio', code: 'too-small', params: { min: 0.3 } },
      ]),
    );
    expect(result.issues).toHaveLength(3);
  });

  it('keeps the pinyin band between 3 and 15 mm', () => {
    const tooLow = validateConfig(withChanges((c) => (c.pinyin.height = 2)));
    const tooHigh = validateConfig(withChanges((c) => (c.pinyin.height = 16)));
    expect(tooLow).toEqual({
      ok: false,
      issues: [{ path: 'pinyin.height', code: 'too-small', params: { min: 3 } }],
    });
    expect(tooHigh).toEqual({
      ok: false,
      issues: [{ path: 'pinyin.height', code: 'too-big', params: { max: 15 } }],
    });
  });

  it('keeps the dash target between 0.3 and 5 mm', () => {
    const tooLow = validateConfig(withChanges((c) => (c.style.guide.dashTarget = 0.2)));
    const tooHigh = validateConfig(withChanges((c) => (c.style.guide.dashTarget = 5.5)));
    expect(tooLow).toEqual({
      ok: false,
      issues: [{ path: 'style.guide.dashTarget', code: 'too-small', params: { min: 0.3 } }],
    });
    expect(tooHigh).toEqual({
      ok: false,
      issues: [{ path: 'style.guide.dashTarget', code: 'too-big', params: { max: 5 } }],
    });
  });

  it('rejects a non-integer column count', () => {
    const result = validateConfig(withChanges((c) => (c.grid.cols = 2.5)));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues.map((issue) => issue.path)).toEqual(['grid.cols']);
  });

  it('warns, without blocking, when a margin is under 5 mm', () => {
    const result = validateConfig(withChanges((c) => (c.page.margins.bottom = 3)));
    expect(result).toMatchObject({
      ok: true,
      warnings: [{ code: 'margin-may-clip', path: 'page.margins.bottom', params: { min: 5 } }],
    });
  });

  it('rejects anything that is not a config', () => {
    expect(validateConfig('nope')).toEqual({ ok: false, issues: [{ path: '', code: 'invalid' }] });
  });
});
