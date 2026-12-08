import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import type { SheetConfig } from '@/core/config/schema';
import { type LayoutOptions, layout } from '@/core/layout';
import { resolvePreset } from '@/core/presets';
import type { Page } from '@/core/scene/types';
import { renderSvg } from '@/render/svg';

import { sheetConfigArbitrary, traceConfigArbitrary } from '../support/arbitraries';
import { readPdf } from '../support/pdf-reader';
import { renderConfig } from '../support/render';
import { contextReadings, NIHAO, nihaoSheet } from '../support/trace';

const RANDOM_RUNS = 20;
const PARITY_TIMEOUT_MS = 60_000;

type Counts = { lines: number; rects: number; texts: number };

function sceneCounts(page: Page): Counts {
  return {
    lines: page.items.filter((item) => item.t === 'line').length,
    rects: page.items.filter((item) => item.t === 'rect').length,
    texts: page.items.filter((item) => item.t === 'text').length + (page.overlay?.length ?? 0),
  };
}

function svgCounts(svg: string): Counts {
  const paths = [...svg.matchAll(/<path d="([^"]*)"/g)].map(([, d]) => d ?? '');
  const commands = (pattern: RegExp) =>
    paths.reduce((sum, d) => sum + (d.match(pattern)?.length ?? 0), 0);
  const rects = commands(/Z/g);
  return {
    lines: commands(/M/g) - rects,
    rects,
    texts: svg.match(/<tspan /g)?.length ?? 0,
  };
}

async function pdfCounts(bytes: Uint8Array): Promise<Counts> {
  const [page] = await readPdf(bytes);
  const shapes = page?.paths.flatMap((path) => path.shapes) ?? [];
  return {
    lines: shapes.filter((shape) => shape.t === 'line').length,
    rects: shapes.filter((shape) => shape.t === 'rect').length,
    texts: page?.texts.length ?? 0,
  };
}

async function expectSameCounts(config: SheetConfig, options: LayoutOptions = {}) {
  const { scene, bytes, warnings } = await renderConfig({ ...config, pages: 1 }, options);
  const [page] = scene.pages;
  if (!page) throw new Error('no page');
  const expected = sceneCounts(page);
  const svg = svgCounts(renderSvg(page, config.style, { label: 'sheet' }));
  const pdf = await pdfCounts(bytes);
  expect(svg).toEqual(expected);
  const textsAllDrawn = warnings.length === 0;
  expect(textsAllDrawn ? pdf : { ...pdf, texts: expected.texts }).toEqual(expected);
}

describe('preview and PDF parity', { timeout: PARITY_TIMEOUT_MS }, () => {
  it.each(['composition-420-tian', 'tian-16'])('match line and cell counts for %s', async (id) => {
    await expectSameCounts(resolvePreset(id));
  });

  it('match for calligraphy with pinyin', async () => {
    await expectSameCounts(nihaoSheet(), { trace: { readings: contextReadings(NIHAO) } });
  });

  it('match for random calligraphy sheets', async () => {
    const traced = fc
      .tuple(sheetConfigArbitrary, traceConfigArbitrary)
      .filter(([config]) => config.grid.kind !== 'none')
      .map(([config, trace]) => ({ ...config, trace }));
    await fc.assert(
      fc.asyncProperty(traced, (config) => expectSameCounts(config)),
      {
        numRuns: RANDOM_RUNS,
      },
    );
  });

  it('keeps the 420-cell preview under ten elements', () => {
    const config = resolvePreset('composition-420-tian');
    const [page] = layout(config).pages;
    if (!page) throw new Error('no page');
    const svg = renderSvg(page, config.style, { label: 'sheet' });
    expect(svg.match(/<[a-z]+[ >]/g)?.length).toBeLessThan(10);
  });

  it('match for random valid configs', async () => {
    await fc.assert(
      fc.asyncProperty(sheetConfigArbitrary, (config) => expectSameCounts(config)),
      {
        numRuns: RANDOM_RUNS,
      },
    );
  });
});
