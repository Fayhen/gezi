import { z } from 'zod/mini';

import { hanCharacters, MAX_TRACE_CHARACTERS } from '@/core/trace/han';

import type { HexColor } from './types';

export const MAX_PAGES = 50;

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

const hexColor = z.pipe(
  z.string().check(z.regex(HEX_COLOR)),
  z.transform((value) => value as HexColor),
);

const between = (min: number, max: number) => z.number().check(z.gte(min), z.lte(max));
const mm = z.number();
const nonNegativeMm = mm.check(z.gte(0));
const margin = between(0, 50);
const strokeWidth = between(0.05, 1);
const count = z.int().check(z.gte(1));
const pinyinHeight = between(3, 15);
const dashTarget = between(0.3, 5);

const stroke = z.object({ color: hexColor, width: strokeWidth });

export const MAX_TRACE_TEXT_LENGTH = 400;
export const TRACE_PINYIN_MODES = ['auto', 'off'] as const;

const traceText = z.string().check(
  z.maxLength(MAX_TRACE_TEXT_LENGTH),
  z.superRefine((text, context) => {
    if (hanCharacters(text).length <= MAX_TRACE_CHARACTERS) return;
    context.addIssue({
      code: 'too_big',
      maximum: MAX_TRACE_CHARACTERS,
      origin: 'string',
      input: text,
      inclusive: true,
    });
  }),
);

const READING = /^[^\s,:]{1,12}$/u;
const CHARACTER_INDEX = /^\d+$/;

export const traceSchema = z.object({
  text: traceText,
  rowsPerChar: z.int().check(z.gte(1), z.lte(5)),
  traceCopies: z.int().check(z.gte(0), z.lte(10)),
  traceOpacity: between(0.15, 0.4),
  pinyin: z.enum(TRACE_PINYIN_MODES),
  pinyinOverrides: z.record(
    z.string().check(z.regex(CHARACTER_INDEX)),
    z.string().check(z.regex(READING)),
  ),
  dedupe: z.boolean(),
});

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
    cell: between(6, 30),
    cols: z.union([count, z.literal('auto')]),
    rows: z.union([count, z.literal('auto')]),
    colGap: nonNegativeMm,
    rowGap: nonNegativeMm,
    fit: z.enum(['exact', 'fill-width']),
    vAlign: z.enum(['top', 'center']),
    innerRatio: between(0.3, 0.8),
  }),
  pinyin: z.object({ enabled: z.boolean(), height: pinyinHeight, gapToGrid: nonNegativeMm }),
  style: z.object({
    outline: stroke,
    divider: stroke,
    guide: z.extend(stroke, {
      pattern: z.enum(['dashed', 'dotted', 'solid']),
      dashTarget,
    }),
    pinyinLine: stroke,
  }),
  header: z.object({
    enabled: z.boolean(),
    fields: z.array(z.enum(HEADER_FIELDS)).check(
      z.refine((fields) => new Set(fields).size === fields.length, {
        message: 'duplicate field',
      }),
    ),
    title: z.string(),
    labels: z.enum(['zh', 'ui', 'both']),
  }),
  counter: z.object({ enabled: z.boolean(), every: count }),
  ruler: z.boolean(),
  pages: z.int().check(z.gte(1), z.lte(MAX_PAGES)),
  trace: z.optional(traceSchema),
});

export type SheetConfig = z.output<typeof sheetConfigSchema>;
export type GridKind = SheetConfig['grid']['kind'];
export type PageSize = SheetConfig['page']['size'];
export type HeaderField = SheetConfig['header']['fields'][number];
export type TraceConfig = z.output<typeof traceSchema>;
