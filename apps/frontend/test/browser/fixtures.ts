import { expect, test as base, type Page } from '@playwright/test';

interface ConsoleGuard {
  /** Names the one console error Chromium logs for a deliberate 404 page. */
  expectNotFound(path: string): void;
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

      await provide({
        expectNotFound(path) {
          expected.push(
            'Failed to load resource: the server responded with a status of ' +
              `404 (Not Found) @ ${baseURL}${path}`,
          );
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
