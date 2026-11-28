import fc from 'fast-check';
import {
  GRID_KINDS,
  HEADER_FIELDS,
  PAGE_SIZES,
  type SheetConfig,
} from '../../src/core/config/schema';
import type { HexColor } from '../../src/core/config/types';

const mm = (min: number, max: number) => fc.double({ min, max, noNaN: true });

const hexColor = fc.stringMatching(/^#[0-9A-Fa-f]{6}$/).map((value) => value as HexColor);

const stroke = fc.record({ color: hexColor, width: mm(0.05, 1) });

const count = (max: number) => fc.oneof(fc.constant('auto' as const), fc.integer({ min: 1, max }));

const title = fc.oneof(
  fc.string({ maxLength: 20 }),
  fc.constantFrom('', '作文 & 练习', 'a=b&c=d?#', '50% — ü ǖ'),
);

export const sheetConfigArbitrary: fc.Arbitrary<SheetConfig> = fc.record({
  v: fc.constant(1 as const),
  page: fc.record({
    size: fc.constantFrom(...PAGE_SIZES),
    orientation: fc.constantFrom('portrait' as const, 'landscape' as const),
    margins: fc.record({ top: mm(0, 50), right: mm(0, 50), bottom: mm(0, 50), left: mm(0, 50) }),
  }),
  grid: fc.record({
    kind: fc.constantFrom(...GRID_KINDS),
    cell: mm(6, 30),
    cols: count(40),
    rows: count(50),
    colGap: fc.oneof(fc.constant(0), mm(0, 10)),
    rowGap: fc.oneof(fc.constant(0), mm(0, 10)),
    fit: fc.constantFrom('exact' as const, 'fill-width' as const),
    vAlign: fc.constantFrom('top' as const, 'center' as const),
    innerRatio: mm(0.3, 0.8),
  }),
  pinyin: fc.record({ enabled: fc.boolean(), height: mm(3, 15), gapToGrid: mm(0, 5) }),
  style: fc.record({
    outline: stroke,
    divider: stroke,
    guide: fc.record({
      color: hexColor,
      width: mm(0.05, 1),
      pattern: fc.constantFrom('dashed' as const, 'dotted' as const, 'solid' as const),
      dashTarget: mm(0.3, 5),
    }),
    pinyinLine: stroke,
  }),
  header: fc.record({
    enabled: fc.boolean(),
    fields: fc.shuffledSubarray([...HEADER_FIELDS]),
    title,
    labels: fc.constantFrom('zh' as const, 'ui' as const, 'both' as const),
  }),
  counter: fc.record({ enabled: fc.boolean(), every: fc.integer({ min: 1, max: 200 }) }),
  ruler: fc.boolean(),
  pages: fc.integer({ min: 1, max: 3 }),
});
