import type { Mm } from '@/core/scene/types';

export type HexColor = `#${string}`;

export type Stroke = { color: HexColor; width: Mm };

export type { GridKind, HeaderField, PageSize, SheetConfig, TraceConfig } from './schema';
