import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { CodePointRange } from '@/core/trace/coverage';

export const STROKES = join(import.meta.dirname, '..', '..', 'public', 'data', 'strokes');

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

export type ParsedSegment = [op: string, ...values: number[]];

// Lê um path da cena (M, L, C e Z absolutos, em mm) em segmentos.
export function parsePath(d: string): ParsedSegment[] {
  return [...d.matchAll(/([MLCZ])([^MLCZ]*)/g)].map(([, op = '', values = '']) => [
    op,
    ...values.trim().split(/\s+/).filter(Boolean).map(Number),
  ]);
}

export function pathPoints(d: string): [number, number][] {
  return parsePath(d).flatMap(([, ...values]) =>
    Array.from({ length: values.length / 2 }, (_, index): [number, number] => [
      values[2 * index] ?? 0,
      values[2 * index + 1] ?? 0,
    ]),
  );
}
