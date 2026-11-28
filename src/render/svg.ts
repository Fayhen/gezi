import type { Stroke } from '../core/config/types';
import type { Item, LineItem, Page, RectItem, StyleKey } from '../core/scene/types';

export type SvgStyles = Partial<Record<StyleKey, Stroke>>;

export type SvgOptions = { label: string };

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

function escapeAttribute(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}

function renderPath(group: PathGroup, stroke: Stroke): string {
  const dashAttribute = group.dash ? ` stroke-dasharray="${group.dash}"` : '';
  return `<path d="${group.commands.join('')}" fill="none" stroke="${stroke.color}" stroke-width="${stroke.width}" stroke-linecap="butt" stroke-linejoin="miter"${dashAttribute}/>`;
}

export function renderSvg(page: Page, styles: SvgStyles, { label }: SvgOptions): string {
  const paths = groupByStroke(page.items).flatMap((group) => {
    const stroke = styles[group.style];
    return stroke ? [renderPath(group, stroke)] : [];
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${page.width} ${page.height}" role="img" aria-label="${escapeAttribute(label)}">${paths.join('')}</svg>`;
}
