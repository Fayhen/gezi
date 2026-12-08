import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEFAULT_TRACE } from '@/core/config/defaults';
import { readingsOf } from '@/pinyin/pinyin-readings';
import { setTrace } from '@/ui/calligraphy/calligraphy-runtime';
import { followTraceSources, textPolyphones } from '@/ui/calligraphy/trace-sources';
import { createEditorState } from '@/ui/state/editor-state';

vi.mock('@/ui/stylesheet', () => ({ loadStylesheet: vi.fn() }));
vi.mock('@/pinyin/pinyin-readings', () => ({
  readingsOf: vi.fn((text: string) => ({
    readings: [...text].map((char) => `r${char}`),
    polyphones: [],
  })),
}));

const COVERAGE = [[0x4e00, 0x9fff]];
const coverageResponse = () => new Response(JSON.stringify(COVERAGE));

async function settle(): Promise<void> {
  for (let round = 0; round < 5; round++) await new Promise((resolve) => setTimeout(resolve));
}

describe('calligraphy sources (pinyin readings and model font coverage)', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.mocked(readingsOf).mockClear();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('tries the coverage table again on the next edit after a failed request', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockResolvedValue(coverageResponse());
    vi.stubGlobal('fetch', fetchMock);
    const { followTraceSources: follow } = await import('@/ui/calligraphy/trace-sources');
    const state = createEditorState();
    const stop = follow(state);
    setTrace(state, { ...DEFAULT_TRACE, text: '你' });
    await settle();
    expect(state.traceSources.value?.coverage).toBeUndefined();
    setTrace(state, { ...DEFAULT_TRACE, text: '你好' });
    await settle();
    expect(state.traceSources.value?.coverage).toEqual(COVERAGE);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    stop();
  });

  it('does not load pinyin-pro while pinyin is off', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(coverageResponse()));
    const state = createEditorState();
    const stop = followTraceSources(state);
    setTrace(state, { ...DEFAULT_TRACE, text: '你好', pinyin: 'off' });
    await settle();
    expect(readingsOf).not.toHaveBeenCalled();
    expect(state.traceSources.value).toEqual({ readings: undefined, coverage: COVERAGE });
    stop();
  });

  it('never pairs readings with a text other than their own', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(coverageResponse()));
    const state = createEditorState();
    const stop = followTraceSources(state);
    setTrace(state, { ...DEFAULT_TRACE, text: '你好' });
    await settle();
    expect(state.traceSources.value?.readings).toEqual(['r你', 'r好']);
    setTrace(state, { ...DEFAULT_TRACE, text: '好你' });
    expect(state.traceSources.value?.readings).toBeUndefined();
    await settle();
    expect(state.traceSources.value?.readings).toEqual(['r好', 'r你']);
    stop();
  });

  it('tags the polyphones with the text they came from, so a stale list is never written', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(coverageResponse()));
    const state = createEditorState();
    const stop = followTraceSources(state);
    setTrace(state, { ...DEFAULT_TRACE, text: '你好' });
    await settle();
    expect(textPolyphones.value.text).toBe('你好');
    setTrace(state, { ...DEFAULT_TRACE, text: '你好世' });
    expect(textPolyphones.value.text).toBe('你好');
    await settle();
    expect(textPolyphones.value.text).toBe('你好世');
    setTrace(state, { ...DEFAULT_TRACE, text: '你好', pinyin: 'off' });
    expect(textPolyphones.value).toEqual({ text: '', polyphones: [] });
    stop();
  });
});
