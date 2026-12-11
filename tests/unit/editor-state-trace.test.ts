import { describe, expect, it, vi } from 'vitest';

import { DEFAULT_TRACE } from '@/core/config/defaults';
import { layout } from '@/core/layout';
import { DEFAULT_PRESET_ID } from '@/core/presets';
import { withText } from '@/core/trace/overrides';
import { setTrace, startCalligraphy } from '@/ui/calligraphy/calligraphy-runtime';
import { createEditorState, openInitialSheet, sheetAddress } from '@/ui/state/editor-state';
import { loadStylesheet } from '@/ui/stylesheet';

import { overlayTexts } from '../support/trace';

vi.mock('@/ui/stylesheet', () => ({ loadStylesheet: vi.fn(() => Promise.resolve()) }));

const NIHAO = { ...DEFAULT_TRACE, text: '你好世界' };

describe('editor state with calligraphy', () => {
  it('writes the text in the fragment, never in the query, once calligraphy runs', () => {
    const state = createEditorState();
    const stop = startCalligraphy(state);
    expect(loadStylesheet).not.toHaveBeenCalled();
    setTrace(state, NIHAO);
    const requested = new Set(vi.mocked(loadStylesheet).mock.calls.map(([href]) => href));
    expect(requested.size).toBe(1);
    expect(state.query.value).toBe('v=1&m=composition-420-tian');
    expect(state.fragment.value).toBe(new URLSearchParams({ t: '你好世界' }).toString());
    setTrace(state, undefined);
    expect(state.fragment.value).toBe('');
    expect(state.draft.value.trace).toBeUndefined();
    stop();
  });

  it('replaces corrections instead of merging them', () => {
    const state = createEditorState();
    setTrace(state, { ...NIHAO, pinyinOverrides: { 1: 'hào', 2: 'shi' } });
    setTrace(state, { ...NIHAO, pinyinOverrides: { 1: 'hǎo' } });
    expect(state.draft.value.trace?.pinyinOverrides).toEqual({ 1: 'hǎo' });
  });

  it('moves corrections along when the text is edited', () => {
    const state = createEditorState();
    setTrace(state, { ...DEFAULT_TRACE, text: '着行', pinyinOverrides: { 1: 'háng' } });
    const trace = state.draft.value.trace;
    if (trace) setTrace(state, withText(trace, '睡着行'));
    expect(state.draft.value.trace).toMatchObject({
      text: '睡着行',
      pinyinOverrides: { 2: 'háng' },
    });
  });

  it('keeps the text when another template is picked, and undo brings both back', () => {
    const state = createEditorState();
    state.edit({ grid: { cell: 12 } });
    setTrace(state, NIHAO);
    state.pickPreset('tian-16');
    expect(state.draft.value.trace).toEqual(NIHAO);
    expect(state.draft.value.grid.cell).toBe(16);
    state.restorePrevious();
    expect(state.draft.value).toMatchObject({ grid: { cell: 12 }, trace: NIHAO });
  });

  it('asks for the model font again on the next text edit', () => {
    const state = createEditorState();
    const stop = startCalligraphy(state);
    setTrace(state, NIHAO);
    const before = vi.mocked(loadStylesheet).mock.calls.length;
    setTrace(state, { ...NIHAO, text: '你好' });
    expect(vi.mocked(loadStylesheet).mock.calls.length).toBeGreaterThan(before);
    stop();
  });

  it('drops the text on restore default', () => {
    const state = createEditorState();
    setTrace(state, NIHAO);
    state.loadPreset(DEFAULT_PRESET_ID);
    expect(state.draft.value.trace).toBeUndefined();
  });

  it('forgets the text turned off by the switch when another sheet loads', () => {
    const state = createEditorState();
    state.switchedOffTrace.value = NIHAO;
    state.edit({ grid: { cell: 18 } });
    expect(state.switchedOffTrace.value).toBe(NIHAO);
    state.loadPreset(DEFAULT_PRESET_ID);
    expect(state.switchedOffTrace.value).toBeUndefined();
  });

  it('draws only the paper until the calligraphy layout is loaded', () => {
    const state = createEditorState();
    setTrace(state, NIHAO);
    expect(state.scene.value.pages[0]?.overlay).toBeUndefined();
    state.sheetLayout.value = layout;
    expect(state.scene.value.pages[0]?.overlay?.length).toBeGreaterThan(0);
  });

  it('lays out with the readings and coverage once they arrive', () => {
    const state = createEditorState();
    state.sheetLayout.value = layout;
    state.edit({ pinyin: { enabled: true } });
    setTrace(state, NIHAO);
    const pinyinOf = () =>
      overlayTexts(state.scene.value.pages[0]?.overlay)
        .filter((item) => item.font === 'ui')
        .map((i) => i.text);
    expect(pinyinOf()).toEqual([]);
    state.traceSources.value = { readings: ['nǐ', 'hǎo', 'shì', 'jiè'] };
    expect(pinyinOf()).toEqual(['nǐ', 'hǎo', 'shì', 'jiè']);
    expect(state.layoutOptions.value.trace?.readings).toHaveLength(4);
  });

  it('keeps the text of a link for calligraphy to open', () => {
    const state = createEditorState();
    openInitialSheet(state, '?labs=calligraphy', undefined, '#t=%E4%BD%A0');
    expect(state.fragment.value).toBe('t=%E4%BD%A0');
    expect(state.draft.value.trace).toBeUndefined();
    const stop = startCalligraphy(state);
    expect(state.draft.value.trace?.text).toBe('你');
    expect(state.fragment.value).toBe('t=%E4%BD%A0');
    stop();
  });

  it('reopens the last sheet with its text', () => {
    const stored = sheetAddress('v=1&m=tian-16', 't=%E5%A5%BD&tc=0');
    const state = createEditorState();
    openInitialSheet(state, '', stored);
    expect(state.presetId.value).toBe('tian-16');
    startCalligraphy(state)();
    expect(state.draft.value.trace).toMatchObject({ text: '好', traceCopies: 0 });
  });

  it('keeps the stored text on a reload, even after the skip link replaced the fragment', () => {
    const stored = sheetAddress('v=1&m=tian-16', 't=%E5%A5%BD');
    for (const hash of ['', '#gz-panel']) {
      const state = createEditorState();
      openInitialSheet(state, '?v=1&m=tian-16', stored, hash);
      expect(state.fragment.value, hash).toBe('t=%E5%A5%BD');
    }
  });

  it('prefers the text of the link to the stored one', () => {
    const stored = sheetAddress('v=1&m=tian-16', 't=%E5%A5%BD');
    const state = createEditorState();
    openInitialSheet(state, '?v=1&m=tian-16', stored, '#t=%E4%BD%A0');
    expect(state.fragment.value).toBe('t=%E4%BD%A0');
  });

  it('does not carry the last text into a link that has none', () => {
    const stored = sheetAddress('v=1&m=tian-16', 't=%E5%A5%BD');
    const state = createEditorState();
    openInitialSheet(state, '?v=1&m=mi-16', stored, '#gz-main');
    expect(state.fragment.value).toBe('');
  });
});
