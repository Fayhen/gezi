import preact from '@astrojs/preact';
import { defineConfig } from 'astro/config';
import { workerStubs } from './scripts/worker-stubs.mjs';
import { BASE, SITE } from './site.config.mjs';

export default defineConfig({
  site: SITE,
  base: BASE,
  output: 'static',
  trailingSlash: 'always',
  integrations: [preact()],
  vite: {
    worker: { format: 'es', plugins: () => [workerStubs()] },
  },
});
