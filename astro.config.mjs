import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import { serviceWorker } from './integrations/service-worker.mjs';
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
    worker: { format: 'es', plugins: () => [workerStubs()] },
  },
});
