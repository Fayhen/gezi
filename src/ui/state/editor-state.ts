import { batch, computed, type ReadonlySignal, type Signal, signal } from '@preact/signals';
import type { SheetConfig } from '../../core/config/schema';
import { type DecodedUrl, decodeConfig, encodeConfig } from '../../core/config/url';
import { type FieldIssue, type ValidationResult, validateConfig } from '../../core/config/validate';
import { type LayoutOptions, layout } from '../../core/layout';
import {
  applyOverrides,
  DEFAULT_PRESET_ID,
  type PresetOverrides,
  resolvePreset,
} from '../../core/presets';
import type { Scene, Warning } from '../../core/scene/types';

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
  counterMode: ReadonlySignal<CounterMode>;
  notice: ReadonlySignal<SheetNotice | undefined>;
  edit: (overrides: PresetOverrides) => void;
  load: (config: SheetConfig, presetId: string, warnings?: readonly Warning[]) => void;
  loadPreset: (presetId: string) => void;
  pickPreset: (presetId: string) => void;
  openLink: (link: DecodedUrl, lastSheet: DecodedUrl | undefined) => void;
  restorePrevious: () => void;
  setTextError: (path: string, hasError: boolean) => void;
};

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
  return result.ok ? layout(result.config, options).summary.cols : undefined;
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

  const validation = computed(() => validateConfig(draft.value));
  let lastValid = draft.value;
  const config = computed(() => {
    const result = validation.value;
    if (result.ok) lastValid = result.config;
    return lastValid;
  });
  const scene = computed(() => layout(config.value, options));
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
  const counterMode = computed(() => counterModeOf(config.value, scene.value.summary.cols));

  function load(next: SheetConfig, id: string, loadWarnings: readonly Warning[] = []) {
    batch(() => {
      presetId.value = id;
      draft.value = next;
      urlWarnings.value = loadWarnings;
      textErrors.value = new Set();
      notice.value = undefined;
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
      replaceSheet({ config: resolvePreset(id), presetId: id }, 'replaced-by-template', previous);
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

function linkedSheet(search: string): DecodedUrl | undefined {
  const query = new URLSearchParams(search);
  return [...query.keys()].length > 0 ? decodeConfig(query) : undefined;
}

export function openInitialSheet(state: EditorState, search: string, stored: string | undefined) {
  const lastSheet = stored ? decodeConfig(stored) : undefined;
  const linked = linkedSheet(search);
  if (linked) state.openLink(linked, lastSheet);
  else if (lastSheet) state.load(lastSheet.config, lastSheet.presetId, lastSheet.warnings);
}

export function warningsAt(warnings: readonly Warning[], path: string): Warning[] {
  return warnings.filter((warning) => warning.path === path);
}
