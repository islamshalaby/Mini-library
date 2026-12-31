import { defineConfig, devices } from '@playwright/test';

const port = 4319;
const baseURL = `http://127.0.0.1:${port}`;

/** Browser tests against the built server; `frontend:test:e2e` builds first. */
export default defineConfig({
  testDir: './test/browser',
  forbidOnly: true,
  reporter: 'list',
  use: { baseURL },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node server/main.ts --mode production',
    url: `${baseURL}/ar`,
    reuseExistingServer: false,
    env: { HOST: '127.0.0.1', PORT: String(port), NODE_ENV: 'production' },
  },
});
