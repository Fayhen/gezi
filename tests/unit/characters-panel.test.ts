import { describe, expect, it } from 'vitest';

import { DEFAULT_TRACE } from '@/core/config/defaults';
import type { TraceConfig } from '@/core/config/schema';
import { resolvePreset } from '@/core/presets';
import { messagesFor } from '@/i18n';
import {
  charactersSummary,
  charactersUnavailable,
  readingChoices,
  textLimit,
  withReading,
} from '@/ui/calligraphy/characters-panel';
import { createI18n } from '@/ui/context';

const i18n = createI18n('en', messagesFor('en'));

const ZHE = { index: 1, char: '着', readings: ['zháo', 'zhe', 'zhuó', 'zhāo'] };
const HAO = { index: 0, char: '好', readings: ['hǎo', 'hào'] };

function trace(overrides: Partial<TraceConfig> = {}): TraceConfig {
  return { ...DEFAULT_TRACE, text: '好着', ...overrides };
}

describe('characters section state', () => {
  it('is unavailable only on pinyin lines', () => {
    expect(charactersUnavailable(resolvePreset('pinyin-lines'))).toBe(true);
    expect(charactersUnavailable(resolvePreset('tian-16'))).toBe(false);
  });

  it('tells the limit of 100 Chinese characters from the limit of 400 in all', () => {
    expect(textLimit(4, undefined)).toBe('under');
    expect(textLimit(100, undefined)).toBe('at-limit');
    const tooMany = { path: 'trace.text', code: 'too-big', params: { max: 100 } } as const;
    const tooLong = { path: 'trace.text', code: 'too-big', params: { max: 400 } } as const;
    expect(textLimit(101, tooMany)).toBe('too-many-characters');
    expect(textLimit(20, tooLong)).toBe('too-long');
  });
});

describe('reading picker', () => {
  it('marks the reading from context, or the correction', () => {
    expect(readingChoices([HAO, ZHE], trace()).map((choice) => choice.selected)).toEqual([
      'hǎo',
      'zháo',
    ]);
    const corrected = trace({ pinyinOverrides: { '1': 'zhe' } });
    expect(readingChoices([ZHE], corrected)[0]?.selected).toBe('zhe');
  });

  it('shows only the first occurrence with dedupe, and the position of repeats without it', () => {
    const second = { ...ZHE, index: 3 };
    expect(readingChoices([ZHE, second], trace({ dedupe: true }))).toHaveLength(1);
    const choices = readingChoices([HAO, ZHE, second], trace());
    expect(choices.map((choice) => choice.position)).toEqual([undefined, 2, 4]);
  });

  it('keeps a correction by Han index and drops it when the context reading comes back', () => {
    const corrected = withReading(trace({ pinyinOverrides: { '0': 'hào' } }), ZHE, 'zhe');
    expect(corrected.pinyinOverrides).toEqual({ '0': 'hào', '1': 'zhe' });
    expect(withReading(corrected, ZHE, 'zháo').pinyinOverrides).toEqual({ '0': 'hào' });
  });
});

describe('characters summary', () => {
  it('counts the characters on the sheet, as the page count does', () => {
    const config = { ...resolvePreset('tian-16'), trace: trace({ text: '你你你', dedupe: true }) };
    expect(charactersSummary(config, '你', i18n)).toBe(
      i18n.plural(i18n.m.calligraphy.characters, 1),
    );
  });

  it('says off without text and unavailable on pinyin lines', () => {
    expect(charactersSummary(resolvePreset('tian-16'), undefined, i18n)).toBe(
      i18n.m.panel.summaries.off,
    );
    expect(charactersSummary(resolvePreset('pinyin-lines'), undefined, i18n)).toBe(
      i18n.m.panel.summaries.unavailable,
    );
  });
});
