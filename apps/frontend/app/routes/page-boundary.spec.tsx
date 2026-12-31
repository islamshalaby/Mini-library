import { render, screen, within } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { createRoutesStub, data } from 'react-router';
import { describe, expect, it } from 'vitest';

import { createI18n } from '../platform/i18n/i18n';
import type { Language } from '../platform/i18n/languages';
import LanguageLayout from './language-layout';
import PageBoundary, { ErrorBoundary } from './page-boundary';

/** Renders one page that fails with `failure`, under the frame and boundary. */
function renderFailing(language: Language, failure: () => unknown) {
  const Stub = createRoutesStub([
    {
      Component: LanguageLayout,
      children: [
        {
          path: '/:lang',
          Component: PageBoundary,
          ErrorBoundary,
          children: [
            {
              path: '*',
              loader: () => {
                throw failure();
              },
              Component: () => null,
            },
          ],
        },
      ],
    },
  ]);
  render(
    <I18nextProvider i18n={createI18n(language)}>
      <Stub initialEntries={[`/${language}/SENTINEL_ADDRESS`]} />
    </I18nextProvider>,
  );
}

const notFound = () => data(null, { status: 404 });

async function expectExplanation(heading: string, message: string) {
  expect(
    await screen.findByRole('heading', { level: 1, name: heading }),
  ).toBeInTheDocument();
  expect(screen.getByRole('banner')).toBeInTheDocument();
  expect(screen.getAllByRole('main')).toHaveLength(1);
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  const main = screen.getByRole('main');
  expect(within(main).getByText(message)).toBeInTheDocument();
  expect(main).not.toHaveTextContent('SENTINEL');
}

describe('the not-found page', () => {
  it.each([
    [
      'ar',
      'الصفحة غير موجودة',
      'الصفحة المطلوبة غير موجودة.',
      'العودة إلى الصفحة الرئيسية',
    ],
    [
      'en',
      'Page not found',
      'The requested page could not be found.',
      'Back to the home page',
    ],
  ] as const)(
    'explains itself in %s inside the frame and leads home',
    async (language, heading, message, back) => {
      renderFailing(language, notFound);

      await expectExplanation(heading, message);
      const link = within(screen.getByRole('main')).getByRole('link', {
        name: back,
      });
      expect(link).toHaveAttribute('href', `/${language}`);
      // The explanation and the way back are one framed group.
      const card = screen
        .getByRole('heading', { level: 1 })
        .closest('[data-slot="card"]');
      expect(card).toContainElement(link);
      expect(card).toHaveTextContent(message);
    },
  );
});

describe('the unexpected-error page', () => {
  it.each([
    ['ar', 'حدث خطأ', 'حدث خطأ غير متوقع.', 'العودة إلى الصفحة الرئيسية'],
    [
      'en',
      'Something went wrong',
      'An unexpected error occurred.',
      'Back to the home page',
    ],
  ] as const)(
    'explains itself in %s without the error text',
    async (language, heading, message, back) => {
      renderFailing(language, () => new Error('SENTINEL_FAILURE'));

      await expectExplanation(heading, message);
      expect(document.body).not.toHaveTextContent('SENTINEL_FAILURE');
      expect(
        within(screen.getByRole('main')).getByRole('link', { name: back }),
      ).toHaveAttribute('href', `/${language}`);
    },
  );

  it('does not call another failed status a missing page', async () => {
    renderFailing('en', () => data('SENTINEL_FAILURE', { status: 403 }));

    await expectExplanation(
      'Something went wrong',
      'An unexpected error occurred.',
    );
    expect(document.body).not.toHaveTextContent('SENTINEL_FAILURE');
  });
});
