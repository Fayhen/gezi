import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../../src/core/config/defaults';
import { layout } from '../../src/core/layout';
import { applyOverrides, type PresetOverrides } from '../../src/core/presets';
import type { LineItem } from '../../src/core/scene/types';

function lines(overrides: PresetOverrides): LineItem[] {
  const [page] = layout(applyOverrides(DEFAULT_CONFIG, overrides)).pages;
  return (page?.items ?? []).filter((item): item is LineItem => item.t === 'line');
}

describe('pinyin band (四线三格)', () => {
  const pinyinOnly: PresetOverrides = {
    grid: { kind: 'none', rows: 1 },
    pinyin: { height: 12 },
  };

  it('draws four evenly spaced lines across the usable width', () => {
    const band = lines(pinyinOnly);
    expect(band.map((item) => item.y1)).toEqual([15, 27, 19, 23]);
    expect(band.every((item) => item.x1 === 15 && item.x2 === 195)).toBe(true);
  });

  it('dashes the outer lines as guides and keeps the middle ones solid', () => {
    const [top, bottom, upperMiddle, lowerMiddle] = lines(pinyinOnly);
    expect(top).toMatchObject({ style: 'guide', dash: [1.065, 1.065] });
    expect(bottom).toMatchObject({ style: 'guide', dash: [1.065, 1.065] });
    expect(upperMiddle).toEqual({
      t: 'line',
      x1: 15,
      y1: 19,
      x2: 195,
      y2: 19,
      style: 'pinyinLine',
    });
    expect(lowerMiddle?.dash).toBeUndefined();
  });

  it('draws the band even when pinyin is switched off for the pinyin-only kind', () => {
    expect(lines({ ...pinyinOnly, pinyin: { enabled: false, height: 12 } })).toHaveLength(4);
  });

  it('dashes the band cell by cell above a 拼音田字格 row', () => {
    const band = lines({
      grid: { cols: 2, rows: 1 },
      pinyin: { enabled: true, height: 8, gapToGrid: 1 },
    }).filter((item) => item.y1 === item.y2 && item.y1 < 24);
    const dashed = band.filter((item) => item.style === 'guide');
    const solid = band.filter((item) => item.style === 'pinyinLine');
    expect(dashed).toHaveLength(2 * 2);
    expect(dashed[0]).toMatchObject({ x1: 89, x2: 105, dash: [1.067, 1.067] });
    expect(solid).toHaveLength(2);
    expect(solid[0]).toMatchObject({ x1: 89, x2: 121 });
  });

  it('splits the solid lines per cell when columns are apart', () => {
    const solid = lines({
      grid: { cols: 2, rows: 1, colGap: 2 },
      pinyin: { enabled: true },
    }).filter((item) => item.style === 'pinyinLine');
    expect(solid).toHaveLength(2 * 2);
  });
});
