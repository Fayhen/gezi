import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

import { serviceWorker } from './integrations/service-worker.mjs';
import { buildInfoDefines } from './scripts/build-info.mjs';
import { workerStubs } from './scripts/worker-stubs.mjs';
import { BASE, SITE } from './site.config.mjs';

export default defineConfig({
  site: SITE,
  base: BASE,
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    preact(),
    sitemap({
      // A raiz só redireciona para o idioma; quem entra no índice são as páginas de cada idioma.
      filter: (page) => page !== `${SITE}${BASE}/`,
      i18n: { defaultLocale: 'en', locales: { en: 'en', 'pt-br': 'pt-BR', zh: 'zh-Hans' } },
    }),
    serviceWorker({ base: `${BASE}/` }),
  ],
  vite: {
    define: buildInfoDefines(),
    // GEZI_SOURCEMAP=1: só para medir o bundle (scripts/measure-island.mjs).
    build: {
      sourcemap: process.env.GEZI_SOURCEMAP === '1',
      // Os cortes Gezi Kai (scripts/build-fonts.mjs) têm menos de 4 KB e iriam como data URI
      // para o CSS que bloqueia toda página; como arquivos, o unicode-range baixa só os usados.
      assetsInlineLimit: (file) => (/\/ui-kai-\d+\.woff2$/.test(file) ? false : undefined),
    },
    worker: { format: 'es', plugins: () => [workerStubs()] },
  },
});
