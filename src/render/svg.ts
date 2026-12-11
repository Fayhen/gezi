import type { Stroke } from '@/core/config/types';
import type {
  Item,
  LineItem,
  OverlayItem,
  Page,
  PathItem,
  RectItem,
  StyleKey,
  TextFont,
  TextItem,
} from '@/core/scene/types';

import {
  type LineCap,
  lineCapFor,
  MODEL_FONT_FAMILY,
  type RenderStyles,
  UI_FONT_FAMILY,
} from './stroke';

export type SvgStyles = RenderStyles;

// Sem rótulo, a folha é decorativa (miniatura dentro de um botão que já tem nome).
export type SvgOptions = { label?: string | undefined };

type PathGroup = { style: StyleKey; dash: string | undefined; commands: string[] };

type StrokedItem = LineItem | RectItem;

function isStroked(item: Item): item is StrokedItem {
  return item.t !== 'text';
}

function toPathCommand(item: StrokedItem): string {
  if (item.t === 'line') {
    return `M${item.x1} ${item.y1}L${item.x2} ${item.y2}`;
  }
  return `M${item.x} ${item.y}h${item.w}v${item.h}h${-item.w}Z`;
}

function dashOf(item: StrokedItem): string | undefined {
  return item.t === 'line' && item.dash ? item.dash.join(' ') : undefined;
}

function groupByStroke(items: Item[]): PathGroup[] {
  const groups = new Map<string, PathGroup>();
  for (const item of items.filter(isStroked)) {
    const dash = dashOf(item);
    const key = `${item.style}|${dash ?? ''}`;
    const group = groups.get(key) ?? { style: item.style, dash, commands: [] };
    group.commands.push(toPathCommand(item));
    groups.set(key, group);
  }
  return [...groups.values()];
}

function escapeText(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function escapeAttribute(value: string): string {
  return escapeText(value).replaceAll('"', '&quot;');
}

function renderPath(group: PathGroup, stroke: Stroke, cap: LineCap): string {
  const dashAttribute = group.dash ? ` stroke-dasharray="${group.dash}"` : '';
  return `<path d="${group.commands.join('')}" fill="none" stroke="${stroke.color}" stroke-width="${stroke.width}" stroke-linecap="${cap}" stroke-linejoin="miter"${dashAttribute}/>`;
}

const SVG_ANCHOR: Record<TextItem['anchor'], string> = {
  start: 'start',
  middle: 'middle',
  end: 'end',
};

const FONT_FAMILIES: Record<TextFont, string> = {
  ui: UI_FONT_FAMILY,
  kai: UI_FONT_FAMILY,
  model: MODEL_FONT_FAMILY,
};

function pathData(item: PathItem): string {
  return item.d.map(([op, ...values]) => `${op}${values.join(' ')}`).join('');
}

function renderFills(items: OverlayItem[]): string[] {
  const groups = new Map<string, string[]>();
  for (const item of items) {
    if (item.t !== 'path') continue;
    groups.set(item.fill, [...(groups.get(item.fill) ?? []), `<path d="${pathData(item)}"/>`]);
  }
  return [...groups].map(([color, paths]) => `<g fill="${color}">${paths.join('')}</g>`);
}

function groupTexts(items: (Item | OverlayItem)[]): TextItem[][] {
  const groups = new Map<string, TextItem[]>();
  for (const item of items) {
    if (item.t !== 'text') continue;
    const key = `${item.size}|${item.color}|${item.anchor}|${item.font}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups.values()];
}

function renderTextGroup(texts: TextItem[]): string {
  const [first] = texts;
  if (!first) return '';
  const spans = texts
    .map((text) => `<tspan x="${text.x}" y="${text.y}">${escapeText(text.text)}</tspan>`)
    .join('');
  return `<text font-family="${FONT_FAMILIES[first.font]}" font-size="${first.size}" fill="${first.color}" text-anchor="${SVG_ANCHOR[first.anchor]}">${spans}</text>`;
}

export function renderSvg(page: Page, styles: SvgStyles, { label }: SvgOptions): string {
  const paths = groupByStroke(page.items).flatMap((group) => {
    const stroke = styles[group.style];
    return stroke ? [renderPath(group, stroke, lineCapFor(group.style, styles))] : [];
  });
  const fills = renderFills(page.overlay ?? []);
  const texts = [...groupTexts(page.items), ...groupTexts(page.overlay ?? [])].map(renderTextGroup);
  const accessibility =
    label === undefined
      ? 'aria-hidden="true"'
      : `role="img" aria-label="${escapeAttribute(label)}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${page.width} ${page.height}" ${accessibility}>${paths.join('')}${fills.join('')}${texts.join('')}</svg>`;
}
