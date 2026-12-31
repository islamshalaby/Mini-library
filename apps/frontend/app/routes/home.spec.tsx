import { render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { describe, expect, it } from 'vitest';
import { createI18n } from '../platform/i18n/i18n';
import type { Language } from '../platform/i18n/languages';
import Home from './home';

function renderHome(language: Language) {
  render(
    <I18nextProvider i18n={createI18n(language)}>
      <Home />
    </I18nextProvider>,
  );
}

describe('Home route', () => {
  it.each([
    ['ar', 'المكتبة الصغيرة', 'مكتبة صغيرة لاستعارة الكتب.'],
    ['en', 'Mini-library', 'A small library for borrowing books.'],
  ] as const)(
    'renders the %s heading and introduction',
    (language, name, introduction) => {
      renderHome(language);
      expect(screen.getByRole('heading', { name })).toBeInTheDocument();
      expect(screen.getByText(introduction)).toBeInTheDocument();
      expect(screen.queryByText(/React Router Docs/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Join Discord/i)).not.toBeInTheDocument();
    },
  );
});
