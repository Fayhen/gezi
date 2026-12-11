import { batch, computed, effect, signal } from '@preact/signals';

import type { TraceConfig } from '@/core/config/schema';
import type { CodePointRange } from '@/core/trace/coverage';
import type { Polyphone, readingsOf } from '@/pinyin/pinyin-readings';
import type { EditorState } from '@/ui/state/editor-state';

import { type LoadedStrokes, loadStrokes } from './stroke-data';

type ReadingsOf = typeof readingsOf;
type TextReadings = { text: string; readings: ReturnType<ReadingsOf>['readings'] };

let readingsModule: Promise<ReadingsOf> | undefined;
let coverageTable: Promise<CodePointRange[]> | undefined;

type TextPolyphones = { text: string; polyphones: readonly Polyphone[] };

// Os caracteres com mais de uma leitura, para o seletor de leituras, com o texto de onde vieram:
// enquanto o pinyin-pro não responde pelo texto novo, os índices são os do texto anterior.
export const textPolyphones = signal<TextPolyphones>({ text: '', polyphones: [] });

// Uma falha (offline antes do cache, rede instável) não fica guardada: a próxima edição tenta de novo.
function retryable<T>(load: () => Promise<T>, forget: () => void): Promise<T> {
  const loading = load();
  loading.catch(forget);
  return loading;
}

async function fetchCoverage(): Promise<CodePointRange[]> {
  const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
  const response = await fetch(`${base}fonts/model-coverage.json`);
  if (!response.ok) throw new Error(`model-coverage.json: ${response.status}`);
  return (await response.json()) as CodePointRange[];
}

function loadCoverage(): Promise<CodePointRange[]> {
  coverageTable ??= retryable(fetchCoverage, () => {
    coverageTable = undefined;
  });
  return coverageTable;
}

// O pinyin-pro (142 KB gzip) só baixa quando a folha tem caracteres e o pinyin automático.
function loadReadings(): Promise<ReadingsOf> {
  readingsModule ??= retryable(
    () => import('@/pinyin/pinyin-readings').then((module) => module.readingsOf),
    () => {
      readingsModule = undefined;
    },
  );
  return readingsModule;
}

function followCoverage(state: EditorState, coverage: { value: CodePointRange[] | undefined }) {
  const text = computed(() => state.config.value.trace?.text);
  return effect(() => {
    if (text.value === undefined || coverage.value) return;
    loadCoverage().then(
      (table) => {
        coverage.value = table;
      },
      () => undefined,
    );
  });
}

function followReadings(state: EditorState, read: { value: TextReadings | undefined }) {
  const text = computed(() => {
    const trace = state.config.value.trace;
    return trace?.pinyin === 'auto' ? trace.text : undefined;
  });
  return effect(() => {
    const current = text.value;
    if (current === undefined) {
      textPolyphones.value = { text: '', polyphones: [] };
      return;
    }
    let cancelled = false;
    loadReadings().then(
      (readingsOf) => {
        if (cancelled) return;
        const result = readingsOf(current);
        batch(() => {
          read.value = { text: current, readings: result.readings };
          textPolyphones.value = { text: current, polyphones: result.polyphones };
        });
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  });
}

type TextStrokes = LoadedStrokes & { text: string };

// A ordem dos traços só baixa dados com o switch ligado. Sem rede, os caracteres que faltam ficam
// como indisponíveis e voltam a ser pedidos na próxima edição ou quando a conexão voltar.
const strokeAttempts = signal(0);

// "Tentar de novo" no aviso de offline e a volta da conexão pedem os dados de novo.
export function retryStrokes(): void {
  strokeAttempts.value += 1;
}

function followStrokes(state: EditorState, drawn: { value: TextStrokes | undefined }) {
  // Opcional: os testes de unidade rodam no Node, sem window.
  globalThis.addEventListener?.('online', retryStrokes);
  const text = computed(() => {
    const trace = state.config.value.trace;
    return trace?.strokeOrder ? trace.text : undefined;
  });
  const stop = effect(() => {
    const current = text.value;
    // Lido só para o efeito rodar de novo a cada nova tentativa.
    strokeAttempts.value;
    if (current === undefined) return;
    let cancelled = false;
    loadStrokes(current).then(
      (result) => {
        if (!cancelled) drawn.value = { ...result, text: current };
      },
      () => {
        if (!cancelled) drawn.value = undefined;
      },
    );
    return () => {
      cancelled = true;
    };
  });
  return () => {
    globalThis.removeEventListener?.('online', retryStrokes);
    stop();
  };
}

function strokeSources(trace: TraceConfig, drawn: TextStrokes | undefined) {
  if (!trace.strokeOrder || !drawn) return {};
  return {
    strokes: drawn.strokes,
    strokeIndex: drawn.index,
    unavailableStrokes: drawn.text === trace.text ? drawn.unavailable : undefined,
  };
}

// As leituras chegam depois do texto: só valem para o texto de onde vieram, senão o pinyin
// sairia deslocado por um instante.
export function followTraceSources(state: EditorState): () => void {
  const coverage = signal<CodePointRange[] | undefined>(undefined);
  const read = signal<TextReadings | undefined>(undefined);
  const drawn = signal<TextStrokes | undefined>(undefined);
  const stopCoverage = followCoverage(state, coverage);
  const stopReadings = followReadings(state, read);
  const stopStrokes = followStrokes(state, drawn);
  const stopSources = effect(() => {
    const trace = state.config.value.trace;
    if (!trace) {
      state.traceSources.value = undefined;
      return;
    }
    const readings = read.value?.text === trace.text ? read.value.readings : undefined;
    state.traceSources.value = {
      readings,
      coverage: coverage.value,
      ...strokeSources(trace, drawn.value),
    };
  });
  return () => {
    stopCoverage();
    stopReadings();
    stopStrokes();
    stopSources();
  };
}
