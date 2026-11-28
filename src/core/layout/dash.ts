import { roundMm } from '../scene/round';
import type { Mm } from '../scene/types';

export const DEFAULT_DASH_TARGET: Mm = 1.07;

const MIN_SEGMENTS = 3;

export type SymmetricDash = { segments: number; dash: Mm };

function nearestOdd(value: number): number {
  return Math.round((value - 1) / 2) * 2 + 1;
}

export function symmetricDash(length: Mm, target: Mm = DEFAULT_DASH_TARGET): SymmetricDash {
  const segments = Math.max(MIN_SEGMENTS, nearestOdd(length / target));
  return { segments, dash: roundMm(length / segments) };
}
