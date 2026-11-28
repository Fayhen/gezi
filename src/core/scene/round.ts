import type { Mm } from './types';

const PRECISION = 1000;

export function roundMm(value: Mm): Mm {
  return Math.round(value * PRECISION) / PRECISION;
}
