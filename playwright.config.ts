import { defineConfig, devices } from '@playwright/test';

const port = 4321;

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: `http://localhost:${port}/gezi/`,
    // Com o service worker ativo, page.route deixa de ver as requisições; só o teste offline o liga.
    serviceWorkers: 'block',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // --ignore-lock: sob agentes de IA, o astro preview vai para segundo plano e o Playwright o perde.
    command: `pnpm build && pnpm preview --port ${port} --ignore-lock`,
    url: `http://localhost:${port}/gezi/`,
    // Nunca reaproveitar: um preview esquecido serve um dist antigo e os testes passam no código errado.
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
