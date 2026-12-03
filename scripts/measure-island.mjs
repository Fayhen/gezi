// Mede a ilha do editor (o chunk do Editor e os imports estáticos dele) e atribui os bytes a
// cada pacote pelo sourcemap. Uso: GEZI_SOURCEMAP=1 pnpm build && node scripts/measure-island.mjs
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { islandChunks } from './island-chunks.mjs';

const ASTRO_DIR = join(import.meta.dirname, '..', 'dist', '_astro');

function packageOf(source) {
  const match = source.match(
    /node_modules\/(?:\.pnpm\/[^/]+\/node_modules\/)?((?:@[^/]+\/)?[^/]+)/,
  );
  return match ? match[1] : 'src';
}

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function decodeVlq(segment) {
  const values = [];
  let value = 0;
  let shift = 0;
  for (const char of segment) {
    const digit = BASE64.indexOf(char);
    value += (digit & 31) << shift;
    if (digit & 32) {
      shift += 5;
    } else {
      values.push(value & 1 ? -(value >>> 1) : value >>> 1);
      value = 0;
      shift = 0;
    }
  }
  return values;
}

// Cada segmento do sourcemap vale do começo dele até o próximo segmento da mesma linha.
function* segments(map, lines) {
  let source = 0;
  for (const [lineIndex, line] of map.mappings.split(';').entries()) {
    let column = 0;
    const parsed = line
      .split(',')
      .filter(Boolean)
      .map((text) => {
        const [columnDelta, sourceDelta] = decodeVlq(text);
        column += columnDelta;
        if (sourceDelta !== undefined) source += sourceDelta;
        return { column, source: sourceDelta === undefined ? undefined : source };
      });
    for (const [index, entry] of parsed.entries()) {
      const end = parsed[index + 1]?.column ?? lines[lineIndex]?.length ?? entry.column;
      yield {
        source: entry.source === undefined ? undefined : map.sources[entry.source],
        bytes: end - entry.column,
      };
    }
  }
}

async function attribute(file, totals) {
  const code = await readFile(join(ASTRO_DIR, file), 'utf8');
  const map = JSON.parse(await readFile(join(ASTRO_DIR, `${file}.map`), 'utf8'));
  for (const { source, bytes } of segments(map, code.split('\n'))) {
    const key = source ? packageOf(source) : 'unmapped';
    totals.set(key, (totals.get(key) ?? 0) + Math.max(0, bytes));
  }
  return code;
}

const chunks = await islandChunks(ASTRO_DIR);
const totals = new Map();
let all = '';
for (const chunk of chunks) all += await attribute(chunk, totals);
const kb = (bytes) => `${(bytes / 1000).toFixed(1)} KB`;
console.log(
  `island: ${chunks.length} chunks, ${kb(all.length)} (${kb(gzipSync(all).length)} gzip)`,
);
for (const [name, bytes] of [...totals].sort((a, b) => b[1] - a[1])) {
  console.log(
    `  ${name.padEnd(24)} ${kb(bytes).padStart(9)}  ${((100 * bytes) / all.length).toFixed(0)}%`,
  );
}
