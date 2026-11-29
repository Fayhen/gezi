import type { GridKind } from '../core/config/schema';

export type GridName = {
  name: string;
  compact: string;
  glyph: string;
  pinyin: string;
};

// Os nomes em Hanzi e pinyin são iguais nos três idiomas; só a dica é traduzida.
export const GRID_NAMES: Record<GridKind, GridName> = {
  fang: { name: '方格', compact: '方格', glyph: '方', pinyin: 'fānggé' },
  tian: { name: '田字格', compact: '田字格', glyph: '田', pinyin: 'tiánzìgé' },
  mi: { name: '米字格', compact: '米字格', glyph: '米', pinyin: 'mǐzìgé' },
  jing: { name: '井字格', compact: '井字格', glyph: '井', pinyin: 'jǐngzìgé' },
  huigong: { name: '回宫格', compact: '回宫格', glyph: '回', pinyin: 'huígōnggé' },
  mihuigong: { name: '米字回宫格', compact: '米回格', glyph: '米回', pinyin: 'mǐzì huígōnggé' },
  none: { name: '四线三格', compact: '四线三格', glyph: '四线', pinyin: 'sì xiàn sān gé' },
};
