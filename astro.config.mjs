import preact from '@astrojs/preact';
import { defineConfig } from 'astro/config';
import { workerStubs } from './scripts/worker-stubs.mjs';

export default defineConfig({
  site: 'https://fayhen.github.io',
  base: '/gezi',
  output: 'static',
  trailingSlash: 'always',
  integrations: [preact()],
  vite: {
    worker: { format: 'es', plugins: () => [workerStubs()] },
  },
});
