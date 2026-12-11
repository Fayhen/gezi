import fontkit from '@cantoo/fontkit';
import {
  appendBezierCurve,
  beginText,
  closePath,
  drawObject,
  endText,
  fill,
  LineCapStyle,
  LineJoinStyle,
  lineTo,
  moveTo,
  PDFDocument,
  type PDFFont,
  type PDFOperator,
  type PDFPage,
  popGraphicsState,
  pushGraphicsState,
  rectangle,
  setDashPattern,
  setFillingRgbColor,
  setFontAndSize,
  setLineCap,
  setLineJoin,
  setLineWidth,
  setStrokingRgbColor,
  setTextMatrix,
  showText,
  stroke,
} from '@cantoo/pdf-lib';

import type {
  Item,
  LineItem,
  OverlayItem,
  Page,
  PathItem,
  RectItem,
  Scene,
  StyleKey,
  TextItem,
} from '@/core/scene/types';

import { openFont } from './font-file';
import { type EmbeddableFont, type FontRole, fontRoleOf } from './fonts';
import { lineCapFor, type RenderStyles } from './stroke';

export const PT_PER_MM = 72 / 25.4;
const PT_DECIMALS = 1000;

export function mmToPt(mm: number): number {
  return Math.round(mm * PT_PER_MM * PT_DECIMALS) / PT_DECIMALS;
}

export type PdfMeta = { title: string };

export type PdfWarning = { code: 'text-glyph-missing'; params: { chars: string } };

export type PdfResult = { bytes: Uint8Array; warnings: PdfWarning[] };

export const PDF_CREATOR = 'Gézi';

type StrokedItem = LineItem | RectItem;

type StrokeGroup = { style: StyleKey; dash: LineItem['dash']; items: StrokedItem[] };

type FontEntry = { bytes: Uint8Array; characters: Set<number>; name: string; role: FontRole };

type FontStack = {
  entries: FontEntry[];
  embedded: Map<FontEntry, PDFFont>;
  embed: (entry: FontEntry) => Promise<PDFFont>;
};

type TextRun = { entry: FontEntry; text: string };

const SUBSET_TAG_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// Prefixo de subconjunto (ISO 32000-1, 9.6.4): seis maiúsculas, fixas para o PDF ser determinístico.
function subsetTag(index: number): string {
  return `GEZI${SUBSET_TAG_LETTERS[Math.floor(index / 26) % 26]}${SUBSET_TAG_LETTERS[index % 26]}`;
}

function rgb(hex: string): [number, number, number] {
  const channel = (offset: number) => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return [channel(1), channel(3), channel(5)];
}

type DrawnItem = Item | OverlayItem;

function isStrokedItem(item: DrawnItem): item is StrokedItem {
  return item.t === 'line' || item.t === 'rect';
}

function groupStrokes(items: DrawnItem[]): StrokeGroup[] {
  const groups = new Map<string, StrokeGroup>();
  for (const item of items.filter(isStrokedItem)) {
    const dash = item.t === 'line' ? item.dash : undefined;
    const key = `${item.style}|${dash?.join(' ') ?? ''}`;
    const group = groups.get(key) ?? { style: item.style, dash, items: [] };
    group.items.push(item);
    groups.set(key, group);
  }
  return [...groups.values()];
}

function pathOperators(item: StrokedItem, pageHeight: number): PDFOperator[] {
  if (item.t === 'line') {
    return [
      moveTo(mmToPt(item.x1), mmToPt(pageHeight - item.y1)),
      lineTo(mmToPt(item.x2), mmToPt(pageHeight - item.y2)),
    ];
  }
  return [
    rectangle(mmToPt(item.x), mmToPt(pageHeight - item.y - item.h), mmToPt(item.w), mmToPt(item.h)),
  ];
}

