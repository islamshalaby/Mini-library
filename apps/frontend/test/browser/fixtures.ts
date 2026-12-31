import { expect, test as base, type Page } from '@playwright/test';

interface ConsoleGuard {
  /** Names the one console error Chromium logs for a deliberate 404 page. */
  expectNotFound(path: string): void;
  /** The same for a page that fails on purpose with status 500. */
  expectServerError(url: string): void;
}

/** Fails any test whose page logs an error that the test did not name. */
export const test = base.extend<{ consoleGuard: ConsoleGuard }>({
  consoleGuard: [
    async ({ page, baseURL }, provide) => {
      const errors: string[] = [];
      const expected: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') {
          errors.push(`${message.text()} @ ${message.location().url}`);
        }
      });
      page.on('pageerror', (error) => errors.push(String(error)));

      const failedLoad =
        'Failed to load resource: the server responded with a status of ';
      await provide({
        expectNotFound(path) {
          expected.push(`${failedLoad}404 (Not Found) @ ${baseURL}${path}`);
        },
        expectServerError(url) {
          expected.push(`${failedLoad}500 (Internal Server Error) @ ${url}`);
        },
      });

      expect(errors).toEqual(expected);
    },
    { auto: true },
  ],
});

/**
 * Waits until React has attached to the server-rendered page. There is no
 * public signal for this, so it looks for React's own element marker.
 */
export async function waitForHydration(page: Page): Promise<void> {
  await page.waitForFunction(
    "Object.keys(document.querySelector('main') ?? {}).some((key) => key.startsWith('__reactFiber'))",
  );
}

export { expect };
