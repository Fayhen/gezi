import { describe, expect, it } from 'vitest';
import { layoutTianCellPage } from '../../src/core/layout/tian-cell';

describe('layoutTianCellPage', () => {
  const page = layoutTianCellPage({ cell: 16, margin: 2 });

  it('sizes the page to the cell plus margins', () => {
    expect(page).toMatchObject({ width: 20, height: 20 });
  });

  it('draws dashed guides through the center before the outline', () => {
    expect(page.items).toEqual([
      { t: 'line', x1: 2, y1: 10, x2: 18, y2: 10, style: 'guide', dash: [1.067, 1.067] },
      { t: 'line', x1: 10, y1: 2, x2: 10, y2: 18, style: 'guide', dash: [1.067, 1.067] },
      { t: 'rect', x: 2, y: 2, w: 16, h: 16, style: 'outline' },
    ]);
  });

  it('is deterministic', () => {
    expect(layoutTianCellPage({ cell: 16, margin: 2 })).toEqual(page);
  });
});
