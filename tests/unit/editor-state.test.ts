import { describe, expect, it } from 'vitest';
import { encodeConfig } from '../../src/core/config/url';
import { resolvePreset } from '../../src/core/presets';
import { createEditorState, initialSheet } from '../../src/ui/state/editor-state';
import { editorStorage, type KeyValueStore } from '../../src/ui/state/storage';

describe('editor state', () => {
  it('starts on the reference sheet', () => {
    const state = createEditorState();
    expect(state.scene.value.summary).toMatchObject({ cols: 20, rows: 21, cell: 9 });
    expect(state.query.value).toBe('v=1&m=composition-420-tian');
    expect(state.canDownload.value).toBe(true);
  });

  it('keeps the last valid sheet while a field is out of range', () => {
    const state = createEditorState();
    state.edit({ grid: { cell: 45 } });
    expect(state.issues.value.get('grid.cell')).toMatchObject({
      code: 'too-big',
      params: { max: 30 },
    });
    expect(state.config.value.grid.cell).toBe(9);
    expect(state.canDownload.value).toBe(false);
    state.edit({ grid: { cell: 12 } });
    expect(state.config.value.grid.cell).toBe(12);
    expect(state.issues.value.size).toBe(0);
    expect(state.query.value).toBe('v=1&m=composition-420-tian&cell=12');
  });

  it('blocks the download while a field holds text that is not a number', () => {
    const state = createEditorState();
    state.setTextError('grid.cell', true);
    expect(state.canDownload.value).toBe(false);
    state.setTextError('grid.cell', false);
    expect(state.canDownload.value).toBe(true);
  });

  it('collects margin warnings with the scene warnings', () => {
    const state = createEditorState();
    state.edit({ page: { margins: { top: 3 } } });
    expect(state.warnings.value).toContainEqual({
      code: 'margin-may-clip',
      path: 'page.margins.top',
      params: { min: 5 },
    });
  });

  it('keeps "every row" counting when the columns change', () => {
    const state = createEditorState();
    state.edit({ counter: { every: 20 } });
    expect(state.counterMode.value).toBe('every-row');
    state.edit({ grid: { cell: 10 } });
    expect(state.scene.value.summary.cols).toBe(18);
    expect(state.config.value.counter.every).toBe(18);
    expect(state.counterMode.value).toBe('every-row');
  });

  it('loads a preset and forgets errors from the previous sheet', () => {
    const state = createEditorState();
    state.setTextError('grid.cell', true);
    state.loadPreset('tian-16');
    expect(state.scene.value.summary).toMatchObject({ cols: 11, rows: 15 });
    expect(state.canDownload.value).toBe(true);
    expect(state.query.value).toBe('v=1&m=tian-16');
  });
});

describe('initial sheet', () => {
  it('prefers the link, then the last sheet, then the default', () => {
    const stored = encodeConfig(resolvePreset('tian-16'), 'tian-16');
    expect(initialSheet('?v=1&m=composition-420-tian&cell=12', stored)?.config.grid.cell).toBe(12);
    expect(initialSheet('', stored)?.presetId).toBe('tian-16');
    expect(initialSheet('', undefined)).toBeUndefined();
  });

  it('reports bad fields from the link without breaking', () => {
    const decoded = initialSheet('?v=1&cell=99', undefined);
    expect(decoded?.config.grid.cell).toBe(9);
    expect(decoded?.warnings).toContainEqual(
      expect.objectContaining({ code: 'url-invalid-field' }),
    );
  });
});

describe('storage', () => {
  const memory = (): KeyValueStore & { data: Map<string, string> } => {
    const data = new Map<string, string>();
    return {
      data,
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => void data.set(key, value),
      removeItem: (key) => void data.delete(key),
    };
  };

  it('keeps the last sheet, templates and preview preferences', () => {
    const storage = editorStorage(memory());
    expect(storage.available).toBe(true);
    storage.saveSheet('v=1&m=tian-16');
    expect(storage.lastSheet()).toBe('v=1&m=tian-16');
    storage.forgetSheet();
    expect(storage.lastSheet()).toBeUndefined();
    expect(storage.saveTemplates([{ name: 'Class 3', query: 'v=1&m=tian-16' }])).toBe(true);
    expect(storage.templates()).toEqual([{ name: 'Class 3', query: 'v=1&m=tian-16' }]);
    expect(storage.previewPrefs()).toEqual({ rulers: true, unit: 'mm' });
    storage.savePreviewPrefs({ rulers: false, unit: 'in' });
    expect(storage.previewPrefs()).toEqual({ rulers: false, unit: 'in' });
  });

  it('survives a storage that throws or holds garbage', () => {
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
      removeItem: () => {
        throw new Error('denied');
      },
    };
    const storage = editorStorage(broken);
    expect(storage.available).toBe(false);
    expect(storage.lastSheet()).toBeUndefined();
    expect(storage.templates()).toEqual([]);
    expect(storage.saveTemplates([])).toBe(false);
    storage.forgetSheet();

    const garbage = memory();
    garbage.data.set('gezi.templates', '{not json');
    garbage.data.set('gezi.preview', '{"unit":"cm"}');
    expect(editorStorage(garbage).templates()).toEqual([]);
    expect(editorStorage(garbage).previewPrefs()).toEqual({ rulers: true, unit: 'mm' });
    expect(editorStorage(undefined).available).toBe(false);
  });
});
