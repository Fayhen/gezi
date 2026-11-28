import type { SheetConfig } from '../../src/core/config/schema';
import { generatePdf } from '../../src/render/generate';
import { fontSource } from './fonts';

export function renderConfig(config: SheetConfig) {
  return generatePdf(config, fontSource);
}
