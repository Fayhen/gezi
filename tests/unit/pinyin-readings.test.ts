import { describe, expect, it } from 'vitest';

import { readingsOf } from '@/pinyin/pinyin-readings';

describe('pinyin readings', () => {
  it('reads "你好世界" as nǐ hǎo shì jiè', () => {
    expect(readingsOf('你好世界').readings).toEqual(['nǐ', 'hǎo', 'shì', 'jiè']);
  });

  it('picks the reading from the word', () => {
    expect(readingsOf('睡着了').readings).toEqual(['shuì', 'zháo', 'le']);
    expect(readingsOf('银行 行走').readings).toEqual(['yín', 'háng', 'xíng', 'zǒu']);
  });

  it('lists every reading of a polyphone, the chosen one first', () => {
    const { polyphones } = readingsOf('A着了');
    expect(polyphones).toEqual([
      { index: 0, char: '着', readings: ['zhe', 'zhuó', 'zháo', 'zhāo'] },
      { index: 1, char: '了', readings: ['le', 'liǎo'] },
    ]);
  });

  it('keeps Chinese-character indices when the dictionary does not know a character', () => {
    expect(readingsOf('你𠀀好').readings).toEqual(['nǐ', undefined, 'hǎo']);
  });

  it('writes ü with tone marks', () => {
    expect(readingsOf('女绿').readings).toEqual(['nǚ', 'lǜ']);
  });
});
