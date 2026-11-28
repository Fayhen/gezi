import { z } from 'zod';
import type { HexColor } from './types';

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

const hexColor = z
  .string()
  .regex(HEX_COLOR)
  .transform((value) => value as HexColor);

const mm = z.number();
const nonNegativeMm = mm.min(0);
const margin = mm.min(0).max(50);
const strokeWidth = mm.min(0.05).max(1);
const count = z.number().int().min(1);
const pinyinHeight = mm.min(3).max(15);
const dashTarget = mm.min(0.3).max(5);

const stroke = z.object({ color: hexColor, width: strokeWidth });

export const PAGE_SIZES = ['A4', 'Letter', 'A5', 'B5'] as const;
export const GRID_KINDS = ['fang', 'tian', 'mi', 'jing', 'huigong', 'mihuigong', 'none'] as const;
export const HEADER_FIELDS = ['name', 'date', 'class'] as const;

export const sheetConfigSchema = z.object({
  v: z.literal(1),
  page: z.object({
    size: z.enum(PAGE_SIZES),
    orientation: z.enum(['portrait', 'landscape']),
    margins: z.object({ top: margin, right: margin, bottom: margin, left: margin }),
  }),
  grid: z.object({
    kind: z.enum(GRID_KINDS),
    cell: mm.min(6).max(30),
    cols: z.union([count, z.literal('auto')]),
    rows: z.union([count, z.literal('auto')]),
    colGap: nonNegativeMm,
    rowGap: nonNegativeMm,
    fit: z.enum(['exact', 'fill-width']),
    vAlign: z.enum(['top', 'center']),
    innerRatio: z.number().min(0.3).max(0.8),
  }),
  pinyin: z.object({ enabled: z.boolean(), height: pinyinHeight, gapToGrid: nonNegativeMm }),
  style: z.object({
    outline: stroke,
    divider: stroke,
    guide: stroke.extend({
      pattern: z.enum(['dashed', 'dotted', 'solid']),
      dashTarget,
    }),
    pinyinLine: stroke,
  }),
  header: z.object({
    enabled: z.boolean(),
    fields: z
      .array(z.enum(HEADER_FIELDS))
      .refine((fields) => new Set(fields).size === fields.length, { message: 'duplicate field' }),
    title: z.string(),
    labels: z.enum(['zh', 'ui', 'both']),
  }),
  counter: z.object({ enabled: z.boolean(), every: count }),
  ruler: z.boolean(),
  pages: count.max(50),
});

export type SheetConfig = z.output<typeof sheetConfigSchema>;
export type GridKind = SheetConfig['grid']['kind'];
export type PageSize = SheetConfig['page']['size'];
export type HeaderField = SheetConfig['header']['fields'][number];
