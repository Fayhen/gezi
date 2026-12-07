import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { islandChunks } from './island-chunks.mjs';

const ASSETS = join(import.meta.dirname, '..', 'dist', '_astro');

async function single(pattern) {
  const matches = (await readdir(ASSETS)).filter((file) => pattern.test(file));
  if (matches.length !== 1)
    throw new Error(`expected one file for ${pattern}, found ${matches.length}`);
  return matches;
}

// Orçamentos com folga de ~5% sobre a medida; subir só com motivo no commit.
// Worker medido no M3 (626 KB); ilha do editor medida no M4 com zod/mini (106 KB, 36 KB gzip).
// Ilha subiu para 118 KB / 40 KB gzip na issue #30: o limite de aninhamento e complexidade dividiu
// componentes em funções menores (114 KB, 38,8 KB gzip), sem recurso novo.
// Ilha subiu para 121 KB / 41 KB gzip na issue #32: o modo caligrafia carrega por import(), mas o
// opt-in, o carregador do runtime e a validação do trace ficam na ilha (117,3 KB, 40,05 KB gzip).
const BUDGETS = [
  { name: 'PDF worker', files: () => single(/^pdf\.worker-.*\.js$/), raw: 660_000, gzip: 215_000 },
  { name: 'Editor island', files: () => islandChunks(ASSETS), raw: 121_000, gzip: 41_000 },
];

let failed = false;
for (const budget of BUDGETS) {
  const files = await budget.files();
  const bytes = Buffer.concat(await Promise.all(files.map((file) => readFile(join(ASSETS, file)))));
  const gzip = gzipSync(bytes).length;
  const ok = bytes.length <= budget.raw && gzip <= budget.gzip;
  failed ||= !ok;
  console.log(
    `${ok ? 'ok  ' : 'FAIL'} ${budget.name}: ${kb(bytes.length)} (budget ${kb(budget.raw)}), ` +
      `gzip ${kb(gzip)} (budget ${kb(budget.gzip)})`,
  );
}
process.exitCode = failed ? 1 : 0;

function kb(bytes) {
  return `${(bytes / 1000).toFixed(1)} KB`;
}
