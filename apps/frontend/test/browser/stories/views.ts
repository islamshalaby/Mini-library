import type { APIRequestContext, Page } from '@playwright/test';

import { expect } from '../fixtures.ts';
import { openStory, type Language } from './stories.ts';

/** Every story the review shows; a missing one fails the checks. */
export const reviewStories = [
  'components-alert--variants',
  'components-alert--with-next-action',
  'components-alertdialog--confirmation',
  'components-alertdialog--long-text',
  'components-alertdialog--waits-for-result',
  'components-button--on-black-surface',
  'components-button--sizes-and-long-text',
  'components-button--states',
  'components-card--all-parts',
  'components-card--long-title',
  'components-field--long-text',
  'components-field--states',
  'components-table--basic',
  'components-table--wide',
  'compositions-book-card--all-together',
  'compositions-book-card--broken-cover',
  'compositions-book-card--fallback-language',
  'compositions-book-card--long-title',
  'compositions-book-card--missing-cover',
  'compositions-book-card--translated',
  'compositions-loan-table--overdue',
  'compositions-return-confirmation--late-return',
];

export async function builtStories(
  request: APIRequestContext,
): Promise<string[]> {
  const index = await (await request.get('/index.json')).json();
  return Object.keys(index.entries).sort();
}

/**
 * Runs `check` on every story, then on what each one shows after its dialog is
 * opened and, where confirming leaves something behind, after confirming.
 */
export async function forEachView(
  page: Page,
  language: Language,
  check: (view: string) => Promise<void>,
): Promise<void> {
  for (const story of reviewStories) {
    await openStory(page, story, language);
    await check(story);

    const trigger = page.locator('[data-slot="alert-dialog-trigger"]');
    if ((await trigger.count()) === 0) continue;
    await trigger.click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toBeVisible();
    await check(`${story}, dialog open`);

    if (story.endsWith('--waits-for-result')) {
      await dialog.getByRole('button').last().click();
      await expect(dialog.locator('[aria-disabled="true"]')).toBeVisible();
      await check(`${story}, waiting`);
    }
    if (story.startsWith('compositions-return-confirmation')) {
      await dialog.locator('[data-slot="alert-dialog-action"]').click();
      await expect(page.getByRole('status')).toBeVisible();
      await check(`${story}, confirmed`);
    }
  }
}
