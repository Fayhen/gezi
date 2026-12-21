import type { SheetConfig } from '@/core/config/schema';
import type { Stroke } from '@/core/config/types';
import type { StyleKey } from '@/core/scene/types';

export type GuideStroke = SheetConfig['style']['guide'];

export type RenderStyles = Partial<Record<Exclude<StyleKey, 'guide'>, Stroke>> & {
  guide?: Stroke | GuideStroke;
};

export type LineCap = 'butt' | 'round';

export function lineCapFor(style: StyleKey, styles: RenderStyles): LineCap {
  const guide = styles.guide;
  const dotted =
    style === 'guide' && guide !== undefined && 'pattern' in guide && guide.pattern === 'dotted';
  return dotted ? 'round' : 'butt';
}

export const UI_FONT_FAMILY = "'Gezi Sans', 'Noto Sans SC', sans-serif";

// Nome próprio para as fatias da fonte modelo não se misturarem com o corte 'Gezi Kai' da
// interface, que vem da mesma fonte mas só tem os Hanzi dos botões.
export const MODEL_FONT_FAMILY = "'Gezi Model Kai', serif";
