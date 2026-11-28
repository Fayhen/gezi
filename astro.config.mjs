import preact from '@astrojs/preact';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://fayhen.github.io',
  base: '/gezi',
  output: 'static',
  trailingSlash: 'always',
  integrations: [preact()],
});
