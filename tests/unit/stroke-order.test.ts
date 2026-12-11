import { describe, expect, it } from 'vitest';

import { lineStyleColors } from '@/core/config/styles';
import { layout } from '@/core/layout';
import { computeGrid } from '@/core/layout/grid';
import {
  STROKE_FRAME_GAP_RATIO,
  STROKE_GLYPH_RATIO,
  STROKE_NUMBER_GAP,
  stepLabel,
  strokeSteps,
} from '@/core/layout/stroke-order';
import { traceGray } from '@/core/layout/trace';
import { applyOverrides, type PresetOverrides, resolvePreset } from '@/core/presets';
import type { PathItem, Warning } from '@/core/scene/types';

import { pathPoints, strokeData, strokeIndex } from '../support/strokes';
import {
  bandMasks,
  frameOutlines,
  modelGlyphs,
  overlayTexts,
  strokeNumbers,
  strokePaths,
  withTrace,
} from '../support/trace';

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

function xs(path: PathItem): number[] {
  return pathPoints(path.d).map(([x]) => x);
}

function ys(path: PathItem): number[] {
  return pathPoints(path.d).map(([, y]) => y);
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

function overlayOf(config: ReturnType<typeof strokeSheet>, text: string) {
  return layout(config, sources(text)).pages[0]?.overlay;
}

describe('stroke order frames (SPEC-07, M6)', () => {
  it('draws one frame per stroke: 你好 on pinyin-tian-16 gives 7 + 6 frames', () => {
    const scene = layout(strokeSheet('你好'), sources('你好'));
    const overlay = scene.pages[0]?.overlay;
    expect(frames(strokePaths(overlay)).map((frame) => frame.length)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 1, 2, 3, 4, 5, 6,
    ]);
    expect(frameOutlines(overlay)).toHaveLength(13);
    expect(scene.warnings).toEqual([]);
  });

  it('paints the previous strokes in the copy gray and the new one in the outline colour', () => {
    for (const frame of frames(strokePaths(overlayOf(strokeSheet('你'), '你')))) {
      expect(frame.slice(0, -1).every((path) => path.fill === GRAY)).toBe(true);
      expect(frame.at(-1)?.fill).toBe(OUTLINE);
    }
  });

  it('follows the colours of the sheet style', () => {
    const config = strokeSheet('一', lineStyleColors('green'));
    const overlay = overlayOf(config, '一');
    expect(strokePaths(overlay).map((path) => path.fill)).toEqual([config.style.outline.color]);
    expect(frameOutlines(overlay).map((path) => path.fill)).toEqual([config.style.divider.color]);
  });

  it('places square frames in the pinyin band, from cell 1, side = band height', () => {
    const config = strokeSheet('你');
    const grid = computeGrid(config);
    const side = config.pinyin.height;
    const top = grid.rowTops[0] ?? 0;
    const left = grid.colLefts[1] ?? 0;
    const pitch = side * (1 + STROKE_FRAME_GAP_RATIO);
    const outlines = frameOutlines(overlayOf(config, '你'));
    outlines.forEach((outline, index) => {
      expect(Math.min(...xs(outline))).toBeCloseTo(left + index * pitch, 3);
      expect(Math.max(...xs(outline))).toBeCloseTo(left + index * pitch + side, 3);
      expect(Math.min(...ys(outline))).toBeCloseTo(top, 3);
      expect(Math.max(...ys(outline))).toBeCloseTo(top + side, 3);
    });
  });

  it('draws the frame outline as a ring as wide as the divider', () => {
    const config = strokeSheet('一');
    const [ring] = frameOutlines(overlayOf(config, '一'));
    const points = pathPoints(ring?.d ?? '');
    const outer = points.slice(0, 4).map(([x]) => x);
    const inner = points.slice(4).map(([x]) => x);
    expect(Math.min(...inner) - Math.min(...outer)).toBeCloseTo(config.style.divider.width, 3);
  });

  it('draws the character in 90% of the frame', () => {
    const config = strokeSheet('一');
    const all = strokePaths(overlayOf(config, '一')).flatMap(xs);
    expect(Math.max(...all) - Math.min(...all)).toBeLessThanOrEqual(
      config.pinyin.height * STROKE_GLYPH_RATIO,
    );
  });

  it('covers the band lines with paper white from cell 1 to the end of the row', () => {
    const config = strokeSheet('你');
    const grid = computeGrid(config);
    const [mask] = bandMasks(overlayOf(config, '你'));
    const top = grid.rowTops[0] ?? 0;
    expect(Math.min(...xs(mask as PathItem))).toBeCloseTo(grid.colLefts[1] ?? 0, 3);
    expect(Math.max(...xs(mask as PathItem))).toBeCloseTo(
      (grid.colLefts.at(-1) ?? 0) + grid.cell,
      3,
    );
    expect(Math.min(...ys(mask as PathItem))).toBeLessThan(top);
    expect(Math.max(...ys(mask as PathItem))).toBeGreaterThan(top + config.pinyin.height);
    expect(Math.max(...ys(mask as PathItem))).toBeLessThan(grid.cellTop(0));
  });

  it('numbers each frame above the band when the row gap leaves room', () => {
    const config = strokeSheet('你');
    const overlay = overlayOf(config, '你');
    expect(strokeNumbers(overlay)).toEqual(['1', '2', '3', '4', '5', '6', '7']);
    const top = computeGrid(config).rowTops[0] ?? 0;
    const number = overlayTexts(overlay).find((item) => item.text === '1');
    expect(number?.y).toBeCloseTo(top - STROKE_NUMBER_GAP, 3);
    expect(number?.color).toBe(OUTLINE);
  });

  it('leaves the numbers out without room between the rows', () => {
    const config = strokeSheet('你', { grid: { rowGap: 0 } });
    expect(strokeNumbers(overlayOf(config, '你'))).toEqual([]);
    expect(frameOutlines(overlayOf(config, '你'))).toHaveLength(7);
  });

  it('leaves copies, empty cells and the paper as they were', () => {
    const on = strokeSheet('你好');
    const off = { ...on, trace: { ...on.trace, strokeOrder: false } };
    const withStrokes = layout(on, sources('你好'));
    const plain = layout(off);
    expect(modelGlyphs(withStrokes.pages[0]?.overlay)).toEqual(
      modelGlyphs(plain.pages[0]?.overlay),
    );
    expect(withStrokes.pages[0]?.items).toEqual(plain.pages[0]?.items);
  });

  it('draws nothing and warns without the pinyin band', () => {
    const scene = layout(strokeSheet('你', { pinyin: { enabled: false } }), sources('你'));
    expect(strokePaths(scene.pages[0]?.overlay)).toEqual([]);
    expect(codes(scene.warnings)).toContain('trace-stroke-order-needs-band');
  });

  it('draws nothing and warns in a one-column grid', () => {
    const scene = layout(strokeSheet('你', { grid: { cols: 1 } }), sources('你'));
    expect(strokePaths(scene.pages[0]?.overlay)).toEqual([]);
    expect(scene.warnings).toContainEqual({
      code: 'trace-stroke-order-no-room',
      path: 'trace.strokeOrder',
      params: { cols: 1 },
    });
  });

  it('keeps the model of a character without stroke data, leaves its band free and lists it', () => {
    const scene = layout(strokeSheet('你好'), {
      trace: { strokes: strokeData('你'), strokeIndex: [[0x4f60, 0x4f60]] },
    });
    const overlay = scene.pages[0]?.overlay;
    expect(modelGlyphs(overlay).map((glyph) => glyph.text)).toContain('好');
    expect(frameOutlines(overlay)).toHaveLength(7);
    expect(bandMasks(overlay)).toHaveLength(1);
    expect(scene.warnings).toContainEqual({
      code: 'trace-missing-strokes',
      path: 'trace.strokeOrder',
      params: { chars: '好', count: 1 },
    });
  });

  it('warns about characters whose data failed to load', () => {
    const scene = layout(strokeSheet('你好'), {
      trace: { strokes: strokeData('你'), strokeIndex: strokeIndex(), unavailableStrokes: ['好'] },
    });
    expect(scene.warnings).toContainEqual({
      code: 'trace-strokes-unavailable',
      path: 'trace.strokeOrder',
      params: { chars: '好', count: 1 },
    });
  });

  it('draws nothing while the data is loading, without warnings', () => {
    const scene = layout(strokeSheet('你'), { trace: { strokeIndex: strokeIndex() } });
    expect(scene.pages[0]?.overlay?.filter((item) => item.t === 'path')).toEqual([]);
    expect(scene.warnings).toEqual([]);
  });

  it('continues the sequence and the numbering in the band of the next rows', () => {
    // 鹰 tem 18 traços; com 5 colunas de 16 mm cabem 8 quadros de 8 mm por linha.
    const config = strokeSheet('鹰', { grid: { cols: 5 } });
    const configRows = { ...config, trace: { ...config.trace, rowsPerChar: 3 } };
    const scene = layout(configRows, sources('鹰'));
    const overlay = scene.pages[0]?.overlay;
    expect(frames(strokePaths(overlay), configRows)).toHaveLength(18);
    expect(strokeNumbers(overlay)).toEqual(Array.from({ length: 18 }, (_, i) => String(i + 1)));
    expect(bandMasks(overlay)).toHaveLength(3);
    expect(scene.warnings).toEqual([]);
  });

  it('keeps one stroke per frame first and doubles the last frames when the rows are short', () => {
    // Com 2 linhas de 7 quadros, 鹰 (18 traços) mostra 10 quadros simples e 4 duplos.
    const config = strokeSheet('鹰', { grid: { cols: 5 } });
    const twoRows = { ...config, trace: { ...config.trace, rowsPerChar: 2 } };
    const scene = layout(twoRows, sources('鹰'));
    expect(strokeNumbers(scene.pages[0]?.overlay)).toEqual([
      ...Array.from({ length: 10 }, (_, i) => String(i + 1)),
      '11–12',
      '13–14',
      '15–16',
      '17–18',
    ]);
    expect(scene.warnings).toEqual([
      {
        code: 'trace-stroke-order-sampled',
        path: 'trace.strokeOrder',
        params: { char: '鹰', strokes: 18, frames: 14, count: 4, per: 2, rowsNeeded: 3 },
      },
    ]);
  });

  it('reports a range when every frame shows more than one new stroke', () => {
    const scene = layout(strokeSheet('鹰', { grid: { cols: 5 } }), sources('鹰'));
    expect(strokeNumbers(scene.pages[0]?.overlay)).toEqual([
      '1–2',
      '3–4',
      '5–6',
      '7–9',
      '10–12',
      '13–15',
      '16–18',
    ]);
    expect(scene.warnings[0]?.params).toMatchObject({ frames: 7, count: 7, per: '2–3' });
  });
});

