import { batch, computed, type ReadonlySignal, type Signal, signal } from '@preact/signals';

import type { SheetConfig, TraceConfig } from '@/core/config/schema';
import { type DecodedUrl, decodeConfig, encodeConfig } from '@/core/config/url';
import { type FieldIssue, type ValidationResult, validateConfig } from '@/core/config/validate';
import { type LayoutOptions, layoutPaper } from '@/core/layout/paper';
import type { TraceLayoutOptions } from '@/core/layout/trace';
import {
  applyOverrides,
  DEFAULT_PRESET_ID,
  type PresetOverrides,
  resolvePreset,
} from '@/core/presets';
import type { Scene, Warning } from '@/core/scene/types';
import { hasTraceFragment } from '@/ui/trace-fragment';

export type CounterMode = 'every-100' | 'every-row';

type Snapshot = { config: SheetConfig; presetId: string };

export type SheetNotice =
  | { kind: 'replaced-by-template'; previous: Snapshot }
  | { kind: 'replaced-by-link'; previous: Snapshot }
  | { kind: 'restored' };

export const EVERY_100 = 100;

export type EditorState = {
  draft: Signal<SheetConfig>;
  presetId: Signal<string>;
  validation: ReadonlySignal<ValidationResult>;
  config: ReadonlySignal<SheetConfig>;
  scene: ReadonlySignal<Scene>;
  issues: ReadonlySignal<ReadonlyMap<string, FieldIssue>>;
  warnings: ReadonlySignal<readonly Warning[]>;
  urlWarnings: Signal<readonly Warning[]>;
  textErrors: Signal<ReadonlySet<string>>;
  canDownload: ReadonlySignal<boolean>;
  query: ReadonlySignal<string>;
  // Texto da caligrafia na URL (sem o #). Abre com o do link ou da última folha; o runtime do modo
  // (calligraphy/calligraphy-runtime.ts) decodifica e passa a mantê-lo.
  fragment: Signal<string>;
  traceSources: Signal<TraceLayoutOptions | undefined>;
  // Só na primeira carga da fonte modelo, enquanto a prévia mostra a grade sem os caracteres.
  modelFontLoading: Signal<boolean>;
  // O texto que o switch Caracteres desligou volta ao religar, até outra folha ser carregada.
  switchedOffTrace: Signal<TraceConfig | undefined>;
  layoutOptions: ReadonlySignal<LayoutOptions>;
  sheetLayout: Signal<SheetLayout>;
  counterMode: ReadonlySignal<CounterMode>;
  notice: Signal<SheetNotice | undefined>;
  edit: (overrides: PresetOverrides) => void;
  load: (config: SheetConfig, presetId: string, warnings?: readonly Warning[]) => void;
  loadPreset: (presetId: string) => void;
  pickPreset: (presetId: string) => void;
  openLink: (link: DecodedUrl, lastSheet: DecodedUrl | undefined) => void;
  restorePrevious: () => void;
  setTextError: (path: string, hasError: boolean) => void;
};

export type SheetLayout = (config: SheetConfig, options: LayoutOptions) => Scene;

export function counterModeOf(config: SheetConfig, cols: number): CounterMode {
  return cols > 0 && config.counter.every === cols && cols !== EVERY_100
    ? 'every-row'
    : 'every-100';
}

function isPristinePreset(config: SheetConfig, presetId: string): boolean {
  return encodeConfig(config, presetId) === encodeConfig(resolvePreset(presetId), presetId);
}

function sameSheet(a: Snapshot, b: Snapshot): boolean {
  return encodeConfig(a.config, a.presetId) === encodeConfig(b.config, b.presetId);
}

// Só vale oferecer a volta quando a folha anterior tinha ajustes: um modelo intacto se recupera
// clicando nele de novo.
function worthRestoring(previous: Snapshot, next: Snapshot): boolean {
  return !isPristinePreset(previous.config, previous.presetId) && !sameSheet(previous, next);
}

function laidOutCols(config: SheetConfig, options: LayoutOptions): number | undefined {
  const result = validateConfig(config);
  return result.ok ? layoutPaper(result.config, options).summary.cols : undefined;
}

// "A cada linha" guarda every = cols; se as colunas mudarem, o contador acompanha.
function keepEveryRow(
  previous: SheetConfig,
  next: SheetConfig,
  overrides: PresetOverrides,
  options: LayoutOptions,
): SheetConfig {
  if (overrides.counter?.every !== undefined) return next;
  const previousCols = laidOutCols(previous, options);
  if (previousCols === undefined || counterModeOf(previous, previousCols) !== 'every-row')
    return next;
  const cols = laidOutCols(next, options);
  if (cols === undefined || cols === 0 || cols === next.counter.every) return next;
  return applyOverrides(next, { counter: { every: cols } });
}

