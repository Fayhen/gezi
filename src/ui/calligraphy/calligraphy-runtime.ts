import { batch, effect } from '@preact/signals';

import type { TraceConfig } from '@/core/config/schema';
import { decodeTrace, encodeTrace } from '@/core/config/trace-url';
import { layout } from '@/core/layout';
import modelKaiCss from '@/styles/generated/model-kai.css?url';
import type { EditorState } from '@/ui/state/editor-state';
import { loadStylesheet } from '@/ui/stylesheet';

import { followTraceSources } from './trace-sources';

let fontRequested = false;

// As 134 fatias da LXGW WenKai só entram com o modo caligrafia; o navegador baixa só as que
// cobrem os caracteres desenhados (unicode-range).
function loadModelFont(): void {
  if (fontRequested) return;
  fontRequested = true;
  loadStylesheet(modelKaiCss);
}

// O merge profundo de edit() juntaria as chaves de pinyinOverrides; o trace troca inteiro.
export function setTrace(state: EditorState, trace: TraceConfig | undefined): void {
  const { trace: _previous, ...paper } = state.draft.value;
  batch(() => {
    state.draft.value = trace ? { ...paper, trace } : paper;
    state.notice.value = undefined;
  });
}

function openFragment(state: EditorState): void {
  const { trace, warnings } = decodeTrace(state.fragment.value);
  if (!trace) return;
  batch(() => {
    state.draft.value = { ...state.draft.value, trace };
    state.urlWarnings.value = [...state.urlWarnings.value, ...warnings];
  });
}

// Carregado por import() só com o opt-in: o layout dos caracteres, a fonte modelo e o pinyin
// ficam fora da ilha do editor.
export function startCalligraphy(state: EditorState): () => void {
  openFragment(state);
  state.sheetLayout.value = layout;
  const stopFragment = effect(() => {
    state.fragment.value = encodeTrace(state.config.value.trace);
  });
  const stopFont = effect(() => {
    if (state.draft.value.trace) loadModelFont();
  });
  const stopSources = followTraceSources(state);
  return () => {
    stopFragment();
    stopFont();
    stopSources();
  };
}
