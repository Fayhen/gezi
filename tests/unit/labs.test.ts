import { describe, expect, it } from 'vitest';

import { labEnabled } from '@/ui/labs';
import type { KeyValueStore } from '@/ui/state/storage';

const LAB = 'sample';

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

describe('labs opt-in', () => {
  it('stays off by default', () => {
    expect(labEnabled(LAB, '?v=1&m=tian-16', memoryStore())).toBe(false);
  });

  it('turns on with ?labs=<name> and remembers it', () => {
    const store = memoryStore();
    expect(labEnabled(LAB, `?labs=${LAB}`, store)).toBe(true);
    expect(labEnabled(LAB, '', store)).toBe(true);
    expect(labEnabled('other', '', store)).toBe(false);
  });

  it('turns off with ?labs=off and forgets it', () => {
    const store = memoryStore();
    labEnabled(LAB, `?labs=${LAB}`, store);
    expect(labEnabled(LAB, '?labs=off', store)).toBe(false);
    expect(labEnabled(LAB, '', store)).toBe(false);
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
    expect(labEnabled(LAB, `?labs=${LAB}`, broken)).toBe(true);
    expect(labEnabled(LAB, '', broken)).toBe(false);
  });
});
