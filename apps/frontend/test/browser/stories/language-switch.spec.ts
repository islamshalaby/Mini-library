import { expect, test } from '../fixtures.ts';
import { languages, openStory } from './stories.ts';

const expected = {
  ar: { dir: 'rtl', shadow: '-8px 8px' },
  en: { dir: 'ltr', shadow: ' 8px 8px' },
};

for (const language of languages) {
  test(`the toolbar language sets the page direction: ${language}`, async ({
    page,
  }) => {
    await openStory(page, 'components-alertdialog--confirmation', language);

    const html = page.locator('html');
    await expect(html).toHaveAttribute('lang', language);
    await expect(html).toHaveAttribute('dir', expected[language].dir);

    await page.locator('[data-slot="alert-dialog-trigger"]').click();
    // The dialog is drawn outside the story, so it must follow the page.
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toHaveCSS('direction', expected[language].dir);
    await expect(dialog).toHaveCSS(
      'box-shadow',
      new RegExp(expected[language].shadow),
    );
  });
}
