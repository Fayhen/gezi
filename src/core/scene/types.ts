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

export type TextAnchor = 'start' | 'middle' | 'end';

export type TextFont = 'ui' | 'kai' | 'model';

export type TextItem = {
  t: 'text';
  x: Mm;
  y: Mm;
  text: string;
  size: Mm;
  color: string;
  anchor: TextAnchor;
  font: TextFont;
};

export type Item = LineItem | RectItem | TextItem;

export type PathSegment =
  | [op: 'M', x: Mm, y: Mm]
  | [op: 'L', x: Mm, y: Mm]
  | [op: 'C', x1: Mm, y1: Mm, x2: Mm, y2: Mm, x: Mm, y: Mm]
  | [op: 'Z'];

// Forma preenchida, só no overlay: um traço da ordem dos traços (M6).
export type PathItem = { t: 'path'; d: PathSegment[]; fill: string };

export type OverlayItem = TextItem | PathItem;

// items é o papel, igual em todas as páginas; overlay é o que muda de uma página para outra
// (os caracteres do modo caligrafia).
export type Page = { width: Mm; height: Mm; items: Item[]; overlay?: OverlayItem[] };

export type Summary = {
  cols: number;
  rows: number;
  cellsPerPage: number;
  cell: Mm;
  pages: number;
  characters?: string;
};

export type WarningCode =
  | 'margin-may-clip'
  | 'cols-reduced'
  | 'rows-reduced'
  | 'grid-does-not-fit'
  | 'counter-needs-row-gap'
  | 'counter-every-not-multiple-of-cols'
  | 'counter-outside-page'
  | 'counter-overlaps-ruler'
  | 'ruler-margin-too-small'
  | 'url-invalid-field'
  | 'url-unknown-preset'
  | 'trace-ignored-chars'
  | 'trace-missing-glyph'
  | 'trace-rows-per-char-reduced'
  | 'trace-copies-reduced'
  | 'trace-no-room-for-copies'
  | 'trace-text-truncated'
  | 'trace-small-cell'
  | 'trace-pinyin-needs-band'
  | 'trace-needs-cells'
  | 'trace-missing-strokes'
  | 'trace-strokes-unavailable'
  | 'trace-stroke-order-needs-band'
  | 'trace-stroke-order-no-room'
  | 'trace-stroke-order-sampled';

export type Warning = {
  code: WarningCode;
  path?: string;
  params?: Record<string, number | string>;
};

export type Scene = { pages: Page[]; summary: Summary; warnings: Warning[] };
