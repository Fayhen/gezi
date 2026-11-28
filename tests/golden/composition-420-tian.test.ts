import { describe, expect, it } from 'vitest';
import { layout } from '../../src/core/layout';
import { resolvePreset } from '../../src/core/presets';
import type { LineItem, RectItem, TextItem } from '../../src/core/scene/types';

const TOLERANCE_DIGITS = 2;

describe('golden #1: composition-420-tian on A4', () => {
  const config = resolvePreset('composition-420-tian');
  const scene = layout(config);
  const [page] = scene.pages;
  const items = page?.items ?? [];
  const rows = items.filter((item): item is RectItem => item.t === 'rect');
  const guides = items.filter(
    (item): item is LineItem => item.t === 'line' && item.style === 'guide',
  );
  const dividers = items.filter(
    (item): item is LineItem => item.t === 'line' && item.style === 'divider',
  );
  const counters = items.filter((item): item is TextItem => item.t === 'text');

  it('matches the scene snapshot to 0.001 mm', async () => {
    await expect(JSON.stringify(scene, null, 2)).toMatchFileSnapshot(
      './scene/composition-420-tian.json',
    );
  });

  it('is an A4 page with 20 × 21 = 420 cells of 9 mm', () => {
    expect(page).toMatchObject({ width: 210, height: 297 });
    expect(scene.summary).toEqual({ cols: 20, rows: 21, cellsPerPage: 420, cell: 9, pages: 1 });
  });

  it('runs from 15 mm to 195 mm', () => {
    for (const row of rows) {
      expect(row.x).toBeCloseTo(15, TOLERANCE_DIGITS);
      expect(row.x + row.w).toBeCloseTo(195, TOLERANCE_DIGITS);
    }
  });

  it('starts at 14.266 mm, steps 12.684 mm and ends at 276.946 mm', () => {
    expect(rows).toHaveLength(21);
    rows.forEach((row, index) => {
      expect(row.y).toBeCloseTo(14.266 + index * 12.684, TOLERANCE_DIGITS);
      expect(row.h).toBeCloseTo(9, TOLERANCE_DIGITS);
    });
    const last = rows.at(-1);
    expect((last?.y ?? 0) + (last?.h ?? 0)).toBeCloseTo(276.946, TOLERANCE_DIGITS);
  });

  it('uses the reference strokes', () => {
    expect(config.style.outline).toEqual({ color: '#D23F31', width: 0.45 });
    expect(config.style.divider).toEqual({ color: '#D23F31', width: 0.25 });
    expect(config.style.guide).toMatchObject({ color: '#E89A92', width: 0.2 });
    expect(dividers).toHaveLength(21 * 19);
  });

  it('dashes every guide as 9 segments of 1.000 mm', () => {
    expect(guides).toHaveLength(420 * 2);
    for (const guide of guides) {
      expect(guide.dash).toEqual([1, 1]);
      expect(Math.round(Math.hypot(guide.x2 - guide.x1, guide.y2 - guide.y1))).toBe(9);
    }
  });

  it('counts 100 to 400 at the end of rows 5, 10, 15 and 20, and nothing on row 21', () => {
    expect(counters.map((counter) => counter.text)).toEqual(['100', '200', '300', '400']);
    counters.forEach((counter, index) => {
      const row = rows[(index + 1) * 5 - 1];
      expect(counter).toMatchObject({ x: 195, anchor: 'end', size: 1.9, color: '#6B6B6B' });
      expect(counter.y).toBeCloseTo((row?.y ?? 0) + 9 + 1.94, TOLERANCE_DIGITS);
    });
  });
});
