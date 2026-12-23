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
// Gzip subiu para 42 KB no PR 2 da issue #32: a interface do modo fica no chunk preguiçoso, mas o
// import() dele, o aviso de carregamento na prévia, ajuda e aviso no Stepper e as exportações entre
// chunks ficam na ilha (119,8 KB, 41,3 KB gzip; a main estava em 118,4 KB, 40,5 KB gzip).
// Subiu para 123 KB / 42,5 KB gzip na issue #63: setas, contagem e miniaturas das outras páginas
// (122,7 KB, 42,2 KB gzip; a main estava em 120,7 KB, 41,7 KB gzip). Carregá-las por import() só
// com 2 páginas ou mais deixou a ilha em 121,6 KB / 41,6 KB: também passava do limite, por um
// chunk de 0,85 KB gzip e um carregador a mais.
// Bruto subiu para 124 KB na revisão do #67: a página selecionada passou para o modelo do editor,
// com o limite gravado de volta (123,0 KB, 42,3 KB gzip). O limite de 123 KB tinha só 0,3 KB de folga.
const BUDGETS = [
  { name: 'PDF worker', files: () => single(/^pdf\.worker-.*\.js$/), raw: 660_000, gzip: 215_000 },
  { name: 'Editor island', files: () => islandChunks(ASSETS), raw: 124_000, gzip: 42_500 },
  // Chunks do modo caligrafia, carregados por import() (issue #32). Medidos no M5 sem a seção:
  // runtime 5,8 KB (2,7 KB gzip); pinyin-pro 287,7 KB (141,3 KB gzip). Runtime subiu para 6,3 KB
  // (2,8 KB gzip) na revisão do #33. No PR 2, runtime e seção Caracteres viraram um chunk só,
  // calligraphy-section (16,7 KB, 6,3 KB gzip). Subiu para 18,5 KB / 6,9 KB gzip na issue #42: limites
  // dos steppers lidos da grade, aviso e rótulo de "ir ao máximo" (17,6 KB, 6,6 KB gzip; a main
  // estava em 17,1 KB, 6,4 KB gzip). Subiu para 22,5 KB / 8,4 KB gzip no M6: layout dos quadros
  // da ordem dos traços, conversão dos paths do hanzi-writer-data para mm e o carregador por
  // caractere (21,4 KB, 8,0 KB gzip; a main estava em 17,3 KB). Os dados ficam fora, em
  // public/data/strokes/. Subiu para 26,5 KB / 9,6 KB gzip com o design do M6: contorno, número e
  // máscara dos quadros, o switch com a amostra e os cinco avisos com ação (25,1 KB, 9,1 KB gzip).
  // Subiu para 27,5 KB / 9,9 KB gzip na issue #64: o botão "Preencher a página" (27,0 KB, 9,6 KB
  // gzip; a main estava em 26,4 KB, 9,5 KB gzip).
  {
    name: 'Calligraphy mode',
    files: () => single(/^calligraphy-section\..*\.js$/),
    raw: 27_500,
    gzip: 9_900,
  },
  {
    name: 'Pinyin readings',
    files: () => single(/^pinyin-readings\..*\.js$/),
    raw: 302_000,
    gzip: 148_500,
  },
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
