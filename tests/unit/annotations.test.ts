import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../../src/core/config/defaults';
import { layout } from '../../src/core/layout';
import { applyOverrides, type PresetOverrides, resolvePreset } from '../../src/core/presets';
import type { Item, LineItem, TextItem } from '../../src/core/scene/types';

const build = (overrides: PresetOverrides, base = DEFAULT_CONFIG) =>
  layout(applyOverrides(base, overrides));

const texts = (items: Item[] = []): TextItem[] =>
  items.filter((item): item is TextItem => item.t === 'text');

describe('row counter', () => {
  const composition = resolvePreset('composition-420-tian');

  it('needs at least 2.5 mm between rows', () => {
    const scene = build({ grid: { rowGap: 2 } }, composition);
    expect(texts(scene.pages[0]?.items)).toEqual([]);
    expect(scene.warnings).toContainEqual({
      code: 'counter-needs-row-gap',
      path: 'grid.rowGap',
      params: { min: 2.5 },
    });
  });

  it('counts every row when every equals cols', () => {
    const scene = build({ grid: { rows: 10 }, counter: { every: 20 } }, composition);
    expect(texts(scene.pages[0]?.items).map((text) => text.text)).toEqual(
      Array.from({ length: 10 }, (_, row) => String((row + 1) * 20)),
    );
  });

  it('may use the bottom margin, as the 420 on row 21 does', () => {
    const scene = build({ counter: { every: 20 } }, composition);
    const counters = texts(scene.pages[0]?.items);
    expect(counters).toHaveLength(21);
    expect(counters.at(-1)).toMatchObject({ text: '420', y: 278.886 });
    expect(scene.warnings).toEqual([]);
  });

  it('omits a counter that would leave the page, with a warning', () => {
    const scene = build(
      { page: { margins: { top: 20, bottom: 1 } }, grid: { rows: 'auto' }, counter: { every: 20 } },
      composition,
    );
    expect(texts(scene.pages[0]?.items).at(-1)?.text).toBe('420');
    expect(scene.warnings).toContainEqual({
      code: 'counter-outside-page',
      path: 'counter.enabled',
      params: { omitted: 1 },
    });
  });

  it('omits a counter that would cross the ruler, with its own warning', () => {
    const overrides: PresetOverrides = {
      page: { margins: { top: 28.3, bottom: 6, left: 120 } },
      grid: { cols: 3, rows: 21 },
      counter: { every: 3 },
    };
    const withoutRuler = build(overrides, composition);
    const withRuler = build({ ...overrides, ruler: true }, composition);
    const counted = (scene: typeof withRuler) =>
      texts(scene.pages[0]?.items).filter((text) => text.anchor === 'end');
    expect(counted(withoutRuler)).toHaveLength(21);
    expect(counted(withRuler)).toHaveLength(20);
    expect(withRuler.warnings).not.toContainEqual(
      expect.objectContaining({ code: 'counter-outside-page' }),
    );
    expect(withRuler.warnings).toContainEqual({
      code: 'counter-overlaps-ruler',
      path: 'counter.enabled',
      params: { omitted: 1 },
    });
  });

  it('warns when every is not a multiple of cols', () => {
    const scene = build({ grid: { cols: 11 } }, composition);
    expect(scene.warnings).toContainEqual({
      code: 'counter-every-not-multiple-of-cols',
      path: 'counter.every',
      params: { cols: 11 },
    });
  });
});

describe('header', () => {
  const header = (overrides: PresetOverrides['header'], headerLabels?: Record<string, string>) => {
    const config = applyOverrides(DEFAULT_CONFIG, { header: { enabled: true, ...overrides } });
    return layout(config, headerLabels ? { headerLabels } : {}).pages[0]?.items ?? [];
  };

  it('labels fields in Chinese and in the UI language', () => {
    expect(texts(header({ labels: 'both' })).map((text) => text.text)).toEqual([
      '姓名 Name',
      '日期 Date',
      '班级 Class',
    ]);
    expect(texts(header({ labels: 'zh' })).map((text) => text.text)).toEqual([
      '姓名',
      '日期',
      '班级',
    ]);
  });

  it('writes the label once when the UI language is Chinese', () => {
    const chinese = { name: '姓名', date: '日期', class: '班级' };
    expect(texts(header({ labels: 'both' }, chinese)).map((text) => text.text)).toEqual([
      '姓名',
      '日期',
      '班级',
    ]);
  });

  it('takes the UI labels from the caller', () => {
    const labels = { name: 'Nome', date: 'Data', class: 'Turma' };
    expect(texts(header({ labels: 'ui' }, labels)).map((text) => text.text)).toEqual([
      'Nome',
      'Data',
      'Turma',
    ]);
  });

  it('puts the title on the left and the fields with underlines to its right', () => {
    const items = header({ title: 'Lesson 1', fields: ['name'], labels: 'zh' });
    const [title, label] = texts(items);
    expect(title).toMatchObject({ x: 15, y: 23, text: 'Lesson 1', size: 5, anchor: 'start' });
    expect(label).toMatchObject({ x: 75, y: 23, text: '姓名', size: 3.5 });
    const underline = items.find((item): item is LineItem => item.t === 'line' && item.y1 === 23);
    expect(underline).toMatchObject({ x1: 83, x2: 195, style: 'divider' });
  });

  it('moves the grid below the 12 mm band', () => {
    const scene = build({ header: { enabled: true } });
    const outline = scene.pages[0]?.items.find((item) => item.t === 'rect');
    expect(outline).toMatchObject({ y: 27 });
  });
});

describe('check ruler', () => {
  it('draws 50 mm with a tick every 10 mm in the bottom margin', () => {
    const items = build({ ruler: true }).pages[0]?.items ?? [];
    const ruler = items.filter(
      (item): item is LineItem => item.t === 'line' && item.y1 >= 282 && item.y2 >= 282,
    );
    expect(ruler[0]).toEqual({ t: 'line', x1: 15, y1: 289.5, x2: 65, y2: 289.5, style: 'divider' });
    expect(ruler.slice(1).map((tick) => tick.x1)).toEqual([15, 25, 35, 45, 55, 65]);
    expect(texts(items)).toEqual([
      expect.objectContaining({ text: '50 mm', x: 66.5, y: 290.15, anchor: 'start' }),
    ]);
  });

  it('warns when the bottom margin is too small for it', () => {
    const scene = build({ ruler: true, page: { margins: { bottom: 3 } } });
    expect(scene.warnings).toContainEqual({
      code: 'ruler-margin-too-small',
      path: 'page.margins.bottom',
      params: { min: 4 },
    });
  });
});
