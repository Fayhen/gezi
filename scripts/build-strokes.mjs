import { copyFile, mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'data', 'strokes');
const indexFile = join(outDir, 'index.json');
const require = createRequire(import.meta.url);
const packageDir = dirname(require.resolve('hanzi-writer-data/package.json'));

const LICENSE_FILE = 'ARPHICPL.TXT';

function isCharacterFile(file) {
  return file.endsWith('.json') && file !== 'package.json';
}

function toRanges(codePoints) {
  const sorted = [...new Set(codePoints)].sort((a, b) => a - b);
  const ranges = [];
  for (const codePoint of sorted) {
    const last = ranges.at(-1);
    if (last && codePoint === last[1] + 1) last[1] = codePoint;
    else ranges.push([codePoint, codePoint]);
  }
  return ranges;
}

async function isFresh(target, sources) {
  try {
    const built = (await stat(target)).mtimeMs;
    const times = await Promise.all(sources.map(async (source) => (await stat(source)).mtimeMs));
    return times.every((time) => time <= built);
  } catch {
    return false;
  }
}

// A Arphic Public License (§1) permite a cópia literal desde que o ARPHICPL.TXT vá junto;
// converter o formato contaria como modificação (§2), por isso os arquivos não são tocados.
async function copyVerbatim() {
  const files = (await readdir(packageDir)).filter(isCharacterFile);
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  await Promise.all(
    [...files, LICENSE_FILE].map((file) => copyFile(join(packageDir, file), join(outDir, file))),
  );
  const codePoints = files.map((file) => file.slice(0, -'.json'.length).codePointAt(0));
  await writeFile(indexFile, `${JSON.stringify(toRanges(codePoints))}\n`);
  return files.length;
}

const sources = [join(packageDir, 'package.json'), fileURLToPath(import.meta.url)];
if (!(await isFresh(indexFile, sources))) {
  const count = await copyVerbatim();
  console.log(`strokes: ${count} characters copied to public/data/strokes/`);
}
