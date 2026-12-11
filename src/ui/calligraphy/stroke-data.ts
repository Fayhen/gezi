import { type CodePointRange, coversCodePoint } from '@/core/trace/coverage';
import { hanCharacters } from '@/core/trace/han';

// Os dados de traços (Arphic Public License) ficam em public/data/strokes/, um arquivo por
// caractere: só os caracteres da folha são baixados, do próprio site, e o service worker os guarda.
const STROKES_DIR = 'data/strokes/';

export type LoadedStrokes = {
  index: CodePointRange[] | undefined;
  strokes: Record<string, readonly string[]>;
  unavailable: string[];
};

type StrokeFile = { strokes: string[] };

const loaded = new Map<string, Promise<readonly string[]>>();
let indexTable: Promise<CodePointRange[]> | undefined;

function strokesUrl(file: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
  return `${base}${STROKES_DIR}${file}`;
}

async function fetchJson<T>(file: string): Promise<T> {
  const response = await fetch(strokesUrl(file));
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  return (await response.json()) as T;
}

// Uma falha (offline antes do primeiro uso) não fica guardada: o próximo pedido tenta de novo.
function loadIndex(): Promise<CodePointRange[]> {
  indexTable ??= fetchJson<CodePointRange[]>('index.json');
  indexTable.catch(() => {
    indexTable = undefined;
  });
  return indexTable;
}

// Guarda o pedido, não só o resultado: digitar rápido reaproveita o que ainda está baixando.
function loadCharacter(char: string): Promise<readonly string[]> {
  const known = loaded.get(char);
  if (known) return known;
  const loading = fetchJson<StrokeFile>(`${encodeURIComponent(char)}.json`).then(
    ({ strokes }) => strokes,
  );
  loaded.set(char, loading);
  loading.catch(() => loaded.delete(char));
  return loading;
}

// Sem o índice (offline no primeiro uso), todos os caracteres da folha contam como
// indisponíveis: o painel mostra o erro com "Tentar de novo" em vez de não mostrar nada.
export async function loadStrokes(text: string): Promise<LoadedStrokes> {
  const distinct = [...new Set(hanCharacters(text))];
  const index = await loadIndex().catch(() => undefined);
  if (!index) return { index, strokes: {}, unavailable: distinct };
  const chars = distinct.filter((char) => coversCodePoint(index, char.codePointAt(0) ?? 0));
  const results = await Promise.allSettled(chars.map(loadCharacter));
  const strokes: Record<string, readonly string[]> = {};
  const unavailable: string[] = [];
  results.forEach((result, position) => {
    const char = chars[position] ?? '';
    if (result.status === 'fulfilled') strokes[char] = result.value;
    else unavailable.push(char);
  });
  return { index, strokes, unavailable };
}
