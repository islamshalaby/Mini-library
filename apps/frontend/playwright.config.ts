import { defineConfig, devices } from '@playwright/test';

const port = 4319;
const baseURL = `http://127.0.0.1:${port}`;
const storiesPort = 4320;
const storiesURL = `http://127.0.0.1:${storiesPort}`;
/** The second build, with the pages that fail on purpose. */
const failuresPort = 4321;

/**
 * Browser tests against the built server, the build with the failing pages and
 * the built stories; `frontend:test:e2e` builds all three first.
 */
export default defineConfig({
  testDir: './test/browser',
  forbidOnly: true,
  reporter: 'list',
  projects: [
    {
      name: 'chromium',
      testIgnore: 'stories/**',
      use: { ...devices['Desktop Chrome'], baseURL },
    },
    {
      name: 'stories',
      testMatch: 'stories/**/*.spec.ts',
      use: { ...devices['Desktop Chrome'], baseURL: storiesURL },
    },
  ],
  webServer: [
    {
      command: 'node server/main.ts --mode production',
      url: `${baseURL}/ar`,
      reuseExistingServer: false,
      env: { HOST: '127.0.0.1', PORT: String(port), NODE_ENV: 'production' },
    },
    {
      command: 'node test/test-routes-server.ts',
      url: `http://127.0.0.1:${failuresPort}/ar`,
      reuseExistingServer: false,
      env: { PORT: String(failuresPort), NODE_ENV: 'production' },
    },
    {
      command:
        'pnpm exec vite preview --config .storybook/vite.config.ts ' +
        `--outDir storybook-static --host 127.0.0.1 --port ${storiesPort} --strictPort`,
      url: `${storiesURL}/iframe.html`,
      reuseExistingServer: false,
    },
  ],
});
