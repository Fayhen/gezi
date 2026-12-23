import { MAX_PAGES } from '@/core/config/limits';
import type { SheetConfig, TraceConfig } from '@/core/config/schema';
import type { HexColor } from '@/core/config/types';
import { roundMm } from '@/core/scene/round';
import type { Mm, OverlayItem, TextItem, Warning } from '@/core/scene/types';
import { type TraceCharacter, type TraceSources, traceCharacters } from '@/core/trace/characters';

import { type GridGeometry, isPinyinOnly } from './grid';
import {
  isStrokeOrderOn,
  type StrokeOrderPlan,
  strokeOrderPlan,
  strokeOrderRow,
  strokeOrderWarnings,
} from './stroke-order';
import { estimateTextWidth } from './text';

export type TraceLayoutOptions = TraceSources;

export const MODEL_SIZE_RATIO = 0.85;

// Centro do corpo ideográfico da LXGW WenKai GB acima da linha de base, em em: OS/2 typoAscender 880
// e typoDescender −120 (unitsPerEm 1000). tests/unit/model-font.test.ts confere contra a fonte.
export const MODEL_EM_CENTER = 0.38;

// Altura-x da Source Sans 3 (486/1000): o pinyin enche a zona do meio do 四线三格.
export const PINYIN_X_HEIGHT_EM = 0.486;

export const TRACE_SMALL_CELL: Mm = 10;
const TENTHS = 10;
export const MODEL_TEXT_COLOR: HexColor = '#000000';

const BAND_SPACES = 3;
const PINYIN_BASELINE_LINE = 2;

export type TracedPages = { overlays: OverlayItem[][]; characters: string; warnings: Warning[] };

type RowPlan = { row: number; offset: number; character: TraceCharacter };

type RowContext = { rowsPerChar: number; strokeOrder: StrokeOrderPlan | undefined };

function hexChannel(value: number): string {
  return Math.round(value).toString(16).padStart(2, '0').toUpperCase();
}

// Preto sobre branco na opacidade pedida, como cor sólida: o PDF fica sem transparência.
export function traceGray(opacity: number): HexColor {
  const channel = hexChannel(255 * (1 - opacity));
  return `#${channel}${channel}${channel}`;
}

export function maxTraceCopies(cols: number): number {
  return Math.max(0, cols - 1);
}

function fillsWholeRow(trace: TraceConfig): boolean {
  return trace.traceCopies === 0;
}

function copiesPerRow(trace: TraceConfig, cols: number): number {
  const room = maxTraceCopies(cols);
  return fillsWholeRow(trace) ? room : Math.min(trace.traceCopies, room);
}

type PageGrid = Pick<GridGeometry, 'cols' | 'rows'>;

export function fillPage(trace: TraceConfig, { cols, rows }: PageGrid): TraceConfig {
  return { ...trace, traceCopies: maxTraceCopies(cols), rowsPerChar: Math.max(1, rows) };
}

export function fillsPage(trace: TraceConfig, { cols, rows }: PageGrid): boolean {
  return copiesPerRow(trace, cols) === maxTraceCopies(cols) && trace.rowsPerChar >= rows;
}

function modelText(x: Mm, y: Mm, char: string, size: Mm, color: string): TextItem {
  return {
    t: 'text',
    x: roundMm(x),
    y: roundMm(y),
    text: char,
    size: roundMm(size),
    color,
    anchor: 'middle',
    font: 'model',
  };
}

function pinyinText(grid: GridGeometry, row: number, pinyin: string): TextItem | undefined {
  const { band } = grid;
  const left = grid.colLefts[0];
  const top = grid.rowTops[row];
  if (!band || left === undefined || top === undefined) return undefined;
  const spacing = band.height / BAND_SPACES;
  const fitted = grid.cell / estimateTextWidth(pinyin, 1);
  const size = Math.min(spacing / PINYIN_X_HEIGHT_EM, fitted);
  return {
    t: 'text',
    x: roundMm(left + grid.cell / 2),
    y: roundMm(top + PINYIN_BASELINE_LINE * spacing),
    text: pinyin,
    size: roundMm(size),
    color: MODEL_TEXT_COLOR,
    anchor: 'middle',
    font: 'ui',
  };
}

function strokeFrames(grid: GridGeometry, plan: RowPlan, context: RowContext): OverlayItem[] {
  const top = grid.rowTops[plan.row];
  if (!context.strokeOrder || top === undefined) return [];
  return strokeOrderRow(
    context.strokeOrder,
    plan.character.char,
    top,
    plan.offset,
    context.rowsPerChar,
  );
}

