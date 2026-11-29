import type { Preset } from './types';

export const pinyinTian16: Preset = {
  id: 'pinyin-tian-16',
  slug: 'pin-yin-tian-zi-ge-16mm',
  title: { hanzi: '拼音田字格', pinyin: 'pīnyīn tiánzìgé' },
  overrides: {
    grid: { kind: 'tian', cell: 16, rowGap: 3 },
    pinyin: { enabled: true, height: 8 },
  },
};
