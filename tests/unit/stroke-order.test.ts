import { describe, expect, it } from 'vitest';

import { lineStyleColors } from '@/core/config/styles';
import { layout } from '@/core/layout';
import { computeGrid } from '@/core/layout/grid';
import { STROKE_FRAME_GAP_RATIO, strokeSteps } from '@/core/layout/stroke-order';
import { traceGray } from '@/core/layout/trace';
import { applyOverrides, type PresetOverrides, resolvePreset } from '@/core/presets';
import type { PathItem, Warning } from '@/core/scene/types';

import { strokeData, strokeIndex } from '../support/strokes';
import { modelGlyphs, overlayPaths, withTrace } from '../support/trace';

const OUTLINE = '#D23F31';
const GRAY = traceGray(0.25);

function strokeSheet(text: string, overrides: PresetOverrides = {}) {
  const paper = applyOverrides(resolvePreset('pinyin-tian-16'), overrides);
  return withTrace(paper, { text, traceCopies: 1, strokeOrder: true });
}

function sources(text: string) {
  return { trace: { strokes: strokeData(text), strokeIndex: strokeIndex() } };
}

function codes(warnings: Warning[]): string[] {
  return warnings.map(({ code }) => code);
}

// Cada traço fica dentro do quadrado do seu quadro na faixa: agrupa pela posição do quadrado.
function frames(paths: PathItem[], config = strokeSheet('')): PathItem[][] {
  const grid = computeGrid(config);
  const left = grid.colLefts[1] ?? 0;
  const top = grid.rowTops[0] ?? 0;
  const pitch = config.pinyin.height * (1 + STROKE_FRAME_GAP_RATIO);
  const groups = new Map<string, PathItem[]>();
  for (const path of paths) {
    const row = Math.floor((Math.min(...ys(path)) - top) / grid.rowHeight);
    const col = Math.floor((Math.min(...xs(path)) - left) / pitch);
    const key = `${row}|${col}`;
    groups.set(key, [...(groups.get(key) ?? []), path]);
  }
  return [...groups.values()];
}

function xs(path: PathItem): number[] {
  return path.d.flatMap(([, ...values]) => values.filter((_, index) => index % 2 === 0));
}

function ys(path: PathItem): number[] {
  return path.d.flatMap(([, ...values]) => values.filter((_, index) => index % 2 === 1));
}

