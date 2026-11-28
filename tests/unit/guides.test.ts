import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../../src/core/config/defaults';
import { GRID_KINDS } from '../../src/core/config/schema';
import { symmetricDots } from '../../src/core/layout/dash';
import { cellGuides } from '../../src/core/layout/guides';
import type { LineItem } from '../../src/core/scene/types';

const dashed = DEFAULT_CONFIG.style.guide;
const DASH_ROUNDING = 0.0005;

function lengthOf(item: LineItem): number {
  return Math.hypot(item.x2 - item.x1, item.y2 - item.y1);
}

describe('cellGuides', () => {
  const cell = { x: 10, y: 20, size: 9 };

  it.each([
    ['fang', 0],
    ['tian', 2],
    ['mi', 4],
    ['jing', 4],
    ['huigong', 4],
    ['mihuigong', 8],
    ['none', 0],
  ] as const)('draws %s with %i guides', (kind, count) => {
    expect(cellGuides(kind, cell, 0.5, dashed)).toHaveLength(count);
  });

  it('draws 田 through the centre with 9 dashes of 1 mm in a 9 mm cell', () => {
    expect(cellGuides('tian', cell, 0.5, dashed)).toEqual([
      { t: 'line', x1: 10, y1: 24.5, x2: 19, y2: 24.5, style: 'guide', dash: [1, 1] },
      { t: 'line', x1: 14.5, y1: 20, x2: 14.5, y2: 29, style: 'guide', dash: [1, 1] },
    ]);
  });

  it('measures 米 diagonals as cell × √2', () => {
    const [, , diagonal] = cellGuides('mi', { x: 0, y: 0, size: 20 }, 0.5, dashed);
    expect(diagonal?.dash).toEqual([1.048, 1.048]);
  });

  it('centres the 回 inner square at innerRatio × cell', () => {
    const [top] = cellGuides('huigong', { x: 0, y: 0, size: 16 }, 0.5, dashed);
    expect(top).toMatchObject({ x1: 4, y1: 4, x2: 12, y2: 4 });
  });

  it('draws solid guides without a dash pattern', () => {
    const guides = cellGuides('tian', cell, 0.5, { ...dashed, pattern: 'solid' });
    expect(guides.every((guide) => guide.dash === undefined)).toBe(true);
  });

  it('puts dots on both ends and on the centre of a dotted guide', () => {
    expect(symmetricDots(9)).toEqual({ gaps: 8, gap: 1.125 });
    const [horizontal] = cellGuides('tian', cell, 0.5, { ...dashed, pattern: 'dotted' });
    expect(horizontal?.dash).toEqual([0, 1.125]);
  });

  it('gives every dashed guide an odd number of segments, symmetric about the cell axes', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...GRID_KINDS),
        fc.double({ min: 6, max: 30, noNaN: true }),
        fc.double({ min: 0.3, max: 0.8, noNaN: true }),
        fc.double({ min: 0.5, max: 3, noNaN: true }),
        (kind, size, innerRatio, dashTarget) => {
          const box = { x: 0, y: 0, size };
          const centre = size / 2;
          for (const guide of cellGuides(kind, box, innerRatio, { ...dashed, dashTarget })) {
            const [on] = guide.dash ?? [0];
            const length = lengthOf(guide);
            const segments = Math.round(length / on);
            expect(segments % 2).toBe(1);
            expect(Math.abs(segments * on - length)).toBeLessThanOrEqual(
              segments * DASH_ROUNDING + 0.002,
            );
            const midX = (guide.x1 + guide.x2) / 2;
            const midY = (guide.y1 + guide.y2) / 2;
            const onAxis = Math.abs(midX - centre) < 0.001 || Math.abs(midY - centre) < 0.001;
            expect(onAxis).toBe(true);
          }
        },
      ),
    );
  });
});
