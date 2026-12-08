import type { TraceConfig } from '@/core/config/schema';

import { hanCharacters } from './han';

type Overrides = TraceConfig['pinyinOverrides'];

function commonPrefix(a: readonly string[], b: readonly string[]): number {
  let length = 0;
  while (length < a.length && length < b.length && a[length] === b[length]) length++;
  return length;
}

function commonSuffix(a: readonly string[], b: readonly string[], prefix: number): number {
  let length = 0;
  const limit = Math.min(a.length, b.length) - prefix;
  while (length < limit && a[a.length - 1 - length] === b[b.length - 1 - length]) length++;
  return length;
}

// Só o trecho editado perde as correções: o que vem antes fica, o que vem depois acompanha.
export function remapOverrides(previousText: string, nextText: string, overrides: Overrides) {
  const before = hanCharacters(previousText);
  const after = hanCharacters(nextText);
  const prefix = commonPrefix(before, after);
  const suffixStart = before.length - commonSuffix(before, after, prefix);
  const shift = after.length - before.length;
  const remapped: Overrides = {};
  for (const [key, reading] of Object.entries(overrides)) {
    const index = Number(key);
    if (index < prefix) remapped[key] = reading;
    else if (index >= suffixStart && index < before.length)
      remapped[String(index + shift)] = reading;
  }
  return remapped;
}

export function withText(trace: TraceConfig, text: string): TraceConfig {
  return {
    ...trace,
    text,
    pinyinOverrides: remapOverrides(trace.text, text, trace.pinyinOverrides),
  };
}
