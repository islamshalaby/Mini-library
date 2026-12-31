import { expect, test, waitForHydration } from './fixtures.ts';

const pages = [
  {
    path: '/ar',
    lang: 'ar',
    dir: 'rtl',
    status: 200,
    text: 'مكتبة صغيرة لاستعارة الكتب.',
  },
  {
    path: '/en',
    lang: 'en',
    dir: 'ltr',
    status: 200,
    text: 'A small library for borrowing books.',
  },
  {
    path: '/en/missing',
    lang: 'en',
    dir: 'ltr',
    status: 404,
    text: 'The requested page could not be found.',
  },
  {
    path: '/fr',
    lang: 'ar',
    dir: 'rtl',
    status: 404,
    text: 'الصفحة المطلوبة غير موجودة.',
  },
];

for (const { path, lang, dir, status, text } of pages) {
  test(`${path} hydrates without changing language, direction or text`, async ({
    page,
    browser,
    baseURL,
    consoleGuard,
  }) => {
    if (status === 404) {
      consoleGuard.expectNotFound(path);
    }

    const withoutScripts = await browser.newContext({
      javaScriptEnabled: false,
      baseURL,
    });
    const staticPage = await withoutScripts.newPage();
    await staticPage.goto(path);
    const firstText = await staticPage.locator('body').innerText();
    await withoutScripts.close();

    const response = await page.goto(path);
    expect(response?.status()).toBe(status);
    await waitForHydration(page);

    const html = page.locator('html');
    await expect(html).toHaveAttribute('lang', lang);
    await expect(html).toHaveAttribute('dir', dir);
    await expect(page.getByText(text)).toBeVisible();
    await expect(page.locator('main')).toHaveCSS('direction', dir);
    expect(await page.locator('body').innerText()).toBe(firstText);
  });
}
