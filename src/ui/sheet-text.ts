import type { SheetConfig } from '../core/config/schema';
import type { Summary } from '../core/scene/types';
import { GRID_NAMES } from '../i18n/grid-names';
import type { I18n } from './context';

export function previewAlt(i18n: I18n, config: SheetConfig, summary: Summary): string {
  const { m, t, num } = i18n;
  const grid = GRID_NAMES[config.grid.kind];
  if (config.grid.kind === 'none') {
    return t(m.preview.altPinyin, {
      paper: config.page.size,
      grid: grid.name,
      rows: num(summary.rows),
    });
  }
  return t(m.preview.alt, {
    paper: config.page.size,
    grid: grid.name,
    cell: num(summary.cell),
    cols: num(summary.cols),
    rows: num(summary.rows),
    cells: num(summary.cols * summary.rows),
  });
}

export type SummaryParts = {
  template: string;
  params: Record<string, string>;
};

export function summaryParts(i18n: I18n, config: SheetConfig, summary: Summary): SummaryParts {
  const { m, num, plural } = i18n;
  const grid = GRID_NAMES[config.grid.kind].compact;
  const pages = plural(m.summary.pages, summary.pages, { count: num(summary.pages) });
  if (config.grid.kind === 'none') {
    return {
      template: m.summary.pinyin,
      params: {
        paper: config.page.size,
        grid,
        lines: plural(m.summary.lines, summary.rows, { count: num(summary.rows) }),
        pages,
      },
    };
  }
  return {
    template: m.summary.grid,
    params: {
      paper: config.page.size,
      grid,
      cell: num(summary.cell),
      cols: num(summary.cols),
      rows: num(summary.rows),
      cells: plural(m.summary.cells, summary.cellsPerPage, { count: num(summary.cellsPerPage) }),
      pages,
    },
  };
}

export function summaryText(i18n: I18n, config: SheetConfig, summary: Summary): string {
  const { template, params } = summaryParts(i18n, config, summary);
  return i18n.t(template, params);
}

export type TemplatePart = { text: string } | { param: string };

export function splitTemplate(template: string): TemplatePart[] {
  return template
    .split(/(\{\w+\})/)
    .filter((piece) => piece !== '')
    .map((piece) => {
      const match = /^\{(\w+)\}$/.exec(piece);
      return match?.[1] ? { param: match[1] } : { text: piece };
    });
}
