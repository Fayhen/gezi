import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const CACHE_PREFIX = 'gezi-';
const RUNTIME = fileURLToPath(new URL('./sw-runtime.js', import.meta.url));
const STROKES_PACKAGE = fileURLToPath(
  new URL('../node_modules/hanzi-writer-data/package.json', import.meta.url),
);

// Os dados de traços só mudam com a versão do pacote (cópia literal, M6): o cache deles leva a
// versão no nome e sobrevive aos deploys, para a ordem dos traços continuar offline.
async function strokesCacheName() {
  const { version } = JSON.parse(await readFile(STROKES_PACKAGE, 'utf8'));
  return `${CACHE_PREFIX}strokes-${version}`;
}

// O editor completo, para funcionar offline depois da primeira visita. Fontes de outros alfabetos,
// fatias CJK, PDFs prontos e páginas de modelo entram no cache só quando usados.
const PRECACHE_PATTERNS = [
  /^(en|pt-br|zh)\/index\.html$/,
  /^index\.html$/,
  /^_astro\/.*\.(js|css)$/,
  /^_astro\/(source-sans-3-latin(-ext)?-\d+-normal|ui-kai)\.[^/]+\.woff2$/,
  /^fonts\/(base\.json|ui-[^/]+\.ttf)$/,
  /^(favicon\.svg|manifest\.webmanifest|icons\/[^/]+\.png)$/,
];

// O pinyin-pro (326 KB), o CSS da fonte modelo e o CSS da fonte do cabeçalho (120 KB) entram no
// cache só quando usados, pela estratégia de cache em tempo de execução; quem nunca usa não baixa
// nada. O chunk do modo caligrafia (calligraphy-section) é pré-carregado: desde que o modo saiu do
// opt-in ?labs=calligraphy, o editor o baixa em toda visita.
const ON_DEMAND = /^_astro\/(pinyin-[^/]+|model-kai\.[^/]+|preview-cjk\.[^/]+)\.(js|css)$/;

async function filesUnder(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) =>
      entry.isDirectory() ? filesUnder(join(dir, entry.name)) : [join(dir, entry.name)],
    ),
  );
  return nested.flat();
}

function urlFor(base, file) {
  return `${base}${file.replace(/(^|\/)index\.html$/, '$1')}`;
}

export function serviceWorker({ base }) {
  return {
    name: 'gezi-service-worker',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const files = (await filesUnder(root))
          .map((file) => relative(root, file).split(sep).join('/'))
          .filter((file) => PRECACHE_PATTERNS.some((pattern) => pattern.test(file)))
          .filter((file) => !ON_DEMAND.test(file))
          .sort();
        const runtime = await readFile(RUNTIME, 'utf8');
        const hash = createHash('sha256').update(runtime);
        for (const file of files) hash.update(file).update(await readFile(join(root, file)));
        const constants = {
          CACHE_NAME: `${CACHE_PREFIX}${hash.digest('hex').slice(0, 12)}`,
          CACHE_PREFIX,
          STROKES_CACHE: await strokesCacheName(),
          STROKES_PATH: `${base}data/strokes/`,
          PRECACHE: files.map((file) => urlFor(base, file)),
          FALLBACK: base,
        };
        const header = Object.entries(constants)
          .map(([name, value]) => `const ${name} = ${JSON.stringify(value)};`)
          .join('\n');
        await writeFile(join(root, 'sw.js'), `${header}\n\n${runtime}`);
        logger.info(`sw.js: ${files.length} files precached, cache ${constants.CACHE_NAME}`);
      },
    },
  };
}
