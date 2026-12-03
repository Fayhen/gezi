import type { PageSize, SheetConfig } from '@/core/config/schema';
import type { Mm } from '@/core/scene/types';

type Size = { width: Mm; height: Mm };

const PORTRAIT_SIZES: Record<PageSize, Size> = {
  A4: { width: 210, height: 297 },
  Letter: { width: 215.9, height: 279.4 },
  A5: { width: 148, height: 210 },
  B5: { width: 176, height: 250 },
};

export function pageSize({ size, orientation }: SheetConfig['page']): Size {
  const portrait = PORTRAIT_SIZES[size];
  return orientation === 'portrait' ? portrait : { width: portrait.height, height: portrait.width };
}
