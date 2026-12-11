import { describe, expect, it } from 'vitest';

import type { PathSegment } from '@/core/scene/types';
import { STROKE_BOX, strokeToMm } from '@/core/trace/stroke-path';

import { strokesOf } from '../support/strokes';

function points(segments: PathSegment[]): [number, number][] {
  return segments.flatMap(([, ...values]) =>
    Array.from({ length: values.length / 2 }, (_, index): [number, number] => [
      values[2 * index] as number,
      values[2 * index + 1] as number,
    ]),
  );
}

describe('strokeToMm', () => {
  const box = { x: 20, y: 30, size: 10 };

  it('maps the 1024 box to millimetres with the Y axis flipped at the baseline 900', () => {
    expect(strokeToMm('M 0 900 L 1024 900 L 1024 -124 Z', box)).toEqual([
      ['M', 20, 30],
      ['L', 30, 30],
      ['L', 30, 40],
      ['Z'],
    ]);
  });

  it('turns quadratic curves into the equivalent cubic ones', () => {
    const [, curve] = strokeToMm(`M 0 900 Q ${STROKE_BOX / 2} 900 ${STROKE_BOX} 900`, box);
    expect(curve).toEqual(['C', 23.333, 30, 26.667, 30, 30, 30]);
  });

  it('keeps every stroke of real characters inside the box, rounded to 0.001 mm', () => {
    const segments = [...'一你好鹰'].flatMap(strokesOf).map((stroke) => strokeToMm(stroke, box));
    for (const stroke of segments) {
      expect(stroke[0]?.[0]).toBe('M');
      expect(stroke.at(-1)).toEqual(['Z']);
    }
    const all = segments.flatMap(points);
    const xs = all.map(([x]) => x);
    const ys = all.map(([, y]) => y);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(box.x);
    expect(Math.max(...xs)).toBeLessThanOrEqual(box.x + box.size);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(box.y);
    expect(Math.max(...ys)).toBeLessThanOrEqual(box.y + box.size);
    expect(
      all.every(([x, y]) => Math.round(x * 1000) / 1000 === x && Math.round(y * 1000) / 1000 === y),
    ).toBe(true);
  });

  it('only emits M, L, C and Z', () => {
    const ops = new Set(
      strokesOf('鹰').flatMap((stroke) => strokeToMm(stroke, box).map(([op]) => op)),
    );
    expect([...ops].every((op) => 'MLCZ'.includes(op))).toBe(true);
  });
});
