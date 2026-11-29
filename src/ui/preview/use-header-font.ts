import { effect } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import type { EditorState } from '../state/editor-state';

let requested = false;

function loadHeaderFont(): void {
  if (requested) return;
  requested = true;
  void import('../../styles/preview-cjk.css');
}

// O CSS da Noto Sans SC tem 101 @font-face (32 KB gzip): só entra quando a folha tem cabeçalho.
export function useHeaderFont(state: EditorState): void {
  useEffect(
    () =>
      effect(() => {
        if (state.draft.value.header.enabled) loadHeaderFont();
      }),
    [state],
  );
}
