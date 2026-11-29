import type { SheetConfig } from './schema';
import type { HexColor } from './types';

// SPEC-06: os quatro estilos de cor, com os valores de docs/design/tokens.css (--gz-style-*).
export const LINE_STYLES = {
  red: { line: '#D23F31', guide: '#E89A92' },
  green: { line: '#2E7D4F', guide: '#9CC7AC' },
  black: { line: '#2B2B2B', guide: '#A6A6A6' },
  blue: { line: '#2F5FA7', guide: '#9DB5DC' },
} as const satisfies Record<string, { line: HexColor; guide: HexColor }>;

export type LineStyleId = keyof typeof LINE_STYLES;

export const LINE_STYLE_IDS = Object.keys(LINE_STYLES) as LineStyleId[];

export const DEFAULT_LINE_STYLE: LineStyleId = 'red';

export function matchingStyle(style: SheetConfig['style']): LineStyleId | undefined {
  const same = (a: string, b: string) => a.toUpperCase() === b.toUpperCase();
  return LINE_STYLE_IDS.find(
    (id) =>
      same(style.outline.color, LINE_STYLES[id].line) &&
      same(style.divider.color, LINE_STYLES[id].line) &&
      same(style.guide.color, LINE_STYLES[id].guide),
  );
}

export function colorsFor(line: HexColor, guide: HexColor) {
  return {
    style: {
      outline: { color: line },
      divider: { color: line },
      pinyinLine: { color: line },
      guide: { color: guide },
    },
  };
}

export function lineStyleColors(id: LineStyleId) {
  return colorsFor(LINE_STYLES[id].line, LINE_STYLES[id].guide);
}
