import { expect, test } from '../fixtures.ts';
import { languages, openStory } from './stories.ts';

const copy = {
  ar: {
    open: 'تأكيد الإرجاع',
    cancel: 'رجوع',
    confirm: 'نعم، استلمتها',
    warning: /تظل الغرامة.*15.*مستحقة/,
    done: 'تم تأكيد الإرجاع',
    debt: /المبلغ.*15.*مستحق/,
  },
  en: {
    open: 'Confirm return',
    cancel: 'Go back',
    confirm: 'Yes, I received it',
    warning: /The fine \(EGP\s15\) stays due/,
    done: 'Return confirmed',
    debt: /EGP\s15 is still due/,
  },
};

for (const language of languages) {
  test(`keeps the result and the debt on the page: ${language}`, async ({
    page,
  }) => {
    const text = copy[language];
    await openStory(
      page,
      'compositions-return-confirmation--late-return',
      language,
    );
    const sentence =
      language === 'ar'
        ? 'النسخة BK-0107-01 مع العضو كريم فوزي، متأخرة ثلاثة أيام.'
        : 'Copy BK-0107-01, held by Karim Fawzy, is three days overdue.';
    await expect(page.locator('#storybook-root p').first()).toHaveText(
      sentence,
    );
    // The copy code keeps its order inside an Arabic sentence.
    await expect(page.getByText('BK-0107-01', { exact: true })).toHaveAttribute(
      'dir',
      'ltr',
    );
    const open = page.getByRole('button', { name: text.open });
    const dialog = page.getByRole('alertdialog');

    await open.click();
    await expect(dialog).toContainText(text.warning);
    await dialog.getByRole('button', { name: text.cancel }).click();
    await expect(page.getByRole('status')).toHaveCount(0);
    await expect(open).toBeFocused();

    await open.click();
    await dialog.getByRole('button', { name: text.confirm }).click();
    const result = page.getByRole('status');
    await expect(result).toContainText(text.done);
    await expect(result).toContainText(text.debt);
    // The loan is closed, so it cannot be confirmed twice.
    await expect(open).toHaveCount(0);
    // Focus goes to the result instead of being lost with the button.
    await expect(result).toBeFocused();
  });
}
