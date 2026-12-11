import { pinyin } from 'pinyin-pro';

import { DEFAULT_TRACE } from '@/core/config/defaults';
import type { SheetConfig, TraceConfig } from '@/core/config/schema';
import { applyOverrides, resolvePreset } from '@/core/presets';
import type { OverlayItem, PathItem, TextItem } from '@/core/scene/types';

export const NIHAO = '你好世界';

export function withTrace(
  config: SheetConfig,
  trace: Partial<TraceConfig>,
): SheetConfig & { trace: TraceConfig } {
  return { ...config, trace: { ...DEFAULT_TRACE, ...trace } };
}

// A folha do critério do SPEC-07: 田字格 16 mm com faixa de pinyin e 1 cópia em cinza.
export function nihaoSheet(): SheetConfig & { trace: TraceConfig } {
  const paper = applyOverrides(resolvePreset('pinyin-tian-16'), {});
  return withTrace(paper, { text: NIHAO, traceCopies: 1 });
}

export function contextReadings(text: string): string[] {
  return pinyin(text.replace(/\P{Script=Han}/gu, ''), { type: 'array' });
}

export function overlayTexts(overlay: readonly OverlayItem[] = []): TextItem[] {
  return overlay.filter((item): item is TextItem => item.t === 'text');
}

export function overlayPaths(overlay: readonly OverlayItem[] = []): PathItem[] {
  return overlay.filter((item): item is PathItem => item.t === 'path');
}

export function modelGlyphs(overlay: readonly OverlayItem[] = []): TextItem[] {
  return overlayTexts(overlay).filter((item) => item.font === 'model');
}

const PAPER_WHITE = '#FFFFFF';

function subpaths(path: PathItem): number {
  return path.d.split('M').length - 1;
}

// O overlay da ordem dos traços tem três tipos de caminho: a máscara branca sobre a faixa, o
// contorno de cada quadro (anel com dois subcaminhos) e os traços.
export function bandMasks(overlay: readonly OverlayItem[] = []): PathItem[] {
  return overlayPaths(overlay).filter((path) => path.fill === PAPER_WHITE);
}

export function frameOutlines(overlay: readonly OverlayItem[] = []): PathItem[] {
  return overlayPaths(overlay).filter((path) => path.fill !== PAPER_WHITE && subpaths(path) === 2);
}

export function strokePaths(overlay: readonly OverlayItem[] = []): PathItem[] {
  return overlayPaths(overlay).filter((path) => path.fill !== PAPER_WHITE && subpaths(path) === 1);
}

export function strokeNumbers(overlay: readonly OverlayItem[] = []): string[] {
  return overlayTexts(overlay)
    .filter((item) => item.font === 'ui' && /^\d/.test(item.text))
    .map((item) => item.text);
}
