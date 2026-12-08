import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { DEFAULT_TRACE } from '@/core/config/defaults';
import type { TraceConfig } from '@/core/config/schema';
import { traceCharacters } from '@/core/trace/characters';
import { hanCharacters } from '@/core/trace/han';
import { remapOverrides } from '@/core/trace/overrides';

const trace = (changes: Partial<TraceConfig>): TraceConfig => ({ ...DEFAULT_TRACE, ...changes });
const NIHAO_READINGS = ['nǐ', 'hǎo', 'shì', 'jiè'];

describe('traceCharacters', () => {
  it('pairs each Chinese character with its reading', () => {
    expect(traceCharacters(trace({ text: '你好世界' }), { readings: NIHAO_READINGS })).toEqual({
      characters: [
        { char: '你', pinyin: 'nǐ' },
        { char: '好', pinyin: 'hǎo' },
        { char: '世', pinyin: 'shì' },
        { char: '界', pinyin: 'jiè' },
      ],
      warnings: [],
    });
  });

  it('ignores other characters with a warning, but not whitespace', () => {
    const result = traceCharacters(trace({ text: '你 A好\n1？A' }));
    expect(result.characters.map(({ char }) => char)).toEqual(['你', '好']);
    expect(result.warnings).toEqual([
      { code: 'trace-ignored-chars', path: 'trace.text', params: { chars: 'A1？', count: 3 } },
    ]);
  });

  it('treats the iteration marks 々 and 〻 as other characters', () => {
    const result = traceCharacters(trace({ text: '人々〻' }));
    expect(result.characters.map(({ char }) => char)).toEqual(['人']);
    expect(hanCharacters('人々〻〇')).toEqual(['人', '〇']);
  });

  it('leaves out characters the model font does not cover, keeping the indices', () => {
    const coverage: [number, number][] = [
      [0x4f60, 0x4f60],
      [0x754c, 0x754c],
    ];
    const result = traceCharacters(trace({ text: '你好世界' }), {
      readings: NIHAO_READINGS,
      coverage,
    });
    expect(result.characters).toEqual([
      { char: '你', pinyin: 'nǐ' },
      { char: '界', pinyin: 'jiè' },
    ]);
    expect(result.warnings).toEqual([
      { code: 'trace-missing-glyph', path: 'trace.text', params: { chars: '好世', count: 2 } },
    ]);
  });

  it('applies corrections by Chinese-character index', () => {
    const result = traceCharacters(trace({ text: 'A睡着了', pinyinOverrides: { 1: 'zhe' } }), {
      readings: ['shuì', 'zháo', 'le'],
    });
    expect(result.characters.map(({ pinyin }) => pinyin)).toEqual(['shuì', 'zhe', 'le']);
  });

  it('draws no pinyin when pinyin is off', () => {
    const result = traceCharacters(trace({ text: '你好', pinyin: 'off' }), {
      readings: NIHAO_READINGS,
    });
    expect(result.characters.map(({ pinyin }) => pinyin)).toEqual([undefined, undefined]);
  });

  it('keeps the first occurrence, with its correction, when ignoring repeats', () => {
    const result = traceCharacters(
      trace({ text: '行人行', dedupe: true, pinyinOverrides: { 0: 'háng' } }),
      { readings: ['xíng', 'rén', 'xíng'] },
    );
    expect(result.characters).toEqual([
      { char: '行', pinyin: 'háng' },
      { char: '人', pinyin: 'rén' },
    ]);
  });
});

describe('remapOverrides', () => {
  it('keeps corrections before the edit and shifts those after it', () => {
    expect(remapOverrides('睡着了行', '我睡着了行', { 1: 'zháo', 3: 'háng' })).toEqual({
      2: 'zháo',
      4: 'háng',
    });
    expect(remapOverrides('着急行', '着急的行', { 0: 'zháo', 2: 'háng' })).toEqual({
      0: 'zháo',
      3: 'háng',
    });
  });

  it('drops corrections inside the edited stretch', () => {
    expect(remapOverrides('着行了', '着走了', { 0: 'zháo', 1: 'háng', 2: 'liǎo' })).toEqual({
      0: 'zháo',
      2: 'liǎo',
    });
  });

  it('ignores non-Chinese edits', () => {
    expect(remapOverrides('着 行', '着, A 行!', { 1: 'háng' })).toEqual({ 1: 'háng' });
  });

  const hanText = fc
    .array(fc.constantFrom(...'着行了好你A '), { maxLength: 12 })
    .map((chars) => chars.join(''));
  const overridesFor = (text: string) =>
    fc.dictionary(
      fc.integer({ min: 0, max: Math.max(0, hanCharacters(text).length - 1) }).map(String),
      fc.constantFrom('zháo', 'háng', 'liǎo'),
      { maxKeys: hanCharacters(text).length },
    );

  it('changes nothing when the text is unchanged, and keeps all when appending', () => {
    fc.assert(
      fc.property(
        hanText.chain((text) => fc.tuple(fc.constant(text), overridesFor(text), hanText)),
        ([text, overrides, appended]) => {
          expect(remapOverrides(text, text, overrides)).toEqual(overrides);
          expect(remapOverrides(text, text + appended, overrides)).toEqual(overrides);
        },
      ),
    );
  });

  it('only keeps corrections that still point at the same character', () => {
    fc.assert(
      fc.property(
        hanText.chain((text) => fc.tuple(fc.constant(text), overridesFor(text), hanText)),
        ([before, overrides, after]) => {
          const previous = hanCharacters(before);
          const next = hanCharacters(after);
          for (const [index, reading] of Object.entries(remapOverrides(before, after, overrides))) {
            const original = Object.entries(overrides).find(
              ([key, value]) => value === reading && previous[Number(key)] === next[Number(index)],
            );
            expect(original).toBeDefined();
          }
        },
      ),
    );
  });
});
