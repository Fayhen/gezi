import type { Warning } from '@/core/scene/types';

import { DEFAULT_TRACE } from './defaults';
import { type TraceConfig, traceSchema } from './schema';
import {
  booleanCodec,
  type Codec,
  type DecodedUrl,
  decodeConfig,
  type Field,
  field,
  INVALID,
  numberCodec,
  readPath,
  sameValue,
  textCodec,
  writePath,
} from './url';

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

const TEXT_KEY = 't';

// O texto da caligrafia vai no fragmento (#), que o navegador nunca manda ao servidor.
export const TRACE_FIELDS: readonly Field[] = [
  field('rpc', 'rowsPerChar', numberCodec),
  field('tc', 'traceCopies', numberCodec),
  field('to', 'traceOpacity', numberCodec),
  field('tp', 'pinyin', textCodec),
  field('po', 'pinyinOverrides', overridesCodec),
  field('dd', 'dedupe', booleanCodec),
  field('so', 'strokeOrder', booleanCodec),
];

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

// A folha inteira de um link: a query com o papel e o fragmento com o texto da caligrafia.
export function decodeSheet(query: string, fragment: string): DecodedUrl {
  const decoded = decodeConfig(query);
  const { trace, warnings } = decodeTrace(fragment);
  const config = trace ? { ...decoded.config, trace } : decoded.config;
  return { ...decoded, config, warnings: [...decoded.warnings, ...warnings] };
}
