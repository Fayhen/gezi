import { MAX_PAGES } from '@/core/config/limits';
import type { SheetConfig, TraceConfig } from '@/core/config/schema';
import { roundMm } from '@/core/scene/round';
import type { Mm, OverlayItem, PathItem, Warning } from '@/core/scene/types';
import type { TraceCharacter, TraceSources } from '@/core/trace/characters';
import { coversCodePoint } from '@/core/trace/coverage';
import { strokeToMm } from '@/core/trace/stroke-path';

import type { GridGeometry } from './grid';
import { uiText } from './text';

// Medidas do design (docs/design/README.md, "Ordem dos traços"): lado do quadro = altura da faixa
// 四线三格, espaço entre quadros de 0,1 × lado, caractere em 90 % do quadro.
export const STROKE_FRAME_GAP_RATIO = 0.1;
export const STROKE_GLYPH_RATIO = 0.9;
// Número do traço acima do quadro, fora da faixa: só sai se o espaço acima comportar o texto.
export const STROKE_NUMBER_SIZE: Mm = 2.2;
export const STROKE_NUMBER_GAP: Mm = 0.8;
export const STROKE_NUMBER_ROOM: Mm = STROKE_NUMBER_SIZE + STROKE_NUMBER_GAP;
// Abaixo disso o caractere do quadro fica com menos de 5,4 mm (cerca de 15 pt) e os traços de
// caracteres longos se misturam. O quadro segue a faixa, não a célula: trace-small-cell não serve.
export const STROKE_FRAME_MIN: Mm = 6;
// A faixa da célula 0 fica com o pinyin do modelo; os quadros começam na célula 1.
const FIRST_FRAME_COL = 1;
const PAPER_WHITE = '#FFFFFF';
const FLOOR_TOLERANCE = 1e-9;

export type StrokeFrames = {
  side: Mm;
  left: Mm;
  right: Mm;
  capacity: number;
};

type Colors = { previous: string; current: string; outline: string };

// Quanto a máscara pode passar da faixa para cobrir meia espessura das linhas dela, sem invadir
// a borda da linha de cima (rowGap 0) nem a das células (gapToGrid 0) nem o cabeçalho.
type MaskBleed = { firstBandTop: Mm; first: Mm; above: Mm; below: Mm };

export type StrokeOrderPlan = {
  frames: StrokeFrames | undefined;
  colors: Colors;
  outlineWidth: Mm;
  maskBleed: MaskBleed;
  numbered: boolean;
  sources: TraceSources;
};

// Traços from+1 … to: o quadro mostra os anteriores em cinza e esses em destaque.
export type StrokeStep = { from: number; to: number };

function rowFrames(grid: GridGeometry): StrokeFrames | undefined {
  const { band } = grid;
  const left = grid.colLefts[FIRST_FRAME_COL];
  const lastLeft = grid.colLefts.at(-1);
  if (!band || left === undefined || lastLeft === undefined) return undefined;
  const side = band.height;
  const gap = side * STROKE_FRAME_GAP_RATIO;
  const right = lastLeft + grid.cell;
  const capacity = Math.floor((right - left + gap) / (side + gap) + FLOOR_TOLERANCE);
  return capacity > 0 ? { side, left, right, capacity } : undefined;
}

// O número usa o espaço entre linhas; na 1ª linha, o que há acima dela na página.
function hasNumberRoom(grid: GridGeometry): boolean {
  const firstTop = grid.rowTops[0] ?? 0;
  const between = grid.rows > 1 ? grid.rowGap : Number.POSITIVE_INFINITY;
  return Math.min(between, firstTop) >= STROKE_NUMBER_ROOM - FLOOR_TOLERANCE;
}

// Metade da borda vizinha ocupa o espaço entre a faixa e as células. Sem espaço, a máscara
// recua para dentro da faixa: ali a linha da faixa coincide com a borda, e nada visível se perde.
// O fundo do cabeçalho é vazio (os campos ficam 4 mm acima), então a 1ª linha estende a máscara
// por cima dele como as outras. Sem cabeçalho, só até o topo da área.
function maskBleed(grid: GridGeometry, halfLine: Mm, halfBorder: Mm): MaskBleed {
  const firstBandTop = grid.rowTops[0] ?? 0;
  const besideBorder = (room: Mm) => Math.min(halfLine, room - halfBorder);
  return {
    firstBandTop,
    first: grid.header ? halfLine : Math.max(0, Math.min(halfLine, firstBandTop)),
    above: besideBorder(grid.rowGap),
    below: besideBorder(grid.band?.gapToGrid ?? 0),
  };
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
  const { divider, guide, outline, pinyinLine } = config.style;
  return {
    frames: rowFrames(grid),
    colors: { previous: gray, current: config.style.outline.color, outline: divider.color },
    outlineWidth: divider.width,
    maskBleed: maskBleed(grid, Math.max(guide.width, pinyinLine.width) / 2, outline.width / 2),
    numbered: hasNumberRoom(grid),
    sources,
  };
}

