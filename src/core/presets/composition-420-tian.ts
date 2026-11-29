import type { Preset } from './types';

export const composition420Tian: Preset = {
  id: 'composition-420-tian',
  slug: 'zuo-wen-zhi-420-tian-zi-ge',
  title: { hanzi: '作文纸', pinyin: 'zuòwénzhǐ' },
  overrides: {
    page: { margins: { top: 14.266, right: 15, bottom: 20.053, left: 15 } },
    grid: { kind: 'tian', cell: 9, rowGap: 3.684 },
    counter: { enabled: true, every: 100 },
  },
};
