import type { Page } from '@playwright/test';

import { expect, test } from '../fixtures.ts';
import { languages, openStory, type Language } from './stories.ts';

const titles = {
  ar: 'مقدمة في علم المكتبات',
  en: 'An introduction to library science',
};
const noCover = { ar: 'لا يوجد غلاف', en: 'No cover' };

function open(page: Page, story: string, language: Language) {
  return openStory(page, `compositions-book-card--${story}`, language);
}

for (const language of languages) {
  test(`shows the book in the chosen language: ${language}`, async ({
    page,
  }) => {
    await open(page, 'translated', language);

    await expect(page.getByRole('heading')).toHaveText(titles[language]);
    await expect(page.locator('img')).toHaveCSS('filter', 'grayscale(1)');
    const category = { ar: 'علوم المكتبات', en: 'Library science' };
    await expect(
      page.getByText(category[language], { exact: true }),
    ).toBeVisible();
  });

  for (const story of ['missing-cover', 'broken-cover']) {
    test(`${story} shows the fallback and the title: ${language}`, async ({
      page,
    }) => {
      await open(page, story, language);

      await expect(page.getByText(noCover[language])).toBeVisible();
      await expect(page.locator('img')).toHaveCount(0);
      await expect(page.getByRole('heading')).toHaveText(titles[language]);
    });
  }
}

test('a missing translation falls back in full, in its own direction', async ({
  page,
}) => {
  await open(page, 'fallback-language', 'en');

  const heading = page.getByRole('heading');
  await expect(heading).toHaveText('حكايات من حارتنا');
  const fallback = page.locator('[lang="ar"][dir="rtl"]');
  await expect(fallback.filter({ has: heading })).toHaveCount(1);
  // The title, category and summary come from one translation.
  await expect(page.getByText('أدب', { exact: true })).toBeVisible();
  await expect(page.getByText('قصص قصيرة عن الجيران والأماكن.')).toBeVisible();
  // The labels of the page stay in the language of the page.
  await expect(page.getByText('No copy available now')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
});
