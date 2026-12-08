import type { SheetConfig } from '@/core/config/schema';
import type { LayoutOptions } from '@/core/layout';
import { generatePdf } from '@/render/generate';

import { fontSource } from './fonts';

export function renderConfig(config: SheetConfig, options: LayoutOptions = {}) {
  return generatePdf(config, fontSource, options);
}
