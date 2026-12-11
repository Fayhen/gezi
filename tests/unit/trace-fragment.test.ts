import { describe, expect, it } from 'vitest';

import { hasTraceFragment } from '@/ui/trace-fragment';

describe('hasTraceFragment', () => {
  it('recognises the trace fragment only by its t key', () => {
    expect(hasTraceFragment('#t=')).toBe(true);
    expect(hasTraceFragment('#tc=1&t=好')).toBe(true);
    expect(hasTraceFragment('#gz-main')).toBe(false);
    expect(hasTraceFragment('#tc=1')).toBe(false);
  });
});
