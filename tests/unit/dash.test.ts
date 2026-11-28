import { describe, expect, it } from 'vitest';
import { symmetricDash } from '../../src/core/layout/dash';

describe('symmetricDash', () => {
  it.each([
    { length: 9, segments: 9, dash: 1 },
    { length: 16, segments: 15, dash: 1.067 },
    { length: 20, segments: 19, dash: 1.053 },
  ])(
    'splits a $length mm guide into $segments segments of $dash mm',
    ({ length, segments, dash }) => {
      expect(symmetricDash(length)).toEqual({ segments, dash });
    },
  );

  it('always yields an odd number of segments, at least three', () => {
    for (let length = 0.5; length <= 45; length += 0.25) {
      const { segments } = symmetricDash(length);
      expect(segments % 2).toBe(1);
      expect(segments).toBeGreaterThanOrEqual(3);
    }
  });
});
