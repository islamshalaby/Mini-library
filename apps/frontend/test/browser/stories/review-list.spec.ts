import type { Page } from '@playwright/test';

import { expect, test } from '../fixtures.ts';
import {
  coloredStyles,
  faintText,
  focusProblems,
  layoutProblems,
  markStops,
  movingElements,
  reachStop,
  unreachedStops,
} from './measure.ts';
import { languages, openStory } from './stories.ts';
import { builtStories, forEachView, reviewStories } from './views.ts';

/** The first review acceptance list of the design system, on every story. */

const longFieldTexts = {
  ar:
    'اكتب العنوان كاملًا بالتشكيل إن وُجد، مثل: «مُقَدِّمَةٌ فِي عِلْمِ المَكْتَبَاتِ». ' +
    'العنوان أطول من المسموح. اختصر العنوان الفرعي أو انقله إلى خانة الوصف.',
  en:
    'Write the whole title with its punctuation, for example “An Introduction to Library Science”. ' +
    'The title is longer than allowed. Shorten the subtitle or move it into the description.',
};

test('the build holds exactly the reviewed stories', async ({ request }) => {
  expect(await builtStories(request)).toEqual(reviewStories);
});

/**
 * Walks the story, or the open dialog, with Tab. Reports what is wrong with
 * each focus frame, and every control or scrolling table that was not reached.
 */
async function tabThrough(page: Page, forced = false): Promise<string[]> {
  const found = new Set<string>();
  const stops = await page.evaluate(markStops);
  for (let index = 0; index <= stops * 2; index += 1) {
    await page.keyboard.press('Tab');
    if (!(await page.evaluate(reachStop))) continue;
    for (const problem of await page.evaluate(focusProblems, forced)) {
      found.add(problem);
    }
  }
  return [...found, ...(await page.evaluate(unreachedStops))];
}

for (const language of languages) {
  test(`colors are black, white and gray, and text is readable: ${language}`, async ({
    page,
  }) => {
    const found: string[] = [];
    await forEachView(page, language, async (view) => {
      for (const problem of [
        ...(await page.evaluate(coloredStyles)),
        ...(await page.evaluate(faintText)),
      ]) {
        found.push(`${view}: ${problem}`);
      }
    });
    expect(found).toEqual([]);
  });

  test(`a quiet button stays readable under the pointer on black: ${language}`, async ({
    page,
  }) => {
    await openStory(page, 'components-button--on-black-surface', language);
    const quiet = page.locator('[data-variant="quiet"]').first();

    await quiet.hover();
    await expect(quiet).toHaveCSS('background-color', 'rgb(38, 38, 38)');
    expect(await page.evaluate(faintText)).toEqual([]);
  });

  const sizes = [
    { name: '320 pixels wide', width: 320, height: 640, text: '100%' },
    // Browser zoom at 200% halves the CSS viewport of a 1280x720 window.
    { name: '200% page zoom', width: 640, height: 360, text: '100%' },
    { name: '200% text size', width: 1280, height: 720, text: '200%' },
  ];
  for (const size of sizes) {
    test(`nothing is cut or hidden at ${size.name}: ${language}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      const found: string[] = [];
      await forEachView(page, language, async (view) => {
        await page.addStyleTag({
          content: `html { font-size: ${size.text} }`,
        });
        for (const problem of await page.evaluate(layoutProblems)) {
          found.push(`${view}: ${problem}`);
        }
      });
      expect(found).toEqual([]);
    });
  }

  for (const width of [1280, 320]) {
    test(`keyboard focus is visible and uncovered at ${width}: ${language}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      const found: string[] = [];
      await forEachView(page, language, async (view) => {
        // Confirming and waiting views were reached by the pointer.
        if (view.includes(', waiting') || view.includes(', confirmed')) return;
        for (const problem of await tabThrough(page)) {
          found.push(`${view}: ${problem}`);
        }
        // The dialog check that follows starts from the story itself.
        if (!view.includes(', ')) await openStory(page, view, language);
      });
      expect(found).toEqual([]);
    });
  }

  test(`a dialog takes the focus and gives it back: ${language}`, async ({
    page,
  }) => {
    for (const story of reviewStories.filter((id) =>
      /alertdialog|return-confirmation/.test(id),
    )) {
      await openStory(page, story, language);
      const trigger = page.locator('[data-slot="alert-dialog-trigger"]');
      const dialog = page.getByRole('alertdialog');
      await page.keyboard.press('Tab');
      await expect(trigger).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(
        dialog.locator('[data-slot="alert-dialog-cancel"]'),
      ).toBeFocused();
      for (let step = 0; step < 4; step += 1) {
        await page.keyboard.press(step % 2 ? 'Shift+Tab' : 'Tab');
        await expect(dialog.locator(':focus')).toHaveCount(1);
      }
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await expect(trigger).toBeFocused();
    }
  });

  test(`reduced motion stops every movement: ${language}`, async ({ page }) => {
    await openStory(page, 'components-button--states', language);
    // Without the setting something does move, so the check can fail.
    expect(await page.evaluate(movingElements)).not.toEqual([]);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    const found: string[] = [];
    await forEachView(page, language, async (view) => {
      for (const problem of await page.evaluate(movingElements)) {
        found.push(`${view}: ${problem}`);
      }
    });
    expect(found).toEqual([]);
  });

  test(`forced colors keep focus and states apart: ${language}`, async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    const found: string[] = [];
    await forEachView(page, language, async (view) => {
      if (view.includes(', waiting') || view.includes(', confirmed')) return;
      for (const problem of await tabThrough(page, true)) {
        found.push(`${view}: ${problem}`);
      }
      if (!view.includes(', ')) await openStory(page, view, language);
    });
    expect(found).toEqual([]);

    await openStory(page, 'components-button--states', language);
    const buttons = page.locator('[data-variant="secondary"]');
    const color = (index: number) =>
      buttons.nth(index).evaluate((button) => getComputedStyle(button).color);
    expect(await color(0)).not.toBe(await color(1));

    await openStory(page, 'components-field--states', language);
    await expect(page.locator('[aria-invalid="true"]')).toHaveCSS(
      'border-top-style',
      'dashed',
    );
    await openStory(page, 'components-alert--variants', language);
    await expect(page.getByRole('alert')).toHaveCSS(
      'border-top-style',
      'double',
    );
  });

  test(`states differ without color: ${language}`, async ({ page }) => {
    await openStory(page, 'components-alert--variants', language);
    const icons = await page
      .locator('[data-slot="alert"] > svg')
      .evaluateAll((list) => list.map((icon) => icon.innerHTML));
    expect(new Set(icons).size).toBe(4);

    await openStory(page, 'components-button--states', language);
    const destructive = page.locator('[data-variant="destructive"]').first();
    await expect(destructive).toHaveCSS('border-top-style', 'double');
    await expect(destructive.locator('svg').first()).toBeVisible();
    const disabled = page.locator('button:disabled').first();
    await expect(disabled).toHaveCSS('background-color', 'rgb(229, 229, 229)');
    // No shadow is left: every layer of the list is transparent.
    await expect(disabled).toHaveCSS(
      'box-shadow',
      /^(none|(rgba\(0, 0, 0, 0\) 0px 0px 0px 0px(, )?)+)$/,
    );

    await openStory(page, 'components-field--long-text', language);
    // The help and the error as written, so that losing one would fail.
    await expect(page.getByRole('textbox')).toHaveAccessibleDescription(
      longFieldTexts[language],
    );
  });
}
