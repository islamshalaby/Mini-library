/** English interface text; its shape defines the keys of every language. */
export const en = {
  appName: 'Mini-library',
  // Names the language the link leads to, in that language.
  switchLanguage: 'العربية',
  frame: {
    skipToContent: 'Skip to content',
    navigation: 'Main navigation',
  },
  home: {
    introduction: 'A small library for borrowing books.',
  },
  errors: {
    notFound: {
      heading: 'Page not found',
      message: 'The requested page could not be found.',
    },
    unexpected: {
      heading: 'Something went wrong',
      message: 'An unexpected error occurred.',
    },
    backHome: 'Back to the home page',
  },
};

export type Translations = typeof en;
