import { effect } from '@preact/signals';
import { useEffect } from 'preact/hooks';

import previewCjkCss from '@/styles/preview-cjk.css?url';
import type { EditorState } from '@/ui/state/editor-state';
import { loadStylesheet } from '@/ui/stylesheet';

// O CSS da Noto Sans SC tem 101 @font-face (50 KB gzip): só entra quando a folha tem cabeçalho.
// Roda de novo a cada edição: se o CSS falhou, o próximo pedido tenta outra vez.
export function followHeaderFont(state: EditorState): () => void {
  return effect(() => {
    if (state.draft.value.header.enabled) loadStylesheet(previewCjkCss).catch(() => undefined);
  });
}

export function useHeaderFont(state: EditorState): void {
  useEffect(() => followHeaderFont(state), [state]);
}
