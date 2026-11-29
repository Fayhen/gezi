import type { SheetConfig } from '../core/config/schema';
import { LINE_STYLE_IDS, LINE_STYLES, type LineStyleId } from '../core/config/styles';
import { layout } from '../core/layout';
import { PRESETS, type Preset } from '../core/presets';
import type { Page, Summary } from '../core/scene/types';
import { format, formatNumber, type Locale, messagesFor, plural } from '../i18n';
import { editorHrefFor } from '../i18n/editor-links';
import {
  type PresetDisplayName,
  type PresetFamily,
  presetDisplayName,
  presetFamily,
} from '../i18n/preset-names';
import { assetPath, localePath } from '../i18n/routes';
import { siteMessagesFor } from '../i18n/site';
import {
  ogImagePath,
  READY_PAPERS,
  type ReadyPaper,
  readyConfig,
  readyPdf,
} from '../render/ready-pdfs';

export type ContentKind = PresetFamily | 'pinyinLines';

export type SizeBand = 'large' | 'medium' | 'small' | 'composition';

type PaperView = {
  config: SheetConfig;
  page: Page;
  summary: Summary;
  countText: string;
  pdfs: Record<LineStyleId, string>;
};

export type TemplateView = {
  preset: Preset;
  href: string;
  editorHref: string;
  ogImage: string;
  family: PresetFamily;
  contentKind: ContentKind;
  display: PresetDisplayName;
  name: string;
  measure: string;
  fullName: string;
  sizeBand: SizeBand | undefined;
  papers: Record<ReadyPaper, PaperView>;
};

type Margins = { top: number; right: number; bottom: number; left: number };

const MARGIN_DIGITS = 1;

function contentKindOf(config: SheetConfig): ContentKind {
  return config.grid.kind === 'none' ? 'pinyinLines' : presetFamily(config);
}

function sizeBandOf(config: SheetConfig, kind: ContentKind): SizeBand | undefined {
  if (kind === 'pinyinLines') return undefined;
  const { cell } = config.grid;
  if (cell >= 20) return 'large';
  if (cell >= 16) return 'medium';
  if (cell >= 12) return 'small';
  return 'composition';
}

function countTextOf(locale: Locale, config: SheetConfig, summary: Summary): string {
  const s = siteMessagesFor(locale);
  const count = config.grid.kind === 'none' ? summary.rows : summary.cellsPerPage;
  const forms = config.grid.kind === 'none' ? s.gallery.rows : s.gallery.cells;
  return plural(locale, forms, count, { count: formatNumber(locale, count) });
}

function measureOf(
  locale: Locale,
  view: { config: SheetConfig; summary: Summary },
  kind: ContentKind,
) {
  const s = siteMessagesFor(locale);
  if (kind === 'pinyinLines') return '';
  if (kind === 'composition') {
    return format(s.template.measureCount, {
      count: formatNumber(locale, view.summary.cellsPerPage),
    });
  }
  return format(s.template.measureCell, { cell: formatNumber(locale, view.config.grid.cell) });
}

function paperView(locale: Locale, presetId: string, paper: ReadyPaper): PaperView {
  const config = readyConfig(presetId, paper, 'red');
  const scene = layout(config);
  const page = scene.pages[0];
  if (!page) throw new Error(`${presetId}: no page on ${paper}`);
  const pdfs = Object.fromEntries(
    LINE_STYLE_IDS.map((style) => [style, assetPath(readyPdf(presetId, paper, style).path)]),
  ) as Record<LineStyleId, string>;
  return {
    config,
    page,
    summary: scene.summary,
    countText: countTextOf(locale, config, scene.summary),
    pdfs,
  };
}

export function templateView(preset: Preset, locale: Locale): TemplateView {
  const papers = Object.fromEntries(
    READY_PAPERS.map((paper) => [paper, paperView(locale, preset.id, paper)]),
  ) as Record<ReadyPaper, PaperView>;
  const { config } = papers.A4;
  const contentKind = contentKindOf(config);
  const display = presetDisplayName(preset, config);
  const measure = measureOf(locale, papers.A4, contentKind);
  return {
    preset,
    href: localePath(locale, preset.slug),
    editorHref: editorHrefFor(locale, preset.id),
    ogImage: assetPath(ogImagePath(preset)),
    family: presetFamily(config),
    contentKind,
    display,
    name: (messagesFor(locale).presets.names as Record<string, string>)[preset.id] ?? preset.id,
    measure,
    fullName: measure ? `${display.hanzi} ${measure}` : display.hanzi,
    sizeBand: sizeBandOf(config, contentKind),
    papers,
  };
}

