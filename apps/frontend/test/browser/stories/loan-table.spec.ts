import { expect, test } from '../fixtures.ts';
import { openStory } from './stories.ts';

const captions = {
  ar: ['الغرامات بأرقام 123', 'الغرامات بأرقام ١٢٣'],
  en: 'Fines',
};

test('shows the fines in both Arabic digit families', async ({ page }) => {
  await openStory(page, 'compositions-loan-table--overdue', 'ar');

  const [latin, arabic] = captions.ar.map((name) =>
    page.getByRole('table', { name }),
  );
  // One book 21 days overdue costs EGP 105, with no cap.
  await expect(latin.getByRole('cell', { name: /105/ })).toHaveCount(1);
  await expect(arabic.getByRole('cell', { name: /١٠٥/ })).toHaveCount(1);
  // A code reads the same way on a page of either direction.
  await expect(latin.getByText('BK-0042-02')).toHaveAttribute('dir', 'ltr');
});

// Arabic-Indic digits inside an English date change the order of its parts.
test('writes the English table with one digit family', async ({ page }) => {
  await openStory(page, 'compositions-loan-table--overdue', 'en');

  await expect(page.getByRole('table')).toHaveCount(1);
  const table = page.getByRole('table', { name: captions.en });
  await expect(table.getByRole('cell', { name: /105/ })).toHaveCount(1);
  await expect(table.getByRole('cell', { name: 'Dec 10, 2026' })).toHaveCount(
    1,
  );
});