// Um traço por quadro enquanto couber. Se não couber, os primeiros continuam um a um (é onde a
// ordem mais importa) e os últimos quadros recebem um traço a mais cada.
export function strokeSteps(strokeCount: number, capacity: number): StrokeStep[] {
  if (capacity <= 0 || strokeCount === 0) return [];
  const frames = Math.min(strokeCount, capacity);
  const base = Math.floor(strokeCount / frames);
  const extra = strokeCount % frames;
  const steps: StrokeStep[] = [];
  let from = 0;
  for (let index = 0; index < frames; index++) {
    const to = from + base + (index >= frames - extra ? 1 : 0);
    steps.push({ from, to });
    from = to;
  }
  return steps;
}

export function stepLabel({ from, to }: StrokeStep): string {
  return to - from === 1 ? String(to) : `${from + 1}–${to}`;
}

function strokesOf(char: string, sources: TraceSources): readonly string[] | undefined {
  return sources.strokes?.[char];
}

// Contorno como anel preenchido (quadrado externo e interno em sentidos opostos): a prévia e o
// PDF só sabem preencher caminhos no overlay.
function outlineRing(x: Mm, y: Mm, side: Mm, width: Mm): string {
  const [left, top, right, bottom] = [x, y, x + side, y + side].map(roundMm);
  const [innerLeft, innerTop, innerRight, innerBottom] = [
    x + width,
    y + width,
    x + side - width,
    y + side - width,
  ].map(roundMm);
  return (
    `M${left} ${top}L${right} ${top}L${right} ${bottom}L${left} ${bottom}Z` +
    `M${innerLeft} ${innerTop}L${innerLeft} ${innerBottom}L${innerRight} ${innerBottom}L${innerRight} ${innerTop}Z`
  );
}

type FrameBox = { x: Mm; y: Mm };

function frameItems(
  strokes: readonly string[],
  step: StrokeStep,
  frame: FrameBox,
  plan: StrokeOrderPlan & { frames: StrokeFrames },
): OverlayItem[] {
  const { side } = plan.frames;
  const glyph = side * STROKE_GLYPH_RATIO;
  const inset = (side - glyph) / 2;
  const box = { x: frame.x + inset, y: frame.y + inset, size: glyph };
  const outline: PathItem = {
    t: 'path',
    d: outlineRing(frame.x, frame.y, side, plan.outlineWidth),
    fill: plan.colors.outline,
  };
  const paths: PathItem[] = strokes.slice(0, step.to).map((stroke, index) => ({
    t: 'path',
    d: strokeToMm(stroke, box),
    fill: index < step.from ? plan.colors.previous : plan.colors.current,
  }));
  if (!plan.numbered) return [outline, ...paths];
  const number = uiText(
    frame.x + side / 2,
    frame.y - STROKE_NUMBER_GAP,
    stepLabel(step),
    STROKE_NUMBER_SIZE,
    'middle',
  );
  return [outline, ...paths, { ...number, color: plan.colors.current }];
}

// Papel branco sobre as linhas da faixa, da célula 1 ao fim da linha, como no design: os quadros
// não disputam espaço com o 四线三格. O papel é o mesmo em todas as páginas, então a máscara vai
// no overlay.
function bandMask(plan: StrokeOrderPlan & { frames: StrokeFrames }, bandTop: Mm): PathItem {
  const { left, right, side } = plan.frames;
  const bleed = plan.maskBleed;
  const isFirstRow = bandTop <= bleed.firstBandTop + FLOOR_TOLERANCE;
  const top = bandTop - (isFirstRow ? bleed.first : bleed.above);
  const height = bandTop + side + bleed.below - top;
  const [x1, y1, x2, y2] = [left, top, right, top + height].map(roundMm);
  return { t: 'path', d: `M${x1} ${y1}L${x2} ${y1}L${x2} ${y2}L${x1} ${y2}Z`, fill: PAPER_WHITE };
}

function hasFrames(plan: StrokeOrderPlan): plan is StrokeOrderPlan & { frames: StrokeFrames } {
  return plan.frames !== undefined;
}