export function allTemplateViews(locale: Locale): TemplateView[] {
  return PRESETS.map((preset) => templateView(preset, locale));
}

export function relatedTemplates(view: TemplateView, locale: Locale, count = 4): TemplateView[] {
  const index = PRESETS.indexOf(view.preset);
  return allTemplateViews(locale)
    .filter((other) => other.preset !== view.preset)
    .map((other) => ({
      other,
      rank:
        (other.family === view.family ? 0 : PRESETS.length) +
        Math.abs(PRESETS.indexOf(other.preset) - index),
    }))
    .sort((a, b) => a.rank - b.rank)
    .slice(0, count)
    .map(({ other }) => other);
}

export function blockMargins(page: Page): Margins {
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (const item of page.items) {
    if (item.t === 'rect') {
      left = Math.min(left, item.x);
      top = Math.min(top, item.y);
      right = Math.max(right, item.x + item.w);
      bottom = Math.max(bottom, item.y + item.h);
    } else if (item.t === 'line') {
      left = Math.min(left, item.x1, item.x2);
      top = Math.min(top, item.y1, item.y2);
      right = Math.max(right, item.x1, item.x2);
      bottom = Math.max(bottom, item.y1, item.y2);
    }
  }
  return { top, left, right: page.width - right, bottom: page.height - bottom };
}

export function summaryText(view: TemplateView, locale: Locale): string {
  const s = siteMessagesFor(locale);
  const { config, summary } = view.papers.A4;
  if (config.grid.kind === 'none') {
    return format(s.template.summaryLines, { rows: formatNumber(locale, summary.rows) });
  }
  return format(s.template.summaryCells, {
    cols: summary.cols,
    rows: summary.rows,
    count: formatNumber(locale, summary.cellsPerPage),
    cell: formatNumber(locale, summary.cell),
  });
}

export type Fact = { term: string; value: string };

export function sheetFacts(view: TemplateView, locale: Locale): Fact[] {
  const s = siteMessagesFor(locale);
  const m = messagesFor(locale);
  const f = s.template.facts;
  const { A4, Letter } = view.papers;
  const facts: Fact[] = [];
  const num = (value: number, digits?: number) => formatNumber(locale, value, digits);

  if (view.contentKind === 'pinyinLines') {
    facts.push({
      term: f.grid,
      value: format(f.rowsValue, { a4: num(A4.summary.rows), letter: num(Letter.summary.rows) }),
    });
  } else {
    facts.push({
      term: f.cell,
      value: format(m.units.valueWithUnit, { value: num(A4.summary.cell), unit: m.units.mm }),
    });
    const gridCount = ({ summary }: PaperView) =>
      format(f.gridCount, {
        cols: summary.cols,
        rows: summary.rows,
        count: num(summary.cellsPerPage),
      });
    facts.push({
      term: f.grid,
      value: format(f.gridValue, { a4: gridCount(A4), letter: gridCount(Letter) }),
    });
  }

  const red = LINE_STYLES.red;
  const hasGuides = A4.config.grid.kind !== 'fang' || A4.config.pinyin.enabled;
  facts.push({
    term: f.lines,
    value: format(hasGuides ? f.linesValue : f.linesValueNoGuides, {
      style: m.lines.styles.red,
      line: red.line,
      guide: red.guide,
    }),
  });

  const margins = blockMargins(A4.page);
  const sides = Math.min(margins.left, margins.right);
  const even = Math.abs(margins.top - margins.bottom) < 0.05;
  facts.push({
    term: f.margins,
    value: format(even ? f.marginsEven : f.marginsUneven, {
      sides: num(sides, MARGIN_DIGITS),
      top: num(margins.top, MARGIN_DIGITS),
      bottom: num(margins.bottom, MARGIN_DIGITS),
    }),
  });
  return facts;
}
