import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const ASSETS = join(import.meta.dirname, '..', 'dist', '_astro');

// Orçamentos medidos no M3 com folga de ~5%; subir só com motivo no commit.
const BUDGETS = [
  { name: 'PDF worker', pattern: /^pdf\.worker-.*\.js$/, raw: 660_000, gzip: 215_000 },
];

const files = await readdir(ASSETS);
let failed = false;
for (const budget of BUDGETS) {
  const matches = files.filter((file) => budget.pattern.test(file));
  if (matches.length !== 1) {
    console.error(`${budget.name}: expected one file, found ${matches.length}`);
    failed = true;
    continue;
  }
  const bytes = await readFile(join(ASSETS, matches[0]));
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