describe('strokeSteps', () => {
  it('gives one stroke per frame when they fit', () => {
    expect(strokeSteps(3, 5).map(stepLabel)).toEqual(['1', '2', '3']);
  });

  it('doubles only the last frames, as in the design (22 strokes, 18 frames)', () => {
    const labels = strokeSteps(22, 18).map(stepLabel);
    expect(labels.slice(0, 14)).toEqual(Array.from({ length: 14 }, (_, i) => String(i + 1)));
    expect(labels.slice(14)).toEqual(['15–16', '17–18', '19–20', '21–22']);
  });

  it('never exceeds the capacity and covers every stroke in order', () => {
    for (let strokes = 1; strokes <= 33; strokes++) {
      for (let capacity = 1; capacity <= 20; capacity++) {
        const steps = strokeSteps(strokes, capacity);
        expect(steps.length).toBeLessThanOrEqual(capacity);
        expect(steps[0]?.from).toBe(0);
        expect(steps.at(-1)?.to).toBe(strokes);
        expect(steps.every((step, i) => i === 0 || step.from === steps[i - 1]?.to)).toBe(true);
      }
    }
  });
});

describe('small frames', () => {
  it('warns below a 6 mm band, because the frames follow the band, not the cell', () => {
    const scene = layout(strokeSheet('你', { pinyin: { height: 5 } }), sources('你'));
    expect(scene.warnings).toContainEqual({
      code: 'trace-stroke-order-small-frame',
      path: 'trace.strokeOrder',
      params: { band: 5, glyph: 4.5, min: 6 },
    });
  });

  it('does not warn at 6 mm, nor for a small cell with the default band', () => {
    const atLimit = layout(strokeSheet('你', { pinyin: { height: 6 } }), sources('你'));
    const smallCell = layout(strokeSheet('你', { grid: { cell: 8 } }), sources('你'));
    expect(codes(atLimit.warnings)).not.toContain('trace-stroke-order-small-frame');
    expect(codes(smallCell.warnings)).not.toContain('trace-stroke-order-small-frame');
  });
});

