import type { Page } from '@playwright/test';

import { expect, test, waitForHydration } from './fixtures.ts';

const failuresURL = 'http://127.0.0.1:4321';

const languages = [
  {
    language: 'ar',
    name: 'المكتبة الصغيرة',
    other: 'English',
    skip: 'تخطَّ إلى المحتوى',
    back: 'العودة إلى الصفحة الرئيسية',
    notFound: 'الصفحة غير موجودة',
    unexpected: 'حدث خطأ',
  },
  {
    language: 'en',
    name: 'Mini-library',
    other: 'العربية',
    skip: 'Skip to content',
    back: 'Back to the home page',
    notFound: 'Page not found',
    unexpected: 'Something went wrong',
  },
] as const;

const heading = (page: Page) => page.getByRole('heading', { level: 1 });

/** How far the page is wider than the window. */
const overflow = (page: Page) =>
  page.evaluate<number>(
    'document.documentElement.scrollWidth - document.documentElement.clientWidth',
  );

for (const text of languages) {
  const { language } = text;
  const home = `/${language}`;

  test.describe(`the ${language} frame`, () => {
    test('has the skip link first, which moves focus to the content', async ({
      page,
    }) => {
      await page.goto(home);
      await waitForHydration(page);
      const skip = page.getByRole('link', { name: text.skip });
      await expect(skip).not.toBeInViewport({ ratio: 0.5 });

      await page.keyboard.press('Tab');
      await expect(skip).toBeFocused();
      await expect(skip).toBeInViewport({ ratio: 1 });
      await page.keyboard.press('Enter');

      const main = page.getByRole('main');
      await expect(main).toBeFocused();
      // The focus frame is drawn inside the region, so no side of it is cut off.
      await expect(main).toHaveCSS('outline-style', 'solid');
      await expect(main).toHaveCSS('outline-offset', '-3px');
      await expect(page).toHaveURL(`${home}#content`);
      await expect(heading(page)).toHaveText(text.name);
    });

    test('is used with the keyboard alone', async ({ page }) => {
      await page.goto(home);
      await waitForHydration(page);

      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      const name = page.getByRole('link', { name: text.name });
      await expect(name).toBeFocused();
      await expect(name).toHaveCSS('outline-style', 'solid');
      await page.keyboard.press('Tab');
      await expect(page.getByRole('link', { name: text.other })).toBeFocused();
    });

    test('leads home from a missing page and updates the title', async ({
      page,
      consoleGuard,
    }) => {
      const missing = `${home}/missing`;
      consoleGuard.expectNotFound(missing);
      await page.goto(missing);
      await waitForHydration(page);
      await expect(page).toHaveTitle(`${text.notFound} — ${text.name}`);
      await page.evaluate('window.sameDocument = true');

      const back = page.getByRole('link', { name: text.back });
      await back.focus();
      await page.keyboard.press('Enter');

      await expect(page).toHaveURL(home);
      await expect(heading(page)).toHaveText(text.name);
      await expect(page).toHaveTitle(text.name);
      expect(await page.evaluate('window.sameDocument')).toBe(true);
    });

    test('holds its pages at 320 pixels wide', async ({
      page,
      consoleGuard,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      consoleGuard.expectNotFound(`${home}/missing`);
      const failure = `${failuresURL}${home}/__test__/failure/loader`;
      consoleGuard.expectServerError(failure);

      for (const path of [home, `${home}/missing`, failure]) {
        await page.goto(path);
        await expect(heading(page)).toBeInViewport();
        expect(await overflow(page), path).toBe(0);
        await page.keyboard.press('Tab');
        const skip = page.getByRole('link', { name: text.skip });
        await expect(skip).toBeInViewport({ ratio: 1 });
        expect(await overflow(page), path).toBe(0);
      }
    });

    for (const kind of ['loader', 'render']) {
      test(`keeps the ${kind} error page after it becomes interactive`, async ({
        page,
        consoleGuard,
      }) => {
        const failure = `${failuresURL}${home}/__test__/failure/${kind}`;
        consoleGuard.expectServerError(failure);

        await page.goto(failure);
        await waitForHydration(page);
        await expect(heading(page)).toHaveText(text.unexpected);
        await expect(page).toHaveTitle(`${text.unexpected} — ${text.name}`);
        await expect(page.locator('body')).not.toContainText('SENTINEL');

        // Moving to the content must not draw the failed page again.
        await page.keyboard.press('Tab');
        await page.keyboard.press('Enter');
        await expect(page.getByRole('main')).toBeFocused();
        await expect(heading(page)).toHaveText(text.unexpected);

        await page.getByRole('link', { name: text.back }).click();
        await expect(page).toHaveURL(`${failuresURL}${home}`);
        await expect(heading(page)).toHaveText(text.name);
        await expect(page).toHaveTitle(text.name);
      });
    }
  });

  test(`hydrates //${language}/books as a missing Arabic page`, async ({
    page,
    baseURL,
    consoleGuard,
  }) => {
    // Without a valid prefix the page is Arabic.
    const path = `//${language}/books`;
    consoleGuard.expectNotFound(path);
    // Whole, because a path starting with two slashes names another site.
    await page.goto(`${baseURL}${path}`);
    await waitForHydration(page);

    await expect(heading(page)).toHaveText('الصفحة غير موجودة');
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  });

  // React reports the failure it recovers from, so this check reads the console
  // itself instead of expecting it to stay empty.
  test(`replaces a late failure with the ${language} error content`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ baseURL: failuresURL });
    const page = await context.newPage();
    const logged: string[] = [];
    page.on('console', (message) => logged.push(message.text()));
    page.on('pageerror', (error) => logged.push(String(error)));

    const response = await page.goto(`${home}/__test__/failure/late`);

    expect(response?.status()).toBe(200);
    await expect(heading(page)).toHaveText(text.unexpected);
    await expect(heading(page)).toHaveCount(1);
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('link', { name: text.back })).toBeVisible();
    await expect(page.locator('body')).not.toContainText('SENTINEL');
    expect(logged.join('\n')).not.toContain('SENTINEL');
    await context.close();
  });
}
