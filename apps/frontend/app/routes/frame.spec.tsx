import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { createRoutesStub } from 'react-router';
import { describe, expect, it } from 'vitest';

import { createI18n } from '../platform/i18n/i18n';
import type { Language } from '../platform/i18n/languages';
import Home from './home';
import LanguageLayout from './language-layout';

function renderHome(language: Language) {
  const Stub = createRoutesStub([
    {
      Component: LanguageLayout,
      children: [{ path: '/:lang', Component: Home }],
    },
  ]);
  render(
    <I18nextProvider i18n={createI18n(language)}>
      <Stub initialEntries={[`/${language}`]} />
    </I18nextProvider>,
  );
}

const frames = [
  {
    language: 'ar',
    name: 'المكتبة الصغيرة',
    skip: 'تخطَّ إلى المحتوى',
    navigation: 'التنقل الرئيسي',
    other: 'English',
  },
  {
    language: 'en',
    name: 'Mini-library',
    skip: 'Skip to content',
    navigation: 'Main navigation',
    other: 'العربية',
  },
] as const;

describe.each(frames)(
  'the $language frame',
  ({ language, name, skip, navigation, other }) => {
    it('has a banner, a named navigation, one main region and one main heading', () => {
      renderHome(language);

      expect(screen.getByRole('banner')).toContainElement(
        screen.getByRole('navigation', { name: navigation }),
      );
      expect(screen.getAllByRole('main')).toHaveLength(1);
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
      expect(screen.getByRole('main')).toContainElement(
        screen.getByRole('heading', { level: 1, name }),
      );
    });

    it('links only the skip target, the home page and the other language', () => {
      renderHome(language);

      const links = screen.getAllByRole('link');
      expect(links.map((link) => link.textContent)).toEqual([
        skip,
        name,
        other,
      ]);
      expect(links[0]).toHaveAttribute('href', '#content');
      expect(links[1]).toHaveAttribute('href', `/${language}`);
    });

    it('offers the skip link first and points it at the focusable content', async () => {
      renderHome(language);

      await userEvent.tab();

      expect(screen.getByRole('link', { name: skip })).toHaveFocus();
      expect(screen.getByRole('main')).toHaveAttribute('id', 'content');
      expect(screen.getByRole('main')).toHaveAttribute('tabindex', '-1');
    });
  },
);
