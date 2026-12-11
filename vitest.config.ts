import { defineConfig } from 'vitest/config';

import { buildInfoDefines } from './scripts/build-info.mjs';
import { BASE, SITE } from './site.config.mjs';

export default defineConfig({
  base: `${BASE}/`,
  resolve: { tsconfigPaths: true },
  define: { 'import.meta.env.SITE': JSON.stringify(SITE), ...buildInfoDefines() },
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/golden/**/*.test.ts'],
    environment: 'node',
  },
});
