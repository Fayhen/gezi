export type Mm = number;

export type StyleKey = 'outline' | 'divider' | 'guide' | 'pinyinLine';

export type DashPattern = [on: Mm, off: Mm];

export type LineItem = {
  t: 'line';
  x1: Mm;
  y1: Mm;
  x2: Mm;
  y2: Mm;
  style: StyleKey;
  dash?: DashPattern;
};

export type RectItem = { t: 'rect'; x: Mm; y: Mm; w: Mm; h: Mm; style: StyleKey };

export type Item = LineItem | RectItem;

export type Page = { width: Mm; height: Mm; items: Item[] };
