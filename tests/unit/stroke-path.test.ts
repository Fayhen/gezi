import { readdirSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { STROKE_BOX, strokeToMm } from '@/core/trace/stroke-path';

import { parsePath, pathPoints, STROKES, strokesOf } from '../support/strokes';

describe('strokeToMm', () => {
  const box = { x: 20, y: 30, size: 10 };

  it('maps the 1024 box to millimetres with the Y axis flipped at the baseline 900', () => {
    expect(strokeToMm('M 0 900 L 1024 900 L 1024 -124 Z', box)).toBe('M20 30L30 30L30 40Z');
  });

  it('turns quadratic curves into the equivalent cubic ones', () => {
    const [, curve] = parsePath(
      strokeToMm(`M 0 900 Q ${STROKE_BOX / 2} 900 ${STROKE_BOX} 900`, box),
    );
    expect(curve).toEqual(['C', 23.333, 30, 26.667, 30, 30, 30]);
  });

  it('keeps every stroke of real characters inside the box, rounded to 0.001 mm', () => {
    const paths = [...'一你好鹰'].flatMap(strokesOf).map((stroke) => strokeToMm(stroke, box));
    for (const d of paths) {
      expect(d.startsWith('M')).toBe(true);
      expect(d.endsWith('Z')).toBe(true);
    }
    const all = paths.flatMap(pathPoints);
    const xs = all.map(([x]) => x);
    const ys = all.map(([, y]) => y);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(box.x);
    expect(Math.max(...xs)).toBeLessThanOrEqual(box.x + box.size);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(box.y);
    expect(Math.max(...ys)).toBeLessThanOrEqual(box.y + box.size);
    const rounded = (value: number) => Math.round(value * 1000) / 1000 === value;
    expect(all.every(([x, y]) => rounded(x) && rounded(y))).toBe(true);
  });

  it('only emits M, L, C and Z', () => {
    const ops = new Set(
      strokesOf('鹰').flatMap((stroke) => parsePath(strokeToMm(stroke, box)).map(([op]) => op)),
    );
    expect([...ops].every((op) => 'MLCZ'.includes(op))).toBe(true);
  });

  it('refuses relative commands and repeated coordinate pairs instead of dropping them', () => {
    expect(() => strokeToMm('m 0 900 l 10 0 z', box)).toThrow(/command: m/);
    expect(() => strokeToMm('M 0 900 L 10 900 20 900 Z', box)).toThrow(/arguments for L/);
  });

  // Lê os 9.574 arquivos: leva uns 3 s sozinho, mais com a suíte em paralelo.
  it('converts every stroke of every character in the package', () => {
    const chars = readdirSync(STROKES)
      .filter((file) => file.endsWith('.json') && file !== 'index.json')
      .map((file) => file.slice(0, -'.json'.length));
    expect(chars.length).toBeGreaterThan(9000);
    for (const char of chars) {
      for (const stroke of strokesOf(char)) expect(() => strokeToMm(stroke, box)).not.toThrow();
    }
  }, 30_000);
});