function rowItems(
  trace: TraceConfig,
  grid: GridGeometry,
  plan: RowPlan,
  context: RowContext,
): OverlayItem[] {
  const { row, character } = plan;
  const size = grid.cell * MODEL_SIZE_RATIO;
  const baseline = grid.cellTop(row) + grid.cell / 2 + MODEL_EM_CENTER * size;
  const gray = traceGray(trace.traceOpacity);
  const cells = grid.colLefts.slice(0, 1 + copiesPerRow(trace, grid.cols));
  const glyphs = cells.map((left, col) =>
    modelText(
      left + grid.cell / 2,
      baseline,
      character.char,
      size,
      col === 0 ? MODEL_TEXT_COLOR : gray,
    ),
  );
  const pinyin = character.pinyin ? pinyinText(grid, row, character.pinyin) : undefined;
  const frames = strokeFrames(grid, plan, context);
  return pinyin ? [...glyphs, pinyin, ...frames] : [...glyphs, ...frames];
}

function paperWarnings(config: SheetConfig, trace: TraceConfig, grid: GridGeometry): Warning[] {
  const warnings: Warning[] = [];
  if (grid.cell < TRACE_SMALL_CELL) {
    warnings.push({
      code: 'trace-small-cell',
      path: 'grid.cell',
      params: {
        min: TRACE_SMALL_CELL,
        cell: grid.cell,
        model: Math.round(grid.cell * MODEL_SIZE_RATIO * TENTHS) / TENTHS,
      },
    });
  }
  if (trace.pinyin === 'auto' && !config.pinyin.enabled) {
    warnings.push({ code: 'trace-pinyin-needs-band', path: 'pinyin.enabled' });
  }
  return warnings;
}

function copiesWarnings(trace: TraceConfig, grid: GridGeometry): Warning[] {
  const max = maxTraceCopies(grid.cols);
  if (fillsWholeRow(trace) || trace.traceCopies <= max) return [];
  if (max === 0) return [{ code: 'trace-no-room-for-copies', path: 'trace.traceCopies' }];
  return [{ code: 'trace-copies-reduced', path: 'trace.traceCopies', params: { max } }];
}

function rowsPerCharacter(trace: TraceConfig, grid: GridGeometry, warnings: Warning[]): number {
  if (trace.rowsPerChar <= grid.rows) return trace.rowsPerChar;
  warnings.push({
    code: 'trace-rows-per-char-reduced',
    path: 'trace.rowsPerChar',
    params: { max: grid.rows },
  });
  return grid.rows;
}

function fitPages(
  characters: TraceCharacter[],
  rowsPerChar: number,
  perPage: number,
  warnings: Warning[],
) {
  const capacity = MAX_PAGES * perPage;
  const total = characters.length;
  if (total <= capacity) return characters;
  warnings.push({
    code: 'trace-text-truncated',
    path: 'trace.text',
    params: { kept: capacity, total, omitted: total - capacity, rowsPerChar },
  });
  return characters.slice(0, capacity);
}

function pageRows(characters: TraceCharacter[], rowsPerChar: number): RowPlan[] {
  return characters.flatMap((character, index) =>
    Array.from({ length: rowsPerChar }, (_, offset) => ({
      row: index * rowsPerChar + offset,
      offset,
      character,
    })),
  );
}

// Os caracteres preenchem as linhas em ordem; um caractere nunca é partido entre páginas.
export function traceOverlays(
  config: SheetConfig,
  grid: GridGeometry,
  options: TraceLayoutOptions = {},
): TracedPages | undefined {
  const { trace } = config;
  if (!trace) return undefined;
  if (isPinyinOnly(config)) {
    return {
      overlays: [],
      characters: '',
      warnings: [{ code: 'trace-needs-cells', path: 'grid.kind' }],
    };
  }
  if (grid.rows === 0) return { overlays: [[]], characters: '', warnings: [] };
  const warnings = paperWarnings(config, trace, grid);
  const text = traceCharacters(trace, options);
  warnings.push(...text.warnings, ...copiesWarnings(trace, grid));
  const rowsPerChar = rowsPerCharacter(trace, grid, warnings);
  const perPage = Math.floor(grid.rows / rowsPerChar);
  const characters = fitPages(text.characters, rowsPerChar, perPage, warnings);
  const strokeOrder = isStrokeOrderOn(trace)
    ? strokeOrderPlan(config, grid, traceGray(trace.traceOpacity), options)
    : undefined;
  if (strokeOrder) {
    warnings.push(
      ...strokeOrderWarnings(grid, strokeOrder, {
        characters,
        totalCharacters: text.characters.length,
        rowsPerChar,
      }),
    );
  }
  const context: RowContext = { rowsPerChar, strokeOrder };
  const pageCount = Math.max(1, Math.ceil(characters.length / perPage));
  const overlays = Array.from({ length: pageCount }, (_, page) =>
    pageRows(characters.slice(page * perPage, (page + 1) * perPage), rowsPerChar).flatMap((plan) =>
      rowItems(trace, grid, plan, context),
    ),
  );
  return { overlays, characters: characters.map(({ char }) => char).join(''), warnings };
}
