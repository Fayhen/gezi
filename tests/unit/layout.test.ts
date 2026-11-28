import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../../src/core/config/defaults';
import type { SheetConfig } from '../../src/core/config/schema';
import { layout } from '../../src/core/layout';
import { applyOverrides, type PresetOverrides } from '../../src/core/presets';
import type { Item, StyleKey } from '../../src/core/scene/types';

const config = (overrides: PresetOverrides): SheetConfig =>
  applyOverrides(DEFAULT_CONFIG, overrides);

function firstPage(overrides: PresetOverrides): Item[] {
  const [page] = layout(config(overrides)).pages;
  return page?.items ?? [];
}

function styleOf(item: Item): StyleKey | 'text' {
  return item.t === 'text' ? 'text' : item.style;
}

function countBy(items: Item[], t: Item['t'], style: StyleKey): number {
  return items.filter((item) => item.t === t && styleOf(item) === style).length;
}

describe('layout', () => {
  it('draws a continuous grid as one outline with inner dividers', () => {
    const items = firstPage({ grid: { cols: 3, rows: 2 } });
    expect(countBy(items, 'rect', 'outline')).toBe(1);
    expect(countBy(items, 'line', 'divider')).toBe(1 + 2);
    expect(countBy(items, 'line', 'guide')).toBe(6 * 2);
  });

  it('gives each row its own outline when rows are apart', () => {
    const items = firstPage({ grid: { cols: 3, rows: 2, rowGap: 4 } });
    expect(countBy(items, 'rect', 'outline')).toBe(2);
    expect(countBy(items, 'line', 'divider')).toBe(2 * 2);
  });

  it('gives each cell its own outline when columns are apart', () => {
    const items = firstPage({ grid: { cols: 3, rows: 2, colGap: 2 } });
    expect(countBy(items, 'rect', 'outline')).toBe(6);
    expect(countBy(items, 'line', 'divider')).toBe(0);
  });

  it('stacks guides, then dividers, then outlines', () => {
    const order = firstPage({ grid: { cols: 2, rows: 2 } }).map(styleOf);
    const lastGuide = order.lastIndexOf('guide');
    expect(order.indexOf('divider')).toBeGreaterThan(lastGuide);
    expect(order.indexOf('outline')).toBeGreaterThan(order.lastIndexOf('divider'));
  });

  it('repeats the same page and summarises it', () => {
    const scene = layout(config({ grid: { cell: 9 }, pages: 3 }));
    expect(scene.pages).toHaveLength(3);
    expect(scene.pages[2]).toEqual(scene.pages[0]);
    expect(scene.summary).toEqual({ cols: 20, rows: 29, cellsPerPage: 580, cell: 9, pages: 3 });
  });

  it('is deterministic', () => {
    const input = config({ grid: { kind: 'mihuigong', fit: 'fill-width', colGap: 1.3 } });
    expect(layout(structuredClone(input))).toEqual(layout(input));
  });
});
