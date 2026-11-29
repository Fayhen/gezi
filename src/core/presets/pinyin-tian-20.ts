import type { Preset } from './types';

export const pinyinTian20: Preset = {
  id: 'pinyin-tian-20',
  slug: 'pin-yin-tian-zi-ge-20mm',
  title: { hanzi: '拼音田字格', pinyin: 'pīnyīn tiánzìgé' },
  overrides: {
    grid: { kind: 'tian', cell: 20, rowGap: 4 },
    pinyin: { enabled: true, height: 10 },
  },
};
