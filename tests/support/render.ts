import type { SheetConfig } from '@/core/config/schema';
import { generatePdf } from '@/render/generate';

import { fontSource } from './fonts';

export function renderConfig(config: SheetConfig) {
  return generatePdf(config, fontSource);
}
