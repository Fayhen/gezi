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

describe('stroke order data (M6)', () => {
  const INDEX = [
    [0x4f60, 0x4f60],
    [0x597d, 0x597d],
  ];
  const NI = { strokes: ['M 0 0 L 1 1 Z'] };
  const HAO = { strokes: ['M 0 0 L 2 2 Z', 'M 1 1 L 3 3 Z'] };

  function strokeServer() {
    return vi.fn(async (url: string) => {
      if (url.endsWith('index.json')) return new Response(JSON.stringify(INDEX));
      if (url.endsWith(`${encodeURIComponent('你')}.json`)) return new Response(JSON.stringify(NI));
      if (url.endsWith(`${encodeURIComponent('好')}.json`))
        return new Response(JSON.stringify(HAO));
      if (url.endsWith('model-coverage.json')) return coverageResponse();
      return new Response('', { status: 404 });
    });
  }

  function strokeUrls(fetchMock: { mock: { calls: unknown[][] } }): string[] {
    return fetchMock.mock.calls
      .map(([url]) => String(url))
      .filter((url) => url.includes('/strokes/'));
  }

  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());

  it('downloads nothing while stroke order is off', async () => {
    const fetchMock = strokeServer();
    vi.stubGlobal('fetch', fetchMock);
    const { followTraceSources: follow } = await import('@/ui/calligraphy/trace-sources');
    const state = createEditorState();
    const stop = follow(state);
    setTrace(state, { ...DEFAULT_TRACE, text: '你好', pinyin: 'off' });
    await settle();
    expect(strokeUrls(fetchMock)).toEqual([]);
    expect(state.traceSources.value?.strokes).toBeUndefined();
    stop();
  });

  it('fetches only the characters of the sheet, once each, from the site itself', async () => {
    const fetchMock = strokeServer();
    vi.stubGlobal('fetch', fetchMock);
    const { followTraceSources: follow } = await import('@/ui/calligraphy/trace-sources');
    const state = createEditorState();
    const stop = follow(state);
    setTrace(state, { ...DEFAULT_TRACE, text: '你好你齉A', pinyin: 'off', strokeOrder: true });
    await settle();
    const urls = strokeUrls(fetchMock);
    expect(urls.map((url) => decodeURIComponent(url.split('/').at(-1) ?? ''))).toEqual([
      'index.json',
      '你.json',
      '好.json',
    ]);
    expect(urls.every((url) => url.startsWith('/') && !url.startsWith('//'))).toBe(true);
    expect(state.traceSources.value?.strokes).toEqual({ 你: NI.strokes, 好: HAO.strokes });
    expect(state.traceSources.value?.strokeIndex).toEqual(INDEX);
    expect(state.traceSources.value?.unavailableStrokes).toEqual([]);
    stop();
  });

  it('marks every character as unavailable when the index fails, and retries on demand', async () => {
    const network = { offline: true };
    const server = strokeServer();
    const fetchMock = vi.fn(async (url: string) => {
      if (network.offline && url.includes('/strokes/')) throw new TypeError('offline');
      return server(url);
    });
    vi.stubGlobal('fetch', fetchMock);
    const { followTraceSources: follow, retryStrokes } = await import(
      '@/ui/calligraphy/trace-sources'
    );
    const state = createEditorState();
    const stop = follow(state);
    setTrace(state, { ...DEFAULT_TRACE, text: '你好你', pinyin: 'off', strokeOrder: true });
    await settle();
    expect(state.traceSources.value?.unavailableStrokes).toEqual(['你', '好']);
    expect(state.traceSources.value?.strokes).toEqual({});
    network.offline = false;
    retryStrokes();
    await settle();
    expect(state.traceSources.value?.strokes).toEqual({ 你: NI.strokes, 好: HAO.strokes });
    expect(state.traceSources.value?.unavailableStrokes).toEqual([]);
    stop();
  });

  it('reuses a character request that is still in progress', async () => {
    const fetchMock = strokeServer();
    vi.stubGlobal('fetch', fetchMock);
    const { loadStrokes } = await import('@/ui/calligraphy/stroke-data');
    await Promise.all([loadStrokes('你'), loadStrokes('你好')]);
    const files = strokeUrls(fetchMock).map((url) =>
      decodeURIComponent(url.split('/').at(-1) ?? ''),
    );
    expect(files.filter((file) => file === '你.json')).toHaveLength(1);
  });

  it('marks a character that failed to load and tries again when the connection returns', async () => {
    const network = { offline: true };
    const server = strokeServer();
    const fetchMock = vi.fn(async (url: string) => {
      if (network.offline && url.includes(encodeURIComponent('好'))) throw new TypeError('offline');
      return server(url);
    });
    vi.stubGlobal('fetch', fetchMock);
    const connection = new EventTarget();
    vi.stubGlobal('addEventListener', connection.addEventListener.bind(connection));
    vi.stubGlobal('removeEventListener', connection.removeEventListener.bind(connection));
    const { followTraceSources: follow } = await import('@/ui/calligraphy/trace-sources');
    const state = createEditorState();
    const stop = follow(state);
    setTrace(state, { ...DEFAULT_TRACE, text: '你好', pinyin: 'off', strokeOrder: true });
    await settle();
    expect(state.traceSources.value?.strokes).toEqual({ 你: NI.strokes });
    expect(state.traceSources.value?.unavailableStrokes).toEqual(['好']);
    network.offline = false;
    connection.dispatchEvent(new Event('online'));
    await settle();
    expect(state.traceSources.value?.strokes).toEqual({ 你: NI.strokes, 好: HAO.strokes });
    expect(state.traceSources.value?.unavailableStrokes).toEqual([]);
    stop();
  });
});
