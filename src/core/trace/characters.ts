import type { TraceConfig } from '@/core/config/schema';
import type { Warning } from '@/core/scene/types';

import { type CodePointRange, coversCodePoint } from './coverage';
import { isHan } from './han';

export type TraceCharacter = { char: string; pinyin: string | undefined };

export type TraceReadings = readonly (string | undefined)[];

export type TraceSources = {
  readings?: TraceReadings | undefined;
  coverage?: readonly CodePointRange[] | undefined;
  // Ordem dos traços (M6): os caminhos de cada caractere já baixados, o índice do que existe e os
  // que falharam ao baixar (offline antes do primeiro uso).
  strokes?: Readonly<Record<string, readonly string[]>> | undefined;
  strokeIndex?: readonly CodePointRange[] | undefined;
  unavailableStrokes?: readonly string[] | undefined;
};

export type TraceCharacters = { characters: TraceCharacter[]; warnings: Warning[] };

const WHITESPACE = /\s/u;

function listWarning(code: Warning['code'], chars: ReadonlySet<string>): Warning[] {
  return chars.size > 0
    ? [{ code, path: 'trace.text', params: { chars: [...chars].join(''), count: chars.size } }]
    : [];
}

function hasGlyph(char: string, coverage: TraceSources['coverage']): boolean {
  return coverage === undefined || coversCodePoint(coverage, char.codePointAt(0) ?? 0);
}

function pinyinAt(trace: TraceConfig, readings: TraceReadings, index: number): string | undefined {
  if (trace.pinyin === 'off') return undefined;
  return trace.pinyinOverrides[String(index)] ?? readings[index];
}

function withoutRepeats(characters: TraceCharacter[]): TraceCharacter[] {
  const seen = new Set<string>();
  return characters.filter(({ char }) => {
    if (seen.has(char)) return false;
    seen.add(char);
    return true;
  });
}

type Collected = { ignored: Set<string>; missing: Set<string>; characters: TraceCharacter[] };

function isIgnored(char: string): boolean {
  return !isHan(char) && !WHITESPACE.test(char);
}

function collect(trace: TraceConfig, sources: TraceSources): Collected {
  const readings = sources.readings ?? [];
  const chars = [...trace.text];
  const collected: Collected = {
    ignored: new Set(chars.filter(isIgnored)),
    missing: new Set(),
    characters: [],
  };
  chars.filter(isHan).forEach((char, index) => {
    if (hasGlyph(char, sources.coverage)) {
      collected.characters.push({ char, pinyin: pinyinAt(trace, readings, index) });
    } else {
      collected.missing.add(char);
    }
  });
  return collected;
}

// O índice de cada caractere é a posição entre os Han do texto, a mesma de pinyinOverrides
// e das leituras do pinyin-pro.
export function traceCharacters(trace: TraceConfig, sources: TraceSources = {}): TraceCharacters {
  const { ignored, missing, characters } = collect(trace, sources);
  return {
    characters: trace.dedupe ? withoutRepeats(characters) : characters,
    warnings: [
      ...listWarning('trace-ignored-chars', ignored),
      ...listWarning('trace-missing-glyph', missing),
    ],
  };
}
