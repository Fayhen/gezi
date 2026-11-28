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
  edit: (overrides: PresetOverrides) => void;
  load: (config: SheetConfig, presetId: string, warnings?: readonly Warning[]) => void;
  loadPreset: (presetId: string) => void;
  setTextError: (path: string, hasError: boolean) => void;
};

export function counterModeOf(config: SheetConfig, cols: number): CounterMode {
  return cols > 0 && config.counter.every === cols && cols !== EVERY_100
    ? 'every-row'
    : 'every-100';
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
    edit(overrides) {
      const previous = draft.value;
      draft.value = keepEveryRow(previous, applyOverrides(previous, overrides), overrides, options);
    },
    load,
    loadPreset(id) {
      load(resolvePreset(id), id);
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

export function initialSheet(search: string, stored: string | undefined): DecodedUrl | undefined {
  const query = new URLSearchParams(search);
  if ([...query.keys()].length > 0) return decodeConfig(query);
  if (stored) return decodeConfig(stored);
  return undefined;
}

export function warningsAt(warnings: readonly Warning[], path: string): Warning[] {
  return warnings.filter((warning) => warning.path === path);
}
