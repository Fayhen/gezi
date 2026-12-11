import { describe, expect, it } from 'vitest';

import { encodeConfig } from '@/core/config/url';
import { resolvePreset } from '@/core/presets';
import { createEditorState, openInitialSheet } from '@/ui/state/editor-state';
import { defaultPreviewPrefs, editorStorage, type KeyValueStore } from '@/ui/state/storage';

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

describe('replacing the sheet', () => {
  it('offers to undo a template switch that discards edits', () => {
    const state = createEditorState();
    state.edit({ page: { size: 'A5', orientation: 'landscape' }, header: { title: 'Lesson 4' } });
    const edited = state.query.value;

    state.pickPreset('mi-16');
    expect(state.query.value).toBe('v=1&m=mi-16');
    expect(state.notice.value?.kind).toBe('replaced-by-template');

    state.restorePrevious();
    expect(state.query.value).toBe(edited);
    expect(state.config.value.header.title).toBe('Lesson 4');
    expect(state.notice.value).toEqual({ kind: 'restored' });
  });

  it('stays quiet when the previous sheet was an untouched template', () => {
    const state = createEditorState();
    state.pickPreset('mi-16');
    expect(state.notice.value).toBeUndefined();
  });

  it('offers to undo going back to the same template after editing it', () => {
    const state = createEditorState(undefined, 'tian-16');
    state.edit({ grid: { cell: 12 } });
    state.pickPreset('tian-16');
    expect(state.notice.value?.kind).toBe('replaced-by-template');
  });

  it('drops the offer on the next edit', () => {
    const state = createEditorState();
    state.edit({ ruler: true });
    state.pickPreset('mi-16');
    state.edit({ grid: { cell: 18 } });
    expect(state.notice.value).toBeUndefined();
    state.restorePrevious();
    expect(state.query.value).toBe('v=1&m=mi-16&cell=18');
  });

  it('keeps only the sheet before the latest switch', () => {
    const state = createEditorState();
    state.edit({ ruler: true });
    state.pickPreset('mi-16');
    state.pickPreset('fang-12');
    expect(state.notice.value).toBeUndefined();
  });

  it('leaves "restore default" without an undo', () => {
    const state = createEditorState();
    state.edit({ ruler: true });
    state.loadPreset('composition-420-tian');
    expect(state.notice.value).toBeUndefined();
  });
});

describe('initial sheet', () => {
  const editedSheet = 'v=1&m=composition-420-tian&size=A5';

  it('offers the last sheet back when a link replaces it', () => {
    const state = createEditorState();
    openInitialSheet(state, '?m=fang-12', editedSheet);
    expect(state.query.value).toBe('v=1&m=fang-12');
    expect(state.notice.value?.kind).toBe('replaced-by-link');
    state.restorePrevious();
    expect(state.query.value).toBe(editedSheet);
  });

  it('opens the last sheet without a notice when there is no link', () => {
    const state = createEditorState();
    openInitialSheet(state, '', editedSheet);
    expect(state.query.value).toBe(editedSheet);
    expect(state.notice.value).toBeUndefined();
  });

  it('stays quiet when the link holds the same sheet or the last one was untouched', () => {
    const state = createEditorState();
    openInitialSheet(state, `?${editedSheet}`, editedSheet);
    expect(state.notice.value).toBeUndefined();
    openInitialSheet(state, '?m=fang-12', 'v=1&m=tian-16');
    expect(state.notice.value).toBeUndefined();
  });

  it('prefers the link, then the last sheet, then the default', () => {
    const stored = encodeConfig(resolvePreset('tian-16'), 'tian-16');
    const fromLink = createEditorState();
    openInitialSheet(fromLink, '?v=1&m=composition-420-tian&cell=12', stored);
    expect(fromLink.config.value.grid.cell).toBe(12);
    const fromStorage = createEditorState();
    openInitialSheet(fromStorage, '', stored);
    expect(fromStorage.presetId.value).toBe('tian-16');
    const fresh = createEditorState();
    openInitialSheet(fresh, '', undefined);
    expect(fresh.query.value).toBe('v=1&m=composition-420-tian');
  });

  it('reports bad fields from the link without breaking', () => {
    const state = createEditorState();
    openInitialSheet(state, '?v=1&cell=99', undefined);
    expect(state.config.value.grid.cell).toBe(9);
    expect(state.urlWarnings.value).toContainEqual(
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

  it('hides the preview rulers by default in the drawer layout, unless already saved', () => {
    const drawer = defaultPreviewPrefs({ drawerLayout: true });
    expect(drawer).toEqual({ rulers: false, unit: 'mm' });
    expect(defaultPreviewPrefs({ drawerLayout: false })).toEqual({ rulers: true, unit: 'mm' });
    const storage = editorStorage(memory());
    expect(storage.previewPrefs(drawer)).toEqual({ rulers: false, unit: 'mm' });
    storage.savePreviewPrefs({ rulers: true, unit: 'in' });
    expect(storage.previewPrefs(drawer)).toEqual({ rulers: true, unit: 'in' });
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
