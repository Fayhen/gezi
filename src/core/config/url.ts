import { DEFAULT_PRESET_ID, findPreset, resolvePreset } from '@/core/presets';
import type { Warning } from '@/core/scene/types';

import { DEFAULT_TRACE } from './defaults';
import { CURRENT_VERSION } from './migrate';
import { type SheetConfig, type TraceConfig, traceSchema } from './schema';
import { validateConfig } from './validate';

type Codec = {
  encode: (value: unknown) => string;
  decode: (raw: string) => unknown;
};

const INVALID = Symbol('invalid');

const numberCodec: Codec = {
  encode: (value) => String(value),
  decode: (raw) => (raw.trim() === '' ? INVALID : Number(raw)),
};

const countCodec: Codec = {
  encode: (value) => String(value),
  decode: (raw) => (raw === 'auto' ? raw : numberCodec.decode(raw)),
};

const textCodec: Codec = { encode: (value) => String(value), decode: (raw) => raw };

const BOOLEAN_FLAGS = new Map([
  ['1', true],
  ['0', false],
]);

const booleanCodec: Codec = {
  encode: (value) => (value ? '1' : '0'),
  decode: (raw) => BOOLEAN_FLAGS.get(raw) ?? INVALID,
};

const colorCodec: Codec = {
  encode: (value) => String(value).slice(1),
  decode: (raw) => `#${raw}`,
};

const listCodec: Codec = {
  encode: (value) => (value as string[]).join(','),
  decode: (raw) => (raw === '' ? [] : raw.split(',')),
};

const OVERRIDE_SEPARATOR = ',';
const INDEX_SEPARATOR = ':';

const overridesCodec: Codec = {
  encode: (value) =>
    Object.entries(value as Record<string, string>)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([index, reading]) => `${index}${INDEX_SEPARATOR}${reading}`)
      .join(OVERRIDE_SEPARATOR),
  decode: (raw) => {
    if (raw === '') return {};
    const pairs = raw.split(OVERRIDE_SEPARATOR).map((pair) => pair.split(INDEX_SEPARATOR));
    if (pairs.some((pair) => pair.length !== 2)) return INVALID;
    return Object.fromEntries(pairs);
  },
};

type Field = { key: string; path: readonly string[]; codec: Codec };

const field = (key: string, path: string, codec: Codec): Field => ({
  key,
  path: path.split('.'),
  codec,
});

export const URL_FIELDS: readonly Field[] = [
  field('size', 'page.size', textCodec),
  field('orient', 'page.orientation', textCodec),
  field('mt', 'page.margins.top', numberCodec),
  field('mr', 'page.margins.right', numberCodec),
  field('mb', 'page.margins.bottom', numberCodec),
  field('ml', 'page.margins.left', numberCodec),
  field('g', 'grid.kind', textCodec),
  field('cell', 'grid.cell', numberCodec),
  field('cols', 'grid.cols', countCodec),
  field('rows', 'grid.rows', countCodec),
  field('cgap', 'grid.colGap', numberCodec),
  field('rgap', 'grid.rowGap', numberCodec),
  field('fit', 'grid.fit', textCodec),
  field('valign', 'grid.vAlign', textCodec),
  field('inner', 'grid.innerRatio', numberCodec),
  field('py', 'pinyin.enabled', booleanCodec),
  field('pyh', 'pinyin.height', numberCodec),
  field('pyg', 'pinyin.gapToGrid', numberCodec),
  field('oc', 'style.outline.color', colorCodec),
  field('ow', 'style.outline.width', numberCodec),
  field('dc', 'style.divider.color', colorCodec),
  field('dw', 'style.divider.width', numberCodec),
  field('gc', 'style.guide.color', colorCodec),
  field('gw', 'style.guide.width', numberCodec),
  field('gp', 'style.guide.pattern', textCodec),
  field('gd', 'style.guide.dashTarget', numberCodec),
  field('pc', 'style.pinyinLine.color', colorCodec),
  field('pw', 'style.pinyinLine.width', numberCodec),
  field('hd', 'header.enabled', booleanCodec),
  field('hf', 'header.fields', listCodec),
  field('ht', 'header.title', textCodec),
  field('hl', 'header.labels', textCodec),
  field('ct', 'counter.enabled', booleanCodec),
  field('ce', 'counter.every', numberCodec),
  field('ruler', 'ruler', booleanCodec),
  field('pages', 'pages', numberCodec),
];

const TEXT_KEY = 't';

// O texto da caligrafia vai no fragmento (#), que o navegador nunca manda ao servidor.
export const TRACE_FIELDS: readonly Field[] = [
  field('rpc', 'rowsPerChar', numberCodec),
  field('tc', 'traceCopies', numberCodec),
  field('to', 'traceOpacity', numberCodec),
  field('tp', 'pinyin', textCodec),
  field('po', 'pinyinOverrides', overridesCodec),
  field('dd', 'dedupe', booleanCodec),
];

