import type { Page } from '@playwright/test';

import { expect } from '../fixtures.ts';

export type Language = 'ar' | 'en';

export const languages: Language[] = ['ar', 'en'];

/** Opens one built story alone, as the toolbar would show it in `language`. */
export async function openStory(
  page: Page,
  id: string,
  language: Language,
): Promise<void> {
  await page.goto(
    `/iframe.html?id=${id}&viewMode=story&globals=language:${language}`,
  );
  // Storybook marks the body once the story, not an error screen, is shown.
  await expect(page.locator('body')).toHaveClass(/sb-show-main/);
  // The class comes first; the checks need what the story draws.
  await expect(page.locator('#storybook-root > *').first()).toBeAttached();
}
