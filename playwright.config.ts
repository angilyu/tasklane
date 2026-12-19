import { defineConfig, devices } from '@playwright/test';

const PORT = 5174;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 7_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'e2e',
      testIgnore: /screenshots\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'screenshots',
      testMatch: /screenshots\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
    },
  ],
  webServer: {
    // The production build, backed by an in-memory database seeded with the demo workspace.
    command: `npm run build && node dist-server/index.mjs`,
    url: `http://localhost:${PORT}/healthz`,
    env: { PORT: String(PORT), SEED_DEMO: 'true', ENABLE_TEST_RESET: 'true', PGLITE_DIR: 'memory', DEMO_PASSWORD: 'tasklane-demo' },
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
