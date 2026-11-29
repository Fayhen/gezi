import type { Preset } from './types';

export const pinyinLines: Preset = {
  id: 'pinyin-lines',
  slug: 'si-xian-san-ge',
  overrides: {
    grid: { kind: 'none', rowGap: 6 },
    pinyin: { enabled: true },
  },
};
