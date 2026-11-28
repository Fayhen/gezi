import type { SheetConfig } from '../core/config/schema';
import { type LayoutOptions, layout } from '../core/layout';
import type { Scene } from '../core/scene/types';
import { type FontSource, fontsFor } from './fonts';
import { type PdfWarning, renderPdf } from './pdf';
import { pdfFileName, pdfTitle } from './pdf-meta';

export type GeneratedPdf = {
  scene: Scene;
  bytes: Uint8Array;
  fileName: string;
  warnings: PdfWarning[];
};

export async function generatePdf(
  config: SheetConfig,
  fonts: FontSource,
  options: LayoutOptions = {},
): Promise<GeneratedPdf> {
  const scene = layout(config, options);
  const title = pdfTitle(config, scene.summary);
  const pdf = await renderPdf(scene, config.style, await fontsFor(scene, fonts), { title });
  return { scene, ...pdf, fileName: pdfFileName(config, scene.summary) };
}