describe('band mask', () => {
  it.each([0, 0.2, 0.3, 1])(
    'leaves the neighbouring borders whole with rowGap and gapToGrid at %s mm',
    (gap) => {
      const config = strokeSheet('你好', { grid: { rowGap: gap }, pinyin: { gapToGrid: gap } });
      const grid = computeGrid(config);
      const halfBorder = config.style.outline.width / 2;
      const masks = bandMasks(overlayOf(config, '你好'));
      expect(masks).toHaveLength(2);
      masks.forEach((mask, row) => {
        const top = Math.min(...ys(mask));
        const bottom = Math.max(...ys(mask));
        expect(bottom).toBeLessThanOrEqual(grid.cellTop(row) - halfBorder + 1e-6);
        if (row > 0) {
          const rowAboveBorder = grid.cellTop(row - 1) + grid.cell + halfBorder;
          expect(top).toBeGreaterThanOrEqual(rowAboveBorder - 1e-6);
        }
      });
    },
  );

  it('covers half the band line above the first row when the grid touches the header', () => {
    const config = strokeSheet('你', { header: { enabled: true }, grid: { vAlign: 'top' } });
    const grid = computeGrid(config);
    const headerBottom = (grid.header?.y ?? 0) + (grid.header?.h ?? 0);
    expect(grid.rowTops[0]).toBeCloseTo(headerBottom, 6);
    const [mask] = bandMasks(overlayOf(config, '你'));
    const halfLine = Math.max(config.style.guide.width, config.style.pinyinLine.width) / 2;
    expect(Math.min(...ys(mask as PathItem))).toBeCloseTo(headerBottom - halfLine, 3);
  });

  it('still covers half the band line where there is room', () => {
    const config = strokeSheet('你');
    const top = computeGrid(config).rowTops[0] ?? 0;
    const [mask] = bandMasks(overlayOf(config, '你'));
    expect(Math.min(...ys(mask as PathItem))).toBeCloseTo(
      top - Math.max(config.style.guide.width, config.style.pinyinLine.width) / 2,
      3,
    );
  });
});

describe('more rows per character', () => {
  // Com 3 colunas cabem 3 quadros por linha: 鹰 (18 traços) pediria 6 linhas por caractere.
  it('is offered when the whole text still fits the page limit', () => {
    const scene = layout(strokeSheet('鹰', { grid: { cols: 3 } }), sources('鹰'));
    expect(scene.warnings[0]?.params?.rowsNeeded).toBe(6);
  });

  it('is not offered when it would push the text past the page limit', () => {
    const text = '鹰'.repeat(60);
    const scene = layout(strokeSheet(text, { grid: { cols: 3 } }), sources('鹰'));
    const sampled = scene.warnings.find(({ code }) => code === 'trace-stroke-order-sampled');
    expect(sampled?.params).toBeDefined();
    expect(sampled?.params?.rowsNeeded).toBeUndefined();
  });
});
