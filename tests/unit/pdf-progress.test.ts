import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { delayedFlag } from '../../src/ui/state/pdf-progress';

describe('progress shown only after 300 ms', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('stays hidden for a fast PDF', () => {
    const changes: boolean[] = [];
    const flag = delayedFlag((visible) => changes.push(visible));
    flag.start();
    vi.advanceTimersByTime(299);
    flag.stop();
    vi.advanceTimersByTime(1000);
    expect(changes).toEqual([]);
  });

  it('appears at 300 ms and goes away when the PDF is ready', () => {
    const changes: boolean[] = [];
    const flag = delayedFlag((visible) => changes.push(visible));
    flag.start();
    vi.advanceTimersByTime(300);
    expect(changes).toEqual([true]);
    flag.stop();
    expect(changes).toEqual([true, false]);
  });
});