function strokeOperators(group: StrokeGroup, styles: RenderStyles, pageHeight: number) {
  const strokeStyle = styles[group.style];
  if (!strokeStyle) return [];
  const cap = lineCapFor(group.style, styles) === 'round' ? LineCapStyle.Round : LineCapStyle.Butt;
  return [
    pushGraphicsState(),
    setStrokingRgbColor(...rgb(strokeStyle.color)),
    setLineWidth(mmToPt(strokeStyle.width)),
    setLineCap(cap),
    setLineJoin(LineJoinStyle.Miter),
    setDashPattern(group.dash?.map(mmToPt) ?? [], 0),
    ...group.items.flatMap((item) => pathOperators(item, pageHeight)),
    stroke(),
    popGraphicsState(),
  ];
}

const PATH_TOKEN = /[MLCZ]|-?[\d.]+/g;

type Coordinates = [number, number, number, number, number, number];

function fillPathOperators(d: string, pageHeight: number): PDFOperator[] {
  const operators: PDFOperator[] = [];
  const tokens = d.match(PATH_TOKEN) ?? [];
  const take = (count: number) =>
    tokens
      .splice(0, count)
      .map((value, index) => mmToPt(index % 2 === 0 ? Number(value) : pageHeight - Number(value)));
  while (tokens.length > 0) {
    const op = tokens.shift();
    if (op === 'M') operators.push(moveTo(...(take(2) as [number, number])));
    else if (op === 'L') operators.push(lineTo(...(take(2) as [number, number])));
    else if (op === 'C') operators.push(appendBezierCurve(...(take(6) as Coordinates)));
    else if (op === 'Z') operators.push(closePath());
    else throw new Error(`Unexpected fill path token: ${op}`);
  }
  return operators;
}

// Cada traço é preenchido sozinho: juntar traços que se cruzam num caminho só poderia abrir
// buracos pela regra de preenchimento.
function fillOperators(item: PathItem, pageHeight: number): PDFOperator[] {
  return [setFillingRgbColor(...rgb(item.fill)), ...fillPathOperators(item.d, pageHeight), fill()];
}

function splitRuns(item: TextItem, allEntries: FontEntry[], missing: Set<string>): TextRun[] {
  const role = fontRoleOf(item);
  const entries = allEntries.filter((entry) => entry.role === role);
  const runs: TextRun[] = [];
  for (const char of item.text) {
    const codePoint = char.codePointAt(0) ?? 0;
    const entry = entries.find((candidate) => candidate.characters.has(codePoint));
    if (!entry) {
      missing.add(char);
      continue;
    }
    const last = runs.at(-1);
    if (last?.entry === entry) last.text += char;
    else runs.push({ entry, text: char });
  }
  return runs;
}

const ANCHOR_SHIFT: Record<TextItem['anchor'], number> = { start: 0, middle: 0.5, end: 1 };

async function textOperators(
  item: TextItem,
  fonts: FontStack,
  fontNames: Map<PDFFont, string>,
  pageHeight: number,
  missing: Set<string>,
): Promise<PDFOperator[]> {
  const runs = splitRuns(item, fonts.entries, missing);
  if (runs.length === 0) return [];
  const size = mmToPt(item.size);
  const placed = await Promise.all(
    runs.map(async (run) => {
      const font = await fonts.embed(run.entry);
      return { run, font, width: font.widthOfTextAtSize(run.text, size) };
    }),
  );
  const totalWidth = placed.reduce((sum, { width }) => sum + width, 0);
  let x = mmToPt(item.x) - totalWidth * ANCHOR_SHIFT[item.anchor];
  const y = mmToPt(pageHeight - item.y);
  const operators: PDFOperator[] = [beginText(), setFillingRgbColor(...rgb(item.color))];
  for (const { run, font, width } of placed) {
    const name = fontNames.get(font) ?? `F${fontNames.size}`;
    fontNames.set(font, name);
    operators.push(
      setFontAndSize(name, size),
      setTextMatrix(1, 0, 0, 1, Math.round(x * PT_DECIMALS) / PT_DECIMALS, y),
      showText(font.encodeText(run.text)),
    );
    x += width;
  }
  operators.push(endText());
  return operators;
}

