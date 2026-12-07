import { batch, computed, effect, signal } from '@preact/signals';

import type { CodePointRange } from '@/core/trace/coverage';
import type { Polyphone } from '@/pinyin/pinyin-readings';
import type { EditorState } from '@/ui/state/editor-state';

type Sources = {
  readingsOf: typeof import('@/pinyin/pinyin-readings').readingsOf;
  coverage: CodePointRange[] | undefined;
};

let sources: Promise<Sources> | undefined;

// Os caracteres com mais de uma leitura no texto atual, para o seletor de leituras.
export const polyphones = signal<readonly Polyphone[]>([]);

async function fetchCoverage(): Promise<CodePointRange[] | undefined> {
  const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
  try {
    const response = await fetch(`${base}fonts/model-coverage.json`);
    return response.ok ? ((await response.json()) as CodePointRange[]) : undefined;
  } catch {
    return undefined;
  }
}

// O pinyin-pro (142 KB gzip) e a tabela de cobertura só baixam quando a folha tem caracteres.
function loadSources(): Promise<Sources> {
  sources ??= Promise.all([import('@/pinyin/pinyin-readings'), fetchCoverage()]).then(
    ([{ readingsOf }, coverage]) => ({ readingsOf, coverage }),
  );
  return sources;
}

function clearSources(state: EditorState): void {
  batch(() => {
    state.traceSources.value = undefined;
    polyphones.value = [];
  });
}

export function followTraceSources(state: EditorState): () => void {
  const text = computed(() => state.config.value.trace?.text);
  return effect(() => {
    const current = text.value;
    if (current === undefined) {
      clearSources(state);
      return;
    }
    let cancelled = false;
    void loadSources().then(({ readingsOf, coverage }) => {
      if (cancelled) return;
      const read = readingsOf(current);
      batch(() => {
        state.traceSources.value = { readings: read.readings, coverage };
        polyphones.value = read.polyphones;
      });
    });
    return () => {
      cancelled = true;
    };
  });
}
