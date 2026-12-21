import { signal } from '@preact/signals';
import { describe, expect, it } from 'vitest';

import { clampedPage, keepPageInRange } from '@/ui/preview/page-selection';

describe('clampedPage', () => {
  it('keeps the index between the first and the last page', () => {
    expect(clampedPage(4, 5)).toBe(4);
    expect(clampedPage(4, 2)).toBe(1);
    expect(clampedPage(-1, 3)).toBe(0);
  });
});

describe('keepPageInRange', () => {
  it('stays on the page it showed after the sheet shrinks and grows back', () => {
    const selected = signal(4);
    const pageCount = signal(5);
    const stop = keepPageInRange(selected, pageCount);

    pageCount.value = 2;
    expect(selected.value).toBe(1);
    pageCount.value = 5;
    expect(selected.value).toBe(1);
    stop();
  });

  it('leaves the selection alone while it is in range', () => {
    const selected = signal(2);
    const pageCount = signal(3);
    const stop = keepPageInRange(selected, pageCount);

    pageCount.value = 4;
    selected.value = 3;
    pageCount.value = 4;
    expect(selected.value).toBe(3);
    stop();
  });
});
