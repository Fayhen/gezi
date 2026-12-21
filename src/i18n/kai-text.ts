import { CHINESE_HEADER_LABELS } from '@/core/layout/header';
import { PRESETS } from '@/core/presets';

import { BRAND_HANZI } from './brand';
import { GRID_NAMES } from './grid-names';

const HAN = /\p{Script=Han}/u;

// Tudo o que a interface escreve em --gz-font-kai precisa estar aqui: o corte 'Gezi Kai' da
// LXGW WenKai GB gerado no build (scripts/build-fonts.mjs) só tem estes caracteres.
const KAI_SOURCES = [
  BRAND_HANZI,
  ...Object.values(CHINESE_HEADER_LABELS),
  ...Object.values(GRID_NAMES).flatMap((grid) => [grid.name, grid.compact, grid.glyph]),
  ...PRESETS.flatMap((preset) => (preset.title ? [preset.title.hanzi] : [])),
];

export const KAI_TEXT = [...new Set(KAI_SOURCES.join(''))]
  .filter((char) => HAN.test(char))
  .sort()
  .join('');
