import { expect, test } from '../fixtures.ts';
import { openStory } from './stories.ts';

/** The changes the owner asked for after seeing the first values (T015, Q1). */

const black = 'rgb(0, 0, 0)';
const white = 'rgb(255, 255, 255)';

test('the primary button stands apart from its shadow and from black', async ({
  page,
}) => {
  await openStory(page, 'components-button--states', 'en');
  // A light gap separates the black button from its black shadow.
  await expect(page.getByRole('button', { name: 'Save' }).first()).toHaveCSS(
    'box-shadow',
    /rgb\(255, 255, 255\) 0px 0px 0px 2px, rgb\(0, 0, 0\) 4px 4px 0px 2px/,
  );

  await openStory(page, 'components-button--on-black-surface', 'en');
  const primary = page.locator('[data-variant="primary"]').first();
  await expect(primary).toHaveCSS('background-color', white);
  await expect(primary).toHaveCSS('color', black);
  const secondary = page.locator('[data-variant="secondary"]').first();
  await expect(secondary).toHaveCSS('background-color', black);
  await expect(secondary).toHaveCSS('border-top-color', white);
});

test('a double frame is heavy and keeps the size of its neighbours', async ({
  page,
}) => {
  await openStory(page, 'components-button--states', 'en');
  const destructive = page.locator('[data-variant="destructive"]').first();
  await expect(destructive).toHaveCSS('border-top-width', '6px');
  await expect(destructive).toHaveCSS('border-top-style', 'double');
  const primary = page.locator('[data-variant="primary"]').first();
  expect((await destructive.boundingBox())?.height).toBe(
    (await primary.boundingBox())?.height,
  );

  await openStory(page, 'components-button--sizes-and-long-text', 'en');
  const large = page.getByRole('button', { name: 'Confirm handover' });
  const heavy = page.locator('[data-variant="destructive"]');
  await expect(heavy).toHaveCSS('border-top-width', '6px');
  expect((await heavy.boundingBox())?.height).toBe(
    (await large.boundingBox())?.height,
  );

  await openStory(page, 'components-alert--variants', 'en');
  await expect(page.getByRole('alert')).toHaveCSS('border-top-width', '6px');
  // 12px of padding and 6px of frame take the room of 16px and 2px.
  await expect(page.getByRole('alert')).toHaveCSS('padding', '12px');
});

test('the primary button answers the pointer and a press on black', async ({
  page,
}) => {
  await openStory(page, 'components-button--on-black-surface', 'en');
  const primary = page.locator('[data-variant="primary"]').first();

  await primary.hover();
  await expect(primary).toHaveCSS('background-color', 'rgb(229, 229, 229)');
  await page.mouse.down();
  await expect(primary).toHaveCSS('background-color', 'rgb(163, 163, 163)');
  await page.mouse.up();
});

test('a black section needs only its attribute', async ({ page }) => {
  await openStory(page, 'components-button--on-black-surface', 'en');
  const section = page.locator('[data-surface="inverted"]');

  await expect(section).toHaveCSS('background-color', black);
  await expect(section).toHaveCSS('color', white);
});

for (const [language, size] of [
  ['ar', '15px'],
  ['en', '14px'],
] as const) {
  test(`system fonts and secondary text of ${size}: ${language}`, async ({
    page,
  }) => {
    await openStory(page, 'components-field--states', language);

    await expect(page.locator('body')).toHaveCSS('font-family', /^system-ui/);
    await expect(page.locator('[data-slot="field"] p').first()).toHaveCSS(
      'font-size',
      size,
    );
  });
}

test('a table has a tinted header and light row lines', async ({ page }) => {
  await openStory(page, 'components-table--basic', 'en');

  // Storybook keeps tables of its own in the page, outside the story.
  const table = page.locator('#storybook-root table');
  await expect(table.locator('thead')).toHaveCSS(
    'background-color',
    'rgb(245, 245, 245)',
  );
  await expect(table.locator('tbody tr').first()).toHaveCSS(
    'border-bottom-color',
    'rgb(212, 212, 212)',
  );
  await expect(table.locator('thead')).toHaveCSS('border-bottom-color', black);
});

test('a card has room inside', async ({ page }) => {
  await openStory(page, 'components-card--all-parts', 'en');

  await expect(page.locator('[data-slot="card"]')).toHaveCSS('padding', '24px');
});

for (const [language, shadow] of [
  ['ar', '-8px 8px'],
  ['en', '8px 8px'],
] as const) {
  test(`a dialog is raised higher and reads in dark text: ${language}`, async ({
    page,
  }) => {
    await openStory(page, 'components-alertdialog--confirmation', language);
    await page.locator('[data-slot="alert-dialog-trigger"]').click();

    await expect(page.getByRole('alertdialog')).toHaveCSS(
      'box-shadow',
      new RegExp(`rgb\\(0, 0, 0\\) ${shadow} 0px 0px`),
    );
    await expect(
      page.locator('[data-slot="alert-dialog-description"]'),
    ).toHaveCSS('color', 'rgb(23, 23, 23)');
  });

  test(`a field error has a bar at its start: ${language}`, async ({
    page,
  }) => {
    await openStory(page, 'components-field--states', language);
    const error = page.locator('[data-slot="field-error"]');
    const start = language === 'ar' ? 'right' : 'left';

    await expect(error).toHaveCSS(`border-${start}-width`, '4px');
    await expect(error).toHaveCSS(`border-${start}-color`, black);
  });
}
