import { describe, expect, it } from 'vitest';

import { calligraphyEnabled, hasTraceFragment } from '@/ui/labs';
import type { KeyValueStore } from '@/ui/state/storage';

function memoryStore(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

describe('calligraphy opt-in', () => {
  it('stays off by default', () => {
    expect(calligraphyEnabled('?v=1&m=tian-16', '', memoryStore())).toBe(false);
  });

  it('turns on with ?labs=calligraphy and remembers it', () => {
    const store = memoryStore();
    expect(calligraphyEnabled('?labs=calligraphy', '', store)).toBe(true);
    expect(calligraphyEnabled('', '', store)).toBe(true);
  });

  it('turns off with ?labs=off and forgets it', () => {
    const store = memoryStore();
    calligraphyEnabled('?labs=calligraphy', '', store);
    expect(calligraphyEnabled('?labs=off', '#t=你好', store)).toBe(false);
    expect(calligraphyEnabled('', '', store)).toBe(false);
  });

  it('turns on for a link that carries calligraphy text, without remembering it', () => {
    const store = memoryStore();
    expect(calligraphyEnabled('?v=1', '#t=%E4%BD%A0', store)).toBe(true);
    expect(store.data.size).toBe(0);
  });

  it('works without storage', () => {
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
      removeItem: () => {
        throw new Error('denied');
      },
    };
    expect(calligraphyEnabled('?labs=calligraphy', '', broken)).toBe(true);
    expect(calligraphyEnabled('', '', broken)).toBe(false);
  });

  it('recognises the trace fragment only by its t key', () => {
    expect(hasTraceFragment('#t=')).toBe(true);
    expect(hasTraceFragment('#tc=1&t=好')).toBe(true);
    expect(hasTraceFragment('#gz-main')).toBe(false);
    expect(hasTraceFragment('#tc=1')).toBe(false);
  });
});