describe('stroke order frames (SPEC-07, M6)', () => {
  it('draws one frame per stroke: 你好 on pinyin-tian-16 gives 7 + 6 frames', () => {
    const scene = layout(strokeSheet('你好'), sources('你好'));
    const paths = overlayPaths(scene.pages[0]?.overlay);
    expect(frames(paths).map((frame) => frame.length)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 1, 2, 3, 4, 5, 6,
    ]);
    expect(scene.warnings).toEqual([]);
  });

  it('paints the previous strokes in the copy gray and the new one in the outline colour', () => {
    const paths = overlayPaths(layout(strokeSheet('你'), sources('你')).pages[0]?.overlay);
    for (const frame of frames(paths)) {
      expect(frame.slice(0, -1).every((path) => path.fill === GRAY)).toBe(true);
      expect(frame.at(-1)?.fill).toBe(OUTLINE);
    }
  });

  it('follows the outline colour of the sheet style', () => {
    const config = strokeSheet('一', lineStyleColors('green'));
    const paths = overlayPaths(layout(config, sources('一')).pages[0]?.overlay);
    expect(paths.map((path) => path.fill)).toEqual([config.style.outline.color]);
  });

  it('places square frames in the pinyin band, from cell 1, side = band height', () => {
    const config = strokeSheet('你');
    const grid = computeGrid(config);
    const side = config.pinyin.height;
    const top = grid.rowTops[0] ?? 0;
    const paths = overlayPaths(layout(config, sources('你')).pages[0]?.overlay);
    const all = frames(paths).flat();
    expect(Math.min(...all.flatMap(xs))).toBeGreaterThanOrEqual(grid.colLefts[1] ?? 0);
    expect(Math.min(...all.flatMap(ys))).toBeGreaterThanOrEqual(top);
    expect(Math.max(...all.flatMap(ys))).toBeLessThanOrEqual(top + side);
    const lastFrame = frames(paths).at(-1) ?? [];
    const pitch = side * (1 + STROKE_FRAME_GAP_RATIO);
    expect(Math.max(...lastFrame.flatMap(xs))).toBeLessThanOrEqual(
      (grid.colLefts[1] ?? 0) + 6 * pitch + side,
    );
  });

  it('leaves copies and empty cells as they were', () => {
    const plain = layout({
      ...strokeSheet('你好'),
      trace: { ...strokeSheet('你好').trace, strokeOrder: false },
    });
    const withStrokes = layout(strokeSheet('你好'), sources('你好'));
    expect(modelGlyphs(withStrokes.pages[0]?.overlay)).toEqual(
      modelGlyphs(plain.pages[0]?.overlay),
    );
    expect(withStrokes.pages[0]?.items).toEqual(plain.pages[0]?.items);
  });

  it('draws nothing and warns without the pinyin band', () => {
    const scene = layout(strokeSheet('你', { pinyin: { enabled: false } }), sources('你'));
    expect(overlayPaths(scene.pages[0]?.overlay)).toEqual([]);
    expect(codes(scene.warnings)).toContain('trace-stroke-order-needs-band');
  });

  it('draws nothing and warns in a one-column grid', () => {
    const config = strokeSheet('你', { grid: { cols: 1 } });
    const scene = layout(config, sources('你'));
    expect(overlayPaths(scene.pages[0]?.overlay)).toEqual([]);
    expect(codes(scene.warnings)).toContain('trace-stroke-order-no-room');
  });

  it('keeps the model of a character without stroke data and lists it', () => {
    const scene = layout(strokeSheet('你好'), {
      trace: { strokes: strokeData('你'), strokeIndex: [[0x4f60, 0x4f60]] },
    });
    expect(modelGlyphs(scene.pages[0]?.overlay).map((glyph) => glyph.text)).toContain('好');
    expect(frames(overlayPaths(scene.pages[0]?.overlay))).toHaveLength(7);
    expect(scene.warnings).toContainEqual({
      code: 'trace-missing-strokes',
      path: 'trace.text',
      params: { chars: '好', count: 1 },
    });
  });

  it('warns about characters whose data failed to load', () => {
    const scene = layout(strokeSheet('你好'), {
      trace: { strokes: strokeData('你'), strokeIndex: strokeIndex(), unavailableStrokes: ['好'] },
    });
    expect(scene.warnings).toContainEqual({
      code: 'trace-strokes-unavailable',
      path: 'trace.text',
      params: { chars: '好', count: 1 },
    });
  });

  it('draws nothing while the data is loading, without warnings', () => {
    const scene = layout(strokeSheet('你'), { trace: { strokeIndex: strokeIndex() } });
    expect(overlayPaths(scene.pages[0]?.overlay)).toEqual([]);
    expect(scene.warnings).toEqual([]);
  });

  it('continues the sequence in the band of the next rows of the same character', () => {
    // 鹰 tem 18 traços; com 5 colunas de 16 mm cabem 8 quadros de 8 mm por linha.
    const config = strokeSheet('鹰', { grid: { cols: 5 } });
    const configRows = { ...config, trace: { ...config.trace, rowsPerChar: 3 } };
    const scene = layout(configRows, sources('鹰'));
    expect(frames(overlayPaths(scene.pages[0]?.overlay), configRows)).toHaveLength(18);
    expect(scene.warnings).toEqual([]);
  });

  it('samples in equal steps, ending on the whole character, when even the rows are short', () => {
    const config = strokeSheet('鹰', { grid: { cols: 5 } });
    const scene = layout(config, sources('鹰'));
    const drawn = frames(overlayPaths(scene.pages[0]?.overlay), config);
    expect(drawn.map((frame) => frame.length)).toEqual([3, 6, 9, 12, 15, 18]);
    expect(codes(scene.warnings)).toEqual(['trace-stroke-order-sampled']);
  });
});

describe('strokeSteps', () => {
  it('gives one stroke per frame when they fit', () => {
    expect(strokeSteps(3, 5)).toEqual([
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
    ]);
  });

  it('never exceeds the capacity and always ends on the last stroke', () => {
    for (let strokes = 1; strokes <= 33; strokes++) {
      for (let capacity = 1; capacity <= 20; capacity++) {
        const steps = strokeSteps(strokes, capacity);
        expect(steps.length).toBeLessThanOrEqual(capacity);
        expect(steps.at(-1)?.to).toBe(strokes);
      }
    }
  });
});