// Os quadros da linha `offset` (0 = primeira) de um caractere com `rowsPerChar` linhas.
export function strokeOrderRow(
  plan: StrokeOrderPlan,
  char: string,
  bandTop: Mm,
  offset: number,
  rowsPerChar: number,
): OverlayItem[] {
  const strokes = strokesOf(char, plan.sources);
  if (!hasFrames(plan) || !strokes) return [];
  const { capacity, left, side } = plan.frames;
  const steps = strokeSteps(strokes.length, capacity * rowsPerChar);
  const rowSteps = steps.slice(offset * capacity, (offset + 1) * capacity);
  if (rowSteps.length === 0) return [];
  const pitch = side * (1 + STROKE_FRAME_GAP_RATIO);
  return [
    bandMask(plan, bandTop),
    ...rowSteps.flatMap((step, index) =>
      frameItems(strokes, step, { x: left + index * pitch, y: bandTop }, plan),
    ),
  ];
}

function listWarning(code: Warning['code'], chars: Iterable<string>): Warning[] {
  const unique = new Set(chars);
  return unique.size > 0
    ? [
        {
          code,
          path: 'trace.strokeOrder',
          params: { chars: [...unique].join(''), count: unique.size },
        },
      ]
    : [];
}

function hasStrokeData(char: string, sources: TraceSources): boolean {
  const { strokeIndex } = sources;
  return strokeIndex === undefined || coversCodePoint(strokeIndex, char.codePointAt(0) ?? 0);
}

type SampledContext = {
  grid: GridGeometry;
  plan: StrokeOrderPlan;
  rowsPerChar: number;
  totalCharacters: number;
};

// A ação "Usar N linhas por caractere" só é oferecida se o texto inteiro ainda couber no limite
// de páginas: senão o botão cortaria o texto (trace-text-truncated) como efeito colateral.
function fitsWithRows(rows: number, context: SampledContext): boolean {
  const perPage = Math.floor(context.grid.rows / rows);
  return perPage > 0 && context.totalCharacters <= MAX_PAGES * perPage;
}

// Um aviso só, para o caractere com mais traços: é ele que decide quantas linhas resolvem.
function sampledWarnings(characters: TraceCharacter[], context: SampledContext): Warning[] {
  const perRow = context.plan.frames?.capacity ?? 0;
  const frames = perRow * context.rowsPerChar;
  const counts = characters.map(({ char }) => ({
    char,
    strokes: strokesOf(char, context.plan.sources)?.length ?? 0,
  }));
  const worst = counts.reduce((most, item) => (item.strokes > most.strokes ? item : most), {
    char: '',
    strokes: 0,
  });
  if (perRow === 0 || worst.strokes <= frames) return [];
  const steps = strokeSteps(worst.strokes, frames);
  const sizes = steps.map(({ from, to }) => to - from);
  const largest = Math.max(...sizes);
  const smallest = Math.min(...sizes);
  const rowsNeeded = Math.ceil(worst.strokes / perRow);
  return [
    {
      code: 'trace-stroke-order-sampled',
      path: 'trace.strokeOrder',
      params: {
        char: worst.char,
        strokes: worst.strokes,
        frames,
        count: sizes.filter((size) => size > 1).length,
        per: smallest > 1 ? `${smallest}–${largest}` : largest,
        ...(fitsWithRows(rowsNeeded, context) ? { rowsNeeded } : {}),
      },
    },
  ];
}

function placementWarnings(grid: GridGeometry, plan: StrokeOrderPlan): Warning[] | undefined {
  if (!grid.band) return [{ code: 'trace-stroke-order-needs-band', path: 'trace.strokeOrder' }];
  if (!plan.frames) {
    return [
      {
        code: 'trace-stroke-order-no-room',
        path: 'trace.strokeOrder',
        params: { cols: grid.cols },
      },
    ];
  }
  return undefined;
}

function smallFrameWarning(plan: StrokeOrderPlan): Warning[] {
  const side = plan.frames?.side ?? 0;
  if (side >= STROKE_FRAME_MIN) return [];
  return [
    {
      code: 'trace-stroke-order-small-frame',
      path: 'trace.strokeOrder',
      params: { band: side, glyph: roundMm(side * STROKE_GLYPH_RATIO), min: STROKE_FRAME_MIN },
    },
  ];
}

type WarningContext = {
  // Os caracteres que cabem na folha e o total do texto, antes do corte do limite de páginas.
  characters: TraceCharacter[];
  totalCharacters: number;
  rowsPerChar: number;
};

export function strokeOrderWarnings(
  grid: GridGeometry,
  plan: StrokeOrderPlan,
  { characters, totalCharacters, rowsPerChar }: WarningContext,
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
    ...smallFrameWarning(plan),
    ...sampledWarnings(characters, { grid, plan, rowsPerChar, totalCharacters }),
  ];
}
