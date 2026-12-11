import type { SheetConfig, TraceConfig } from '@/core/config/schema';
import { roundMm } from '@/core/scene/round';
import type { Mm, PathItem, Warning } from '@/core/scene/types';
import type { TraceCharacter, TraceSources } from '@/core/trace/characters';
import { coversCodePoint } from '@/core/trace/coverage';
import { strokeToMm } from '@/core/trace/stroke-path';

import type { GridGeometry } from './grid';

// Lado do quadro = altura da faixa 四线三格; o espaço entre quadros é uma fração do lado.
export const STROKE_FRAME_GAP_RATIO = 0.1;
// A caixa de 1024 unidades ocupa a mesma fração do quadro que o modelo ocupa da célula.
export const STROKE_GLYPH_RATIO = 0.85;
// A faixa da célula 0 fica com o pinyin do modelo; os quadros começam na célula 1.
const FIRST_FRAME_COL = 1;

export type StrokeFrames = {
  side: Mm;
  left: Mm;
  capacity: number;
};

export type StrokeOrderPlan = {
  frames: StrokeFrames | undefined;
  colors: { previous: string; current: string };
  sources: TraceSources;
};

export type StrokeStep = { from: number; to: number };

function rowFrames(grid: GridGeometry): StrokeFrames | undefined {
  const { band } = grid;
  const left = grid.colLefts[FIRST_FRAME_COL];
  const lastLeft = grid.colLefts.at(-1);
  if (!band || left === undefined || lastLeft === undefined) return undefined;
  const side = band.height;
  const gap = side * STROKE_FRAME_GAP_RATIO;
  const width = lastLeft + grid.cell - left;
  const capacity = Math.floor((width + gap) / (side + gap) + 1e-9);
  return capacity > 0 ? { side, left, capacity } : undefined;
}

export function isStrokeOrderOn(trace: TraceConfig): boolean {
  return trace.strokeOrder === true;
}

export function strokeOrderPlan(
  config: SheetConfig,
  grid: GridGeometry,
  gray: string,
  sources: TraceSources,
): StrokeOrderPlan {
  return {
    frames: rowFrames(grid),
    colors: { previous: gray, current: config.style.outline.color },
    sources,
  };
}

// Com mais traços que quadros, avança em passos iguais e termina sempre no caractere completo.
export function strokeSteps(strokeCount: number, capacity: number): StrokeStep[] {
  if (capacity <= 0 || strokeCount === 0) return [];
  const step = Math.ceil(strokeCount / capacity);
  const ends = Array.from({ length: Math.ceil(strokeCount / step) }, (_, index) =>
    Math.min(strokeCount, (index + 1) * step),
  );
  return ends.map((to, index) => ({ from: index === 0 ? 0 : (ends[index - 1] ?? 0), to }));
}

function strokesOf(char: string, sources: TraceSources): readonly string[] | undefined {
  return sources.strokes?.[char];
}

function frameItems(
  strokes: readonly string[],
  { from, to }: StrokeStep,
  box: { x: Mm; y: Mm; size: Mm },
  colors: StrokeOrderPlan['colors'],
): PathItem[] {
  return strokes.slice(0, to).map((stroke, index) => ({
    t: 'path',
    d: strokeToMm(stroke, box),
    fill: index < from ? colors.previous : colors.current,
  }));
}

// Os quadros da linha `offset` (0 = primeira) de um caractere com `rowsPerChar` linhas.
export function strokeOrderRow(
  plan: StrokeOrderPlan,
  char: string,
  bandTop: Mm,
  offset: number,
  rowsPerChar: number,
): PathItem[] {
  const { frames } = plan;
  const strokes = strokesOf(char, plan.sources);
  if (!frames || !strokes) return [];
  const steps = strokeSteps(strokes.length, frames.capacity * rowsPerChar);
  const rowSteps = steps.slice(offset * frames.capacity, (offset + 1) * frames.capacity);
  const glyph = frames.side * STROKE_GLYPH_RATIO;
  const inset = (frames.side - glyph) / 2;
  const pitch = frames.side * (1 + STROKE_FRAME_GAP_RATIO);
  return rowSteps.flatMap((step, index) =>
    frameItems(
      strokes,
      step,
      {
        x: roundMm(frames.left + index * pitch + inset),
        y: roundMm(bandTop + inset),
        size: glyph,
      },
      plan.colors,
    ),
  );
}

function listWarning(code: Warning['code'], chars: Iterable<string>): Warning[] {
  const unique = new Set(chars);
  return unique.size > 0
    ? [{ code, path: 'trace.text', params: { chars: [...unique].join(''), count: unique.size } }]
    : [];
}

function hasStrokeData(char: string, sources: TraceSources): boolean {
  const { strokeIndex } = sources;
  return strokeIndex === undefined || coversCodePoint(strokeIndex, char.codePointAt(0) ?? 0);
}

function sampledChars(characters: TraceCharacter[], plan: StrokeOrderPlan, rowsPerChar: number) {
  const capacity = (plan.frames?.capacity ?? 0) * rowsPerChar;
  return characters
    .map(({ char }) => char)
    .filter((char) => (strokesOf(char, plan.sources)?.length ?? 0) > capacity);
}

function placementWarnings(grid: GridGeometry, plan: StrokeOrderPlan): Warning[] | undefined {
  if (!grid.band) return [{ code: 'trace-stroke-order-needs-band', path: 'pinyin.enabled' }];
  if (!plan.frames) return [{ code: 'trace-stroke-order-no-room', path: 'trace.strokeOrder' }];
  return undefined;
}

export function strokeOrderWarnings(
  grid: GridGeometry,
  plan: StrokeOrderPlan,
  characters: TraceCharacter[],
  rowsPerChar: number,
): Warning[] {
  const placement = placementWarnings(grid, plan);
  if (placement) return placement;
  const chars = characters.map(({ char }) => char);
  const unavailable = new Set(plan.sources.unavailableStrokes ?? []);
  return [
    ...listWarning(
      'trace-missing-strokes',
      chars.filter((char) => !hasStrokeData(char, plan.sources)),
    ),
    ...listWarning(
      'trace-strokes-unavailable',
      chars.filter((char) => unavailable.has(char)),
    ),
    ...listWarning('trace-stroke-order-sampled', sampledChars(characters, plan, rowsPerChar)),
  ];
}
