import { getDocument, OPS, type PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';

const MM_PER_PT = 25.4 / 72;

const DRAW_MOVE = 0;
const DRAW_LINE = 1;
const DRAW_CURVE = 2;
const DRAW_CLOSE = 4;

export type ReadStroke = { color: string; width: number; dash: number[]; cap: number };

export type ReadSegment = { t: 'line'; x1: number; y1: number; x2: number; y2: number };
export type ReadRect = { t: 'rect'; x: number; y: number; w: number; h: number };

export type ReadPath = { stroke: ReadStroke; shapes: Array<ReadSegment | ReadRect> };

// Caminho preenchido, em mm e com Y para baixo, no formato de PathSegment da cena.
export type ReadFillSegment = [string, ...number[]];
export type ReadFill = { color: string; segments: ReadFillSegment[] };

export type ReadText = {
  text: string;
  start: number;
  end: number;
  y: number;
  size: number;
  color: string;
  fonts: string[];
};

export type ReadPage = {
  widthPt: number;
  heightPt: number;
  width: number;
  height: number;
  paths: ReadPath[];
  fills: ReadFill[];
  texts: ReadText[];
  glyphsByFont: Map<string, Set<string>>;
  operators: string[];
};

type State = { color: string; fill: string; width: number; dash: number[]; cap: number };

const OP_NAMES = Object.fromEntries(Object.entries(OPS).map(([name, code]) => [code, name]));

const toMm = (pt: number) => pt * MM_PER_PT;

function shapesFrom(data: ArrayLike<number>, pageHeightPt: number): Array<ReadSegment | ReadRect> {
  const points: [number, number][] = [];
  const shapes: Array<ReadSegment | ReadRect> = [];
  const flushLine = () => {
    const [start, end] = points;
    if (points.length === 2 && start && end) {
      shapes.push({
        t: 'line',
        x1: toMm(start[0]),
        y1: toMm(pageHeightPt - start[1]),
        x2: toMm(end[0]),
        y2: toMm(pageHeightPt - end[1]),
      });
    }
  };
  let index = 0;
  while (index < data.length) {
    const op = data[index++];
    if (op === DRAW_MOVE) {
      flushLine();
      points.length = 0;
      points.push([data[index++] ?? 0, data[index++] ?? 0]);
    } else if (op === DRAW_LINE) {
      points.push([data[index++] ?? 0, data[index++] ?? 0]);
    } else if (op === DRAW_CLOSE) {
      const xs = points.map(([x]) => x);
      const ys = points.map(([, y]) => y);
      const left = Math.min(...xs);
      const top = Math.max(...ys);
      shapes.push({
        t: 'rect',
        x: toMm(left),
        y: toMm(pageHeightPt - top),
        w: toMm(Math.max(...xs) - left),
        h: toMm(top - Math.min(...ys)),
      });
      points.length = 0;
    } else {
      throw new Error(`Unexpected path operator ${op}`);
    }
  }
  flushLine();
  return shapes;
}

const FILL_ARITY: Record<number, [op: string, values: number]> = {
  [DRAW_MOVE]: ['M', 2],
  [DRAW_LINE]: ['L', 2],
  [DRAW_CURVE]: ['C', 6],
  [DRAW_CLOSE]: ['Z', 0],
};

function fillSegmentsFrom(data: ArrayLike<number>, pageHeightPt: number): ReadFillSegment[] {
  const segments: ReadFillSegment[] = [];
  let index = 0;
  while (index < data.length) {
    const code = data[index++] ?? -1;
    const entry = FILL_ARITY[code];
    if (!entry) throw new Error(`Unexpected fill operator ${code}`);
    const [op, count] = entry;
    const values = Array.from({ length: count }, (_, offset) => {
      const value = data[index + offset] ?? 0;
      return offset % 2 === 0 ? toMm(value) : toMm(pageHeightPt - value);
    });
    index += count;
    segments.push([op, ...values]);
  }
  return segments;
}

type Glyph = { unicode: string; width: number } | number;

type OperatorList = Awaited<
  ReturnType<Awaited<ReturnType<PDFDocumentProxy['getPage']>>['getOperatorList']>
>;

type Args = OperatorList['argsArray'][number];

type PageReading = {
  heightPt: number;
  state: State;
  stack: State[];
  paths: ReadPath[];
  fills: ReadFill[];
  texts: ReadText[];
  glyphsByFont: Map<string, Set<string>>;
  text: ReadText | undefined;
  fontName: string;
  fontSize: number;
  cursor: number;
};

function startReading(heightPt: number): PageReading {
  return {
    heightPt,
    state: { color: '#000000', fill: '#000000', width: 1, dash: [], cap: 0 },
    stack: [],
    paths: [],
    fills: [],
    texts: [],
    glyphsByFont: new Map(),
    text: undefined,
    fontName: '',
    fontSize: 0,
    cursor: 0,
  };
}

function addPath(reading: PageReading, args: Args): void {
  const [paint, [data]] = args;
  const { state } = reading;
  if (paint === OPS.fill || paint === OPS.eoFill) {
    reading.fills.push({ color: state.fill, segments: fillSegmentsFrom(data, reading.heightPt) });
    return;
  }
  reading.paths.push({
    stroke: {
      color: state.color,
      width: toMm(state.width),
      dash: state.dash.map(toMm),
      cap: state.cap,
    },
    shapes: shapesFrom(data, reading.heightPt),
  });
}

function moveText(reading: PageReading, args: Args): void {
  const [, , , , x, y] = args[0];
  const { text } = reading;
  if (text && text.text === '') {
    text.start = toMm(x);
    text.y = toMm(reading.heightPt - y);
  }
  reading.cursor = x;
}

function showText(reading: PageReading, args: Args): void {
  const { text, fontName, fontSize } = reading;
  if (!text) return;
  for (const glyph of args[0] as Glyph[]) {
    if (typeof glyph === 'number') continue;
    text.text += glyph.unicode;
    const used = reading.glyphsByFont.get(fontName) ?? new Set<string>();
    reading.glyphsByFont.set(fontName, used.add(glyph.unicode));
    reading.cursor += (glyph.width / 1000) * fontSize;
  }
  text.end = toMm(reading.cursor);
  text.size = toMm(fontSize);
  text.color = reading.state.fill;
  if (!text.fonts.includes(fontName)) text.fonts.push(fontName);
}

function endText(reading: PageReading): void {
  if (reading.text) reading.texts.push(reading.text);
  reading.text = undefined;
}

const OPERATOR_READERS: Partial<Record<number, (reading: PageReading, args: Args) => void>> = {
  [OPS.save]: (reading) => {
    reading.stack.push({ ...reading.state });
  },
  [OPS.restore]: (reading) => {
    reading.state = reading.stack.pop() ?? reading.state;
  },
  [OPS.setStrokeRGBColor]: (reading, args) => {
    reading.state.color = String(args[0]).toUpperCase();
  },
  [OPS.setFillRGBColor]: (reading, args) => {
    reading.state.fill = String(args[0]).toUpperCase();
  },
  [OPS.setLineWidth]: (reading, args) => {
    reading.state.width = args[0];
  },
  [OPS.setLineCap]: (reading, args) => {
    reading.state.cap = args[0];
  },
  [OPS.setDash]: (reading, args) => {
    reading.state.dash = [...args[0]];
  },
  [OPS.constructPath]: addPath,
  [OPS.beginText]: (reading) => {
    reading.text = { text: '', start: 0, end: 0, y: 0, size: 0, color: '', fonts: [] };
  },
  [OPS.setFont]: (reading, args) => {
    [reading.fontName, reading.fontSize] = args;
  },
  [OPS.setTextMatrix]: moveText,
  [OPS.showText]: showText,
  [OPS.endText]: endText,
};

async function readPage(document: PDFDocumentProxy, number: number): Promise<ReadPage> {
  const page = await document.getPage(number);
  const [, , widthPt = 0, heightPt = 0] = page.view;
  const list = await page.getOperatorList();
  const reading = startReading(heightPt);
  list.fnArray.forEach((fn, index) => {
    OPERATOR_READERS[fn]?.(reading, list.argsArray[index]);
  });
  return {
    widthPt,
    heightPt,
    width: toMm(widthPt),
    height: toMm(heightPt),
    paths: reading.paths,
    fills: reading.fills,
    texts: reading.texts,
    glyphsByFont: reading.glyphsByFont,
    operators: list.fnArray.map((fn) => OP_NAMES[fn] ?? String(fn)),
  };
}

export async function readPdf(bytes: Uint8Array): Promise<ReadPage[]> {
  const document = await getDocument({ data: bytes.slice(), useSystemFonts: false }).promise;
  const pages: ReadPage[] = [];
  for (let number = 1; number <= document.numPages; number++) {
    pages.push(await readPage(document, number));
  }
  return pages;
}
