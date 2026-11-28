import type { SheetConfig } from '../../src/core/config/schema';
import { layout } from '../../src/core/layout';
import { fontsFor } from '../../src/render/fonts';
import { renderPdf } from '../../src/render/pdf';
import { fontSource } from './fonts';

export async function renderConfig(config: SheetConfig) {
  const scene = layout(config);
  const fonts = await fontsFor(scene, fontSource);
  const pdf = await renderPdf(scene, config.style, fonts, { title: 'test' });
  return { scene, ...pdf };
}
