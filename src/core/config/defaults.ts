import { DEFAULT_DASH_TARGET } from '../layout/dash';
import type { SheetConfig } from './schema';

const RED_LINE = '#D23F31';
const RED_GUIDE = '#E89A92';

export const DEFAULT_CONFIG: SheetConfig = {
  v: 1,
  page: {
    size: 'A4',
    orientation: 'portrait',
    margins: { top: 15, right: 15, bottom: 15, left: 15 },
  },
  grid: {
    kind: 'tian',
    cell: 16,
    cols: 'auto',
    rows: 'auto',
    colGap: 0,
    rowGap: 0,
    fit: 'exact',
    vAlign: 'top',
    innerRatio: 0.5,
  },
  pinyin: { enabled: false, height: 8, gapToGrid: 1 },
  style: {
    outline: { color: RED_LINE, width: 0.45 },
    divider: { color: RED_LINE, width: 0.25 },
    guide: { color: RED_GUIDE, width: 0.2, pattern: 'dashed', dashTarget: DEFAULT_DASH_TARGET },
    pinyinLine: { color: RED_LINE, width: 0.25 },
  },
  header: { enabled: false, fields: ['name', 'date', 'class'], title: '', labels: 'both' },
  counter: { enabled: false, every: 100 },
  ruler: false,
  pages: 1,
};
