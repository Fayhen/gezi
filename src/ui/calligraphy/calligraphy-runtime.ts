import { batch, computed, effect } from '@preact/signals';

import type { TraceConfig } from '@/core/config/schema';
import { decodeTrace, encodeTrace } from '@/core/config/trace-url';
import { layout } from '@/core/layout';
import { MODEL_FONT_FAMILY } from '@/render/stroke';
import modelKaiCss from '@/styles/generated/model-kai.css?url';
import type { EditorState } from '@/ui/state/editor-state';
import { loadStylesheet } from '@/ui/stylesheet';

import { followTraceSources } from './trace-sources';

// As 134 fatias da LXGW WenKai só entram com o modo caligrafia; o navegador baixa só as que
// cobrem os caracteres desenhados (unicode-range).
function loadModelFont(): Promise<void> {
  return loadStylesheet(modelKaiCss);
}

const FONT_PROBE = `16px ${MODEL_FONT_FAMILY}`;

async function waitForGlyphs(state: EditorState, characters: string): Promise<void> {
  await loadModelFont();
  if (document.fonts.check(FONT_PROBE, characters)) return;
  state.modelFontLoading.value = true;
  try {
    await document.fonts.load(FONT_PROBE, characters);
  } finally {
    state.modelFontLoading.value = false;
  }
}

// O aviso de carregamento vale só para a primeira vez: depois as fatias vêm do cache e uma fatia
// nova aparece rápido demais para valer um aviso.
function followModelFont(state: EditorState): () => void {
  const text = computed(() => state.draft.value.trace?.text);
  const characters = computed(() =>
    text.value === undefined ? undefined : state.scene.value.summary.characters,
  );
  // Roda de novo a cada edição do texto: se o CSS falhou, o próximo pedido tenta outra vez.
  const stopCss = effect(() => {
    if (text.value !== undefined) loadModelFont().catch(() => undefined);
  });
  const stopFirstLoad = effect(function firstLoad(this: { dispose: () => void }) {
    const drawn = characters.value;
    if (!drawn) return;
    this.dispose();
    waitForGlyphs(state, drawn).catch(() => undefined);
  });
  return () => {
    stopCss();
    stopFirstLoad();
  };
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
  const stopFont = followModelFont(state);
  const stopSources = followTraceSources(state);
  return () => {
    stopFragment();
    stopFont();
    stopSources();
  };
}
