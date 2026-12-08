import { pinyin } from 'pinyin-pro';

import type { TraceReadings } from '@/core/trace/characters';
import { isHan } from '@/core/trace/han';

export type Polyphone = { index: number; char: string; readings: string[] };

export type TextReadings = { readings: TraceReadings; polyphones: Polyphone[] };

// Indexado como pinyinOverrides: posição entre os Han do texto. O pinyin-pro lê o texto inteiro
// para escolher a leitura pela palavra (睡着 zháo, 银行 háng).
export function readingsOf(text: string): TextReadings {
  const han = pinyin(text, { type: 'all' }).filter((result) => isHan(result.origin));
  return {
    readings: han.map((result) => result.pinyin || undefined),
    polyphones: han.flatMap((result, index) =>
      result.polyphonic.length > 1
        ? [{ index, char: result.origin, readings: result.polyphonic }]
        : [],
    ),
  };
}
