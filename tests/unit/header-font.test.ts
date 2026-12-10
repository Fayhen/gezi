import { afterEach, describe, expect, it, vi } from 'vitest';

import { followHeaderFont } from '@/ui/preview/use-header-font';
import { createEditorState } from '@/ui/state/editor-state';
import { loadStylesheet } from '@/ui/stylesheet';

vi.mock('@/ui/stylesheet', () => ({ loadStylesheet: vi.fn(() => Promise.resolve()) }));

afterEach(() => vi.mocked(loadStylesheet).mockClear());

describe('header font', () => {
  it('links the Noto Sans SC stylesheet only once the sheet has a header', () => {
    const state = createEditorState();
    state.edit({ header: { enabled: false } });
    const stop = followHeaderFont(state);
    expect(loadStylesheet).not.toHaveBeenCalled();

    state.edit({ header: { enabled: true } });
    expect(loadStylesheet).toHaveBeenCalledOnce();
    stop();
  });

  it('asks again after a failed load on the next edit', async () => {
    vi.mocked(loadStylesheet).mockRejectedValueOnce(new Error('offline'));
    const state = createEditorState();
    state.edit({ header: { enabled: true } });
    const stop = followHeaderFont(state);
    await Promise.resolve();

    state.edit({ header: { title: 'Lesson 4' } });
    expect(loadStylesheet).toHaveBeenCalledTimes(2);
    stop();
  });
});
