import { expect, test, waitForHydration } from './fixtures.ts';

const arabicText = 'مكتبة صغيرة لاستعارة الكتب.';
const englishText = 'A small library for borrowing books.';

test('switches from Arabic to English and keeps the query', async ({
  page,
}) => {
  await page.goto('/ar?x=1');
  await waitForHydration(page);
  await page.getByRole('link', { name: 'English' }).click();

  await expect(page).toHaveURL('/en?x=1');
  await waitForHydration(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.getByText(englishText)).toBeVisible();
  await expect(page).toHaveTitle('Mini-library');
});

test('switches from English to Arabic and keeps the query', async ({
  page,
}) => {
  await page.goto('/en?x=1&y=two%20words');
  await waitForHydration(page);
  await page.getByRole('link', { name: 'العربية' }).click();

  await expect(page).toHaveURL('/ar?x=1&y=two%20words');
  await waitForHydration(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByText(arabicText)).toBeVisible();
});

test('works with the keyboard and Back returns to the earlier language', async ({
  page,
}) => {
  await page.goto('/ar');
  await waitForHydration(page);
  const link = page.getByRole('link', { name: 'English' });
  // Past the skip link and the name.
  for (let stop = 0; stop < 3; stop += 1) {
    await page.keyboard.press('Tab');
  }
  await expect(link).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  await page.goBack();
  await expect(page).toHaveURL('/ar');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByText(arabicText)).toBeVisible();
});

test('marks the link with the language it leads to', async ({ page }) => {
  await page.goto('/ar');
  const toEnglish = page.getByRole('link', { name: 'English' });
  await expect(toEnglish).toHaveAttribute('hreflang', 'en');
  await expect(toEnglish).toHaveAttribute('lang', 'en');
  await expect(toEnglish).toHaveAttribute('dir', 'ltr');
});

for (const [path, home, other, side] of [
  ['/ar', 'المكتبة الصغيرة', 'English', 'right'],
  ['/en', 'Mini-library', 'العربية', 'left'],
] as const) {
  test(`starts the header from the ${side} on ${path}`, async ({ page }) => {
    await page.goto(path);
    const middle = page.viewportSize()!.width / 2;
    const name = await page.getByRole('link', { name: home }).boundingBox();
    const switcher = await page
      .getByRole('link', { name: other })
      .boundingBox();
    expect(name!.x > middle).toBe(side === 'right');
    expect(switcher!.x > middle).toBe(side !== 'right');
  });
}

const notFoundHeading = {
  ar: 'الصفحة غير موجودة',
  en: 'Page not found',
};

for (const [from, linkName, to, heading] of [
  ['/en/missing?x=1', 'العربية', '/ar/missing?x=1', 'ar'],
  ['/ar/missing/deeper', 'English', '/en/missing/deeper', 'en'],
  // Without a valid prefix the page is Arabic and keeps its path under /en.
  ['/missing', 'English', '/en/missing', 'en'],
] as const) {
  test(`switches the not-found page from ${from}`, async ({
    page,
    consoleGuard,
  }) => {
    consoleGuard.expectNotFound(from);
    consoleGuard.expectNotFound(to);
    await page.goto(from);
    await waitForHydration(page);
    await page.getByRole('link', { name: linkName }).click();

    await expect(page).toHaveURL(to);
    await waitForHydration(page);
    await expect(page.locator('html')).toHaveAttribute('lang', heading);
    await expect(
      page.getByRole('heading', { name: notFoundHeading[heading] }),
    ).toBeVisible();
  });
}