function readPath(source: unknown, path: readonly string[]): unknown {
  return path.reduce<unknown>(
    (node, key) => (node as Record<string, unknown> | undefined)?.[key],
    source,
  );
}

function writePath<T>(target: T, path: readonly string[], value: unknown): T {
  const copy = structuredClone(target);
  const parentPath = path.slice(0, -1);
  const parent = readPath(copy, parentPath) as Record<string, unknown>;
  const last = path.at(-1);
  if (last !== undefined) parent[last] = value;
  return copy;
}

function sameValue(a: unknown, b: unknown): boolean {
  return Object.is(a, b) || JSON.stringify(a) === JSON.stringify(b);
}

export function encodeConfig(config: SheetConfig, presetId: string = DEFAULT_PRESET_ID): string {
  const base = resolvePreset(presetId);
  const params = new URLSearchParams({ v: String(CURRENT_VERSION), m: presetId });
  for (const { key, path, codec } of URL_FIELDS) {
    const value = readPath(config, path);
    if (!sameValue(value, readPath(base, path))) params.set(key, codec.encode(value));
  }
  return params.toString();
}

export type DecodedUrl = { config: SheetConfig; presetId: string; warnings: Warning[] };

function checkVersion(params: URLSearchParams, warnings: Warning[]): void {
  const version = params.get('v');
  if (version !== null && version !== String(CURRENT_VERSION)) {
    warnings.push({ code: 'url-invalid-field', path: 'v' });
  }
}

function presetFromUrl(params: URLSearchParams, warnings: Warning[]): string {
  const requestedPreset = params.get('m');
  if (requestedPreset === null) return DEFAULT_PRESET_ID;
  if (findPreset(requestedPreset)) return requestedPreset;
  warnings.push({ code: 'url-unknown-preset', path: 'm', params: { preset: requestedPreset } });
  return DEFAULT_PRESET_ID;
}

function applyField(
  config: SheetConfig,
  { path, codec }: Field,
  raw: string,
): SheetConfig | undefined {
  const value = codec.decode(raw);
  if (value === INVALID) return undefined;
  const candidate = writePath(config, path, value);
  return validateConfig(candidate).ok ? candidate : undefined;
}

export function encodeTrace(trace: TraceConfig | undefined): string {
  if (!trace) return '';
  const params = new URLSearchParams({ [TEXT_KEY]: trace.text });
  for (const { key, path, codec } of TRACE_FIELDS) {
    const value = readPath(trace, path);
    if (!sameValue(value, readPath(DEFAULT_TRACE, path))) params.set(key, codec.encode(value));
  }
  return params.toString();
}

function traceField(trace: TraceConfig, { path, codec }: Field, raw: string) {
  const value = codec.decode(raw);
  if (value === INVALID) return undefined;
  const candidate = writePath(trace, path, value);
  return traceSchema.safeParse(candidate).success ? candidate : undefined;
}

export type DecodedTrace = { trace: TraceConfig | undefined; warnings: Warning[] };

export function decodeTrace(fragment: string): DecodedTrace {
  const params = new URLSearchParams(fragment.replace(/^#/, ''));
  const text = params.get(TEXT_KEY);
  if (text === null) return { trace: undefined, warnings: [] };
  const warnings: Warning[] = [];
  let trace: TraceConfig = structuredClone(DEFAULT_TRACE);
  const withText = traceField(trace, field(TEXT_KEY, 'text', textCodec), text);
  if (withText) trace = withText;
  else warnings.push({ code: 'url-invalid-field', path: 'trace.text' });
  for (const traceUrlField of TRACE_FIELDS) {
    const raw = params.get(traceUrlField.key);
    if (raw === null) continue;
    const candidate = traceField(trace, traceUrlField, raw);
    if (candidate) trace = candidate;
    else
      warnings.push({ code: 'url-invalid-field', path: `trace.${traceUrlField.path.join('.')}` });
  }
  return { trace, warnings };
}

export function decodeConfig(query: string | URLSearchParams, fragment = ''): DecodedUrl {
  const params = typeof query === 'string' ? new URLSearchParams(query) : query;
  const warnings: Warning[] = [];
  checkVersion(params, warnings);
  const presetId = presetFromUrl(params, warnings);

  let config = resolvePreset(presetId);
  for (const urlField of URL_FIELDS) {
    const raw = params.get(urlField.key);
    if (raw === null) continue;
    const candidate = applyField(config, urlField, raw);
    if (candidate) {
      config = candidate;
    } else {
      warnings.push({ code: 'url-invalid-field', path: urlField.path.join('.') });
    }
  }
  const decodedTrace = decodeTrace(fragment);
  if (decodedTrace.trace) config = { ...config, trace: decodedTrace.trace };
  return { config, presetId, warnings: [...warnings, ...decodedTrace.warnings] };
}