function samePage(a: Page, b: Page): boolean {
  return (
    a.width === b.width &&
    a.height === b.height &&
    a.items.length === b.items.length &&
    a.items.every((item, index) => item === b.items[index])
  );
}

async function fontStack(document: PDFDocument, fonts: EmbeddableFont[]): Promise<FontStack> {
  const entries = fonts.map(({ bytes, postscriptName, role }, index) => {
    const font = openFont(bytes);
    return {
      bytes,
      characters: new Set(font.characterSet),
      name: `${subsetTag(index)}+${postscriptName}`,
      role: role ?? 'ui',
    };
  });
  const embedded = new Map<FontEntry, PDFFont>();
  return {
    entries,
    embedded,
    async embed(entry) {
      const known = embedded.get(entry);
      if (known) return known;
      const font = await document.embedFont(entry.bytes, { subset: true, customName: entry.name });
      embedded.set(entry, font);
      return font;
    },
  };
}

type SheetRenderer = {
  document: PDFDocument;
  styles: RenderStyles;
  stack: FontStack;
  missing: Set<string>;
};

type SheetRef = ReturnType<PDFDocument['context']['register']>;

type FormContent = { width: number; height: number; items: DrawnItem[] };

async function sheetForm(page: FormContent, { document, styles, stack, missing }: SheetRenderer) {
  const fontNames = new Map<PDFFont, string>();
  const operators: PDFOperator[] = groupStrokes(page.items).flatMap((group) =>
    strokeOperators(group, styles, page.height),
  );
  for (const item of page.items) {
    if (item.t === 'path') operators.push(...fillOperators(item, page.height));
  }
  const texts = page.items.filter((item): item is TextItem => item.t === 'text');
  for (const item of texts) {
    operators.push(...(await textOperators(item, stack, fontNames, page.height, missing)));
  }
  const fontResources = Object.fromEntries([...fontNames].map(([font, name]) => [name, font.ref]));
  const stream = document.context.formXObject(operators, {
    BBox: [0, 0, mmToPt(page.width), mmToPt(page.height)],
    Resources: { Font: fontResources },
  });
  return document.context.register(stream);
}

// O papel é uma Form XObject compartilhada; os caracteres de cada página vão numa forma própria,
// para 50 páginas de caligrafia não repetirem a grade.
async function drawOverlay(page: Page, pdfPage: PDFPage, renderer: SheetRenderer) {
  if (!page.overlay?.length) return;
  const overlay = await sheetForm({ ...page, items: page.overlay }, renderer);
  pdfPage.pushOperators(drawObject(pdfPage.node.newXObject('Overlay', overlay)));
}

export async function renderPdf(
  scene: Scene,
  styles: RenderStyles,
  fonts: EmbeddableFont[],
  meta: PdfMeta,
): Promise<PdfResult> {
  const document = await PDFDocument.create({ updateMetadata: false });
  document.registerFontkit(fontkit);
  document.setTitle(meta.title, { showInWindowTitleBar: true });
  document.setCreator(PDF_CREATOR);
  document.setProducer(PDF_CREATOR);

  const renderer: SheetRenderer = {
    document,
    styles,
    stack: await fontStack(document, fonts),
    missing: new Set<string>(),
  };
  const forms: { page: Page; ref: SheetRef }[] = [];

  for (const page of scene.pages) {
    let form = forms.find((candidate) => samePage(candidate.page, page));
    if (!form) {
      form = { page, ref: await sheetForm(page, renderer) };
      forms.push(form);
    }
    const pdfPage = document.addPage([mmToPt(page.width), mmToPt(page.height)]);
    const name = pdfPage.node.newXObject('Sheet', form.ref);
    pdfPage.pushOperators(drawObject(name));
    await drawOverlay(page, pdfPage, renderer);
  }

  const { missing } = renderer;
  const warnings: PdfWarning[] =
    missing.size > 0
      ? [{ code: 'text-glyph-missing', params: { chars: [...missing].join('') } }]
      : [];
  return { bytes: await document.save(), warnings };
}
