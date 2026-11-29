import type { Preset } from './types';

export const composition400: Preset = {
  id: 'composition-400',
  slug: 'zuo-wen-zhi-400',
  title: { hanzi: '作文纸', pinyin: 'zuòwénzhǐ' },
  overrides: {
    page: { margins: { top: 14.266, right: 15, bottom: 20.053, left: 15 } },
    grid: { kind: 'fang', cell: 9, rows: 20, rowGap: 3.684 },
    counter: { enabled: true, every: 100 },
  },
};
