import type { SheetConfig } from '../core/config/schema';
import { LINE_STYLE_IDS, type LineStyleId, lineStyleColors } from '../core/config/styles';
import { layout } from '../core/layout';
import { applyOverrides, PRESETS, type Preset, resolvePreset } from '../core/presets';
import { pdfFileName } from './pdf-meta';

// PDFs prontos das páginas de modelo (SPEC-09), gerados por scripts/build-pdfs.ts.
export const READY_PAPERS = ['A4', 'Letter'] as const;

export type ReadyPaper = (typeof READY_PAPERS)[number];

export type ReadyPdf = {
  presetId: string;
  paper: ReadyPaper;
  style: LineStyleId;
  config: SheetConfig;
  path: string;
};

export function readyConfig(presetId: string, paper: ReadyPaper, style: LineStyleId): SheetConfig {
  return applyOverrides(resolvePreset(presetId), {
    page: { size: paper },
    ...lineStyleColors(style),
  });
}

export function readyPdf(presetId: string, paper: ReadyPaper, style: LineStyleId): ReadyPdf {
  const config = readyConfig(presetId, paper, style);
  const fileName = pdfFileName(config, layout(config).summary);
  return { presetId, paper, style, config, path: `pdf/${presetId}/${style}/${fileName}` };
}

export function allReadyPdfs(): ReadyPdf[] {
  return PRESETS.flatMap((preset) =>
    READY_PAPERS.flatMap((paper) =>
      LINE_STYLE_IDS.map((style) => readyPdf(preset.id, paper, style)),
    ),
  );
}

export function ogImagePath(preset: Preset): string {
  return `og/${preset.slug}.png`;
}
