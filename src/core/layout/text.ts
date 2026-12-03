import { roundMm } from '@/core/scene/round';
import type { Mm, TextAnchor, TextItem } from '@/core/scene/types';

export const MUTED_TEXT_COLOR = '#6B6B6B';

export function uiText(x: Mm, y: Mm, text: string, size: Mm, anchor: TextAnchor): TextItem {
  return {
    t: 'text',
    x: roundMm(x),
    y: roundMm(y),
    text,
    size,
    color: MUTED_TEXT_COLOR,
    anchor,
    font: 'ui',
  };
}

const CJK_START = 0x2e80;
const CJK_ADVANCE_EM = 1;
const LATIN_ADVANCE_EM = 0.6;

// O núcleo não tem métricas de fonte; a largura é estimada por caractere.
export function estimateTextWidth(text: string, size: Mm): Mm {
  let ems = 0;
  for (const char of text) {
    ems += (char.codePointAt(0) ?? 0) >= CJK_START ? CJK_ADVANCE_EM : LATIN_ADVANCE_EM;
  }
  return ems * size;
}
