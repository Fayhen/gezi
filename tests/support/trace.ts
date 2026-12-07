import { pinyin } from 'pinyin-pro';

import { DEFAULT_TRACE } from '@/core/config/defaults';
import type { SheetConfig, TraceConfig } from '@/core/config/schema';
import { applyOverrides, resolvePreset } from '@/core/presets';
import type { TextItem } from '@/core/scene/types';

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

export function modelGlyphs(overlay: readonly TextItem[] = []): TextItem[] {
  return overlay.filter((item) => item.font === 'model');
}
