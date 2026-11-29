import type { SheetConfig } from '../core/config/schema';
import { type LayoutOptions, layout } from '../core/layout';
import type { Scene } from '../core/scene/types';
import { embeddable, type FontSource, fontFilesFor } from './fonts';
import { type PdfWarning, renderPdf } from './pdf';
import { pdfFileName, pdfTitle } from './pdf-meta';

export type GeneratedPdf = {
  scene: Scene;
  bytes: Uint8Array;
  fileName: string;
  warnings: PdfWarning[];
};

export type ProgressListener = (fraction: number) => void;

const LAID_OUT = 0.1;
const FONTS_LOADED = 0.7;
const RENDERED = 0.95;

export async function generatePdf(
  config: SheetConfig,
  fonts: FontSource,
  options: LayoutOptions = {},
  onProgress: ProgressListener = () => {},
): Promise<GeneratedPdf> {
  const scene = layout(config, options);
  const title = pdfTitle(config, scene.summary);
  onProgress(LAID_OUT);
  const files = await fontFilesFor(scene, fonts);
  let loaded = 0;
  const embeddableFonts = await Promise.all(
    files.map(async (file) => {
      const font = await embeddable(file, fonts);
      loaded++;
      onProgress(LAID_OUT + ((FONTS_LOADED - LAID_OUT) * loaded) / files.length);
      return font;
    }),
  );
  const pdf = await renderPdf(scene, config.style, embeddableFonts, { title });
  onProgress(RENDERED);
  return { scene, ...pdf, fileName: pdfFileName(config, scene.summary) };
}
