import type { Page, Route } from '@playwright/test';

import { expect, test, waitForHydration, watchPolicy } from './fixtures.ts';

/** The build with the pages for the checks, served the same way. */
const testBuildURL = 'http://127.0.0.1:4321';

const languages = [
  { language: 'ar', other: 'en', otherName: 'English' },
  { language: 'en', other: 'ar', otherName: 'العربية' },
] as const;

const lang = (page: Page) => page.locator('html');

for (const { language, other, otherName } of languages) {
  test.describe(`the content policy in ${language}`, () => {
    test('lets the home and missing pages work, before and after the switch', async ({
      page,
      consoleGuard,
    }) => {
      const blocked = await watchPolicy(page);
      consoleGuard.expectNotFound(`/${language}/nothing`);
      consoleGuard.expectNotFound(`/${other}/nothing`);

      for (const path of ['', '/nothing']) {
        await page.goto(`/${language}${path}`);
        await waitForHydration(page);
        expect(await blocked()).toEqual([]);

        await page.getByRole('link', { name: otherName }).click();
        await expect(page).toHaveURL(new RegExp(`/${other}${path}$`));
        await waitForHydration(page);
        await expect(lang(page)).toHaveAttribute('lang', other);
        expect(await blocked()).toEqual([]);
      }
    });

    for (const kind of ['loader', 'render']) {
      test(`lets the ${kind} error page work`, async ({
        page,
        consoleGuard,
      }) => {
        const blocked = await watchPolicy(page);
        const failure = `${testBuildURL}/${language}/__test__/failure/${kind}`;
        consoleGuard.expectServerError(failure);

        await page.goto(failure);
        await waitForHydration(page);
        expect(await blocked()).toEqual([]);
      });
    }

    // Its own context: React logs the failure it recovers from.
    test('lets a page that fails after it started recover', async ({
      browser,
    }) => {
      const context = await browser.newContext({ baseURL: testBuildURL });
      const page = await context.newPage();
      const blocked = await watchPolicy(page);

      await page.goto(`/${language}/__test__/failure/late`);
      await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(
        'Failure check',
      );
      await waitForHydration(page);

      expect(await blocked()).toEqual([]);
      await context.close();
    });

    test('lets the dialog open, hold the focus and give it back', async ({
      page,
    }) => {
      const blocked = await watchPolicy(page);
      await page.goto(`${testBuildURL}/${language}/__test__/policy`);
      await waitForHydration(page);

      const trigger = page.getByRole('button', { name: 'Open the dialog' });
      await trigger.focus();
      await page.keyboard.press('Enter');

      const dialog = page.getByRole('alertdialog');
      const cancel = dialog.getByRole('button', { name: 'Cancel' });
      const confirm = dialog.getByRole('button', { name: 'Confirm' });
      await expect(cancel).toBeFocused();
      // The added style element hides the scroll bar, so it was let through.
      await expect(dialog.getByTestId('viewport')).toHaveCSS(
        'scrollbar-width',
        'none',
      );

      // Round the dialog and back, never to the page behind it.
      for (let press = 0; press < 6; press += 1) {
        await page.keyboard.press('Tab');
        await expect(dialog.locator(':focus')).toHaveCount(1);
      }
      await confirm.focus();
      await page.keyboard.press('Escape');

      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      expect(await blocked()).toEqual([]);
    });
  });
}

/** Puts a script of its own at the top of the page, as an attacker would. */
async function injectScript(route: Route, keepPolicy: boolean) {
  const response = await route.fetch();
  const headers = response.headers();
  if (!keepPolicy) {
    delete headers['content-security-policy'];
  }
  const body = (await response.text()).replace(
    '<head>',
    '<head><script>window.injected = true</script>',
  );
  await route.fulfill({ response, headers, body });
}

const injected = (page: Page) => page.evaluate('window.injected === true');

for (const { language, other, otherName } of languages) {
  const home = `/${language}`;

  test(`runs a script injected into ${home} when no policy is sent`, async ({
    page,
  }) => {
    // The control for the next check: the injection itself works.
    await page.route(`**${home}`, (route) => injectScript(route, false));
    await page.goto(home);

    expect(await injected(page)).toBe(true);
  });

  test(`refuses a script injected into ${home} while the page works`, async ({
    page,
    consoleGuard,
  }) => {
    const blocked = await watchPolicy(page);
    consoleGuard.expectBlockedScript();
    await page.route(`**${home}`, (route) => injectScript(route, true));

    await page.goto(home);
    await waitForHydration(page);

    expect(await injected(page)).toBe(false);
    expect(await blocked()).toEqual(['script-src-elem inline']);
    await page.getByRole('link', { name: otherName }).click();
    await expect(page).toHaveURL(new RegExp(`/${other}$`));
    await expect(lang(page)).toHaveAttribute('lang', other);
  });
}
