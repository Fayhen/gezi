import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { CodePointRange } from '@/core/trace/coverage';

const STROKES = join(import.meta.dirname, '..', '..', 'public', 'data', 'strokes');

export type StrokeFile = { strokes: string[]; medians: number[][][] };

export function strokesOf(char: string): string[] {
  return (JSON.parse(readFileSync(join(STROKES, `${char}.json`), 'utf8')) as StrokeFile).strokes;
}

export function strokeIndex(): CodePointRange[] {
  return JSON.parse(readFileSync(join(STROKES, 'index.json'), 'utf8')) as CodePointRange[];
}

export function strokeData(text: string): Record<string, string[]> {
  return Object.fromEntries([...new Set(text)].map((char) => [char, strokesOf(char)]));
}
