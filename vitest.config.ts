import { defineConfig } from 'vitest/config';
import { BASE, SITE } from './site.config.mjs';

export default defineConfig({
  base: `${BASE}/`,
  define: { 'import.meta.env.SITE': JSON.stringify(SITE) },
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/golden/**/*.test.ts'],
    environment: 'node',
  },
});
