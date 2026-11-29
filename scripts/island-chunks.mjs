import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const STATIC_IMPORT = /(?:^|[;\s}])import\s*(?:[\w${},*\s]+from\s*)?["']\.\/([^"']+\.js)["']/g;

// A ilha do editor: o chunk do Editor e tudo o que ele importa estaticamente.
export async function islandChunks(assetsDir) {
  const files = await readdir(assetsDir);
  const entry = files.find((file) => /^Editor\.[^.]+\.js$/.test(file));
  if (!entry) throw new Error('Editor chunk not found: build first');
  const seen = new Set();
  const queue = [entry];
  while (queue.length > 0) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    const code = await readFile(join(assetsDir, file), 'utf8');
    for (const [, imported] of code.matchAll(STATIC_IMPORT)) queue.push(imported);
  }
  return [...seen];
}
