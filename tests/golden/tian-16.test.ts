import { describe, expect, it } from 'vitest';
import { layout } from '../../src/core/layout';
import { resolvePreset } from '../../src/core/presets';
import type { LineItem, RectItem } from '../../src/core/scene/types';

describe('golden #2: tian-16 on A4', () => {
  const scene = layout(resolvePreset('tian-16'));
  const items = scene.pages[0]?.items ?? [];

  it('matches the scene snapshot to 0.001 mm', async () => {
    await expect(JSON.stringify(scene, null, 2)).toMatchFileSnapshot('./scene/tian-16.json');
  });

  it('lays out 11 × 15 cells of 16 mm', () => {
    expect(scene.summary).toEqual({ cols: 11, rows: 15, cellsPerPage: 165, cell: 16, pages: 1 });
  });

  it('centres a 176 × 240 mm block: 17 mm on each side, 28.5 mm top and bottom', () => {
    const outlines = items.filter((item): item is RectItem => item.t === 'rect');
    expect(outlines).toEqual([{ t: 'rect', x: 17, y: 28.5, w: 176, h: 240, style: 'outline' }]);
  });

  it('dashes every guide as 15 segments of 1.067 mm', () => {
    const guides = items.filter(
      (item): item is LineItem => item.t === 'line' && item.style === 'guide',
    );
    expect(guides).toHaveLength(165 * 2);
    for (const guide of guides) {
      expect(guide.dash).toEqual([1.067, 1.067]);
      expect(Math.round(Math.hypot(guide.x2 - guide.x1, guide.y2 - guide.y1) / 1.067)).toBe(15);
    }
  });
});