export function createEditorState(
  options: LayoutOptions = {},
  initialPresetId: string = DEFAULT_PRESET_ID,
): EditorState {
  const draft = signal(resolvePreset(initialPresetId));
  const presetId = signal(initialPresetId);
  const urlWarnings = signal<readonly Warning[]>([]);
  const textErrors = signal<ReadonlySet<string>>(new Set());
  const notice = signal<SheetNotice | undefined>(undefined);
  const traceSources = signal<TraceLayoutOptions | undefined>(undefined);
  const layoutOptions = computed<LayoutOptions>(() =>
    traceSources.value ? { ...options, trace: traceSources.value } : options,
  );

  const validation = computed(() => validateConfig(draft.value));
  let lastValid = draft.value;
  const config = computed(() => {
    const result = validation.value;
    if (result.ok) lastValid = result.config;
    return lastValid;
  });
  // Até o modo caligrafia carregar (calligraphy/calligraphy-runtime.ts), a prévia desenha só o papel.
  const sheetLayout = signal<SheetLayout>(layoutPaper);
  const scene = computed(() => sheetLayout.value(config.value, layoutOptions.value));
  const issues = computed(() => {
    const result = validation.value;
    return new Map(result.ok ? [] : result.issues.map((issue) => [issue.path, issue]));
  });
  const warnings = computed(() => {
    const result = validation.value;
    return [...(result.ok ? result.warnings : []), ...scene.value.warnings];
  });
  const canDownload = computed(() => validation.value.ok && textErrors.value.size === 0);
  const query = computed(() => encodeConfig(config.value, presetId.value));
  const fragment = signal('');
  const switchedOffTrace = signal<TraceConfig | undefined>(undefined);

  const counterMode = computed(() => counterModeOf(config.value, scene.value.summary.cols));

  function load(next: SheetConfig, id: string, loadWarnings: readonly Warning[] = []) {
    batch(() => {
      presetId.value = id;
      draft.value = next;
      urlWarnings.value = loadWarnings;
      textErrors.value = new Set();
      notice.value = undefined;
      switchedOffTrace.value = undefined;
    });
  }

  function replaceSheet(
    next: Snapshot,
    kind: 'replaced-by-template' | 'replaced-by-link',
    previous: Snapshot | undefined,
    loadWarnings: readonly Warning[] = [],
  ) {
    batch(() => {
      load(next.config, next.presetId, loadWarnings);
      if (previous && worthRestoring(previous, next)) notice.value = { kind, previous };
    });
  }

  return {
    draft,
    presetId,
    validation,
    config,
    scene,
    issues,
    warnings,
    urlWarnings,
    textErrors,
    canDownload,
    query,
    fragment,
    traceSources,
    modelFontLoading: signal(false),
    switchedOffTrace,
    layoutOptions,
    sheetLayout,
    counterMode,
    notice,
    edit(overrides) {
      const previous = draft.value;
      batch(() => {
        draft.value = keepEveryRow(
          previous,
          applyOverrides(previous, overrides),
          overrides,
          options,
        );
        notice.value = undefined;
      });
    },
    load,
    loadPreset(id) {
      load(resolvePreset(id), id);
    },
    pickPreset(id) {
      const previous = { config: draft.value, presetId: presetId.value };
      const { trace } = draft.value;
      const paper = resolvePreset(id);
      const next = trace ? { ...paper, trace } : paper;
      replaceSheet({ config: next, presetId: id }, 'replaced-by-template', previous);
    },
    openLink(link, lastSheet) {
      replaceSheet(link, 'replaced-by-link', lastSheet, link.warnings);
    },
    restorePrevious() {
      const current = notice.value;
      if (!current || current.kind === 'restored') return;
      batch(() => {
        load(current.previous.config, current.previous.presetId);
        notice.value = { kind: 'restored' };
      });
    },
    setTextError(path, hasError) {
      const current = textErrors.value;
      if (current.has(path) === hasError) return;
      const next = new Set(current);
      if (hasError) next.add(path);
      else next.delete(path);
      textErrors.value = next;
    },
  };
}

const FRAGMENT_START = '#';

// A última folha guardada é "query#fragmento", como na URL.
export function sheetAddress(query: string, fragment: string): string {
  return fragment ? `${query}${FRAGMENT_START}${fragment}` : query;
}

function splitAddress(address: string): { query: string; fragment: string } {
  const start = address.indexOf(FRAGMENT_START);
  if (start < 0) return { query: address, fragment: '' };
  return { query: address.slice(0, start), fragment: address.slice(start + 1) };
}

function linkedSheet(search: string): DecodedUrl | undefined {
  const query = new URLSearchParams(search);
  // Links antigos ainda trazem o opt-in do modo caligrafia (?labs=calligraphy), que não é uma folha.
  query.delete('labs');
  return [...query.keys()].length > 0 ? decodeConfig(query) : undefined;
}

// O texto do link vale primeiro. Sem ele, o texto guardado volta se a folha aberta é a mesma
// (um recarregamento, ou um clique no link de pular que trocou o fragmento), não num link alheio.
function initialFragment(
  state: EditorState,
  hash: string,
  linked: boolean,
  last: { query: string; fragment: string } | undefined,
): string {
  if (hasTraceFragment(hash)) return hash.replace(/^#/, '');
  if (!last) return '';
  return !linked || state.query.value === last.query ? last.fragment : '';
}

export function openInitialSheet(
  state: EditorState,
  search: string,
  stored: string | undefined,
  hash = '',
) {
  const last = stored ? splitAddress(stored) : undefined;
  const lastSheet = last ? decodeConfig(last.query) : undefined;
  const linked = linkedSheet(search);
  if (linked) state.openLink(linked, lastSheet);
  else if (lastSheet) state.load(lastSheet.config, lastSheet.presetId, lastSheet.warnings);
  state.fragment.value = initialFragment(state, hash, linked !== undefined, last);
}

export function warningsAt(warnings: readonly Warning[], path: string): Warning[] {
  return warnings.filter((warning) => warning.path === path);
}
