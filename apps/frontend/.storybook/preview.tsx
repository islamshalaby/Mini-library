import type { Decorator, Preview } from '@storybook/react-vite';
import { useLayoutEffect, type ReactNode } from 'react';

import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  directionOf,
  type Language,
} from '../app/platform/i18n/languages';
import '../app/platform/theme/app.css';

const names: Record<Language, string> = { ar: 'العربية', en: 'English' };

/**
 * Puts the language on `<html>`, as a real page does: the theme reads it
 * there, and dialogs are drawn outside the story.
 */
function PageLanguage({
  language,
  children,
}: {
  language: Language;
  children: ReactNode;
}) {
  useLayoutEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = directionOf(language);
  }, [language]);

  return children;
}

const withPageLanguage: Decorator = (Story, { globals }) => (
  <PageLanguage language={globals.language as Language}>
    <Story />
  </PageLanguage>
);

const preview: Preview = {
  globalTypes: {
    language: {
      description: 'Interface language and direction',
      toolbar: {
        title: 'Language',
        icon: 'globe',
        dynamicTitle: true,
        items: LANGUAGES.map((value) => ({ value, title: names[value] })),
      },
    },
  },
  initialGlobals: { language: DEFAULT_LANGUAGE },
  decorators: [withPageLanguage],
};

export default preview;
