import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  testMatch: ['deadline-corrections.spec.ts','workspace-qa.spec.ts'],
  workers: 1,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://127.0.0.1:3215',
    ...(process.env.QA_CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.QA_CHROMIUM_PATH } } : {}),
  },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js --config vite.qa.config.ts',
    url: 'http://127.0.0.1:3215',
    reuseExistingServer: false,
    timeout: 120000,
  },
});
