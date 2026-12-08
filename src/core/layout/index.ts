import type { SheetConfig } from '@/core/config/schema';
import type { Scene } from '@/core/scene/types';

import { computeGrid } from './grid';
import { type LayoutOptions, layoutPaper } from './paper';
import { type TracedPages, traceOverlays } from './trace';

export type { LayoutOptions };

function withOverlays(paper: Scene, traced: TracedPages): Scene {
  const warnings = [...paper.warnings, ...traced.warnings];
  const [first] = paper.pages;
  if (traced.overlays.length === 0 || !first) return { ...paper, warnings };
  const pages = traced.overlays.map((overlay) => ({ ...first, items: [...first.items], overlay }));
  return {
    pages,
    summary: { ...paper.summary, pages: pages.length, characters: traced.characters },
    warnings,
  };
}

// A folha inteira: o papel e, com trace, os caracteres em sequência pelas páginas.
export function layout(config: SheetConfig, options: LayoutOptions = {}): Scene {
  const paper = layoutPaper(config, options);
  const traced = traceOverlays(config, computeGrid(config), options.trace);
  return traced ? withOverlays(paper, traced) : paper;
}
