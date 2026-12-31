/** English interface text; its shape defines the keys of every language. */
export const en = {
  appName: 'Mini-library',
  // Names the language the link leads to, in that language.
  switchLanguage: 'العربية',
  home: {
    introduction: 'A small library for borrowing books.',
  },
  errors: {
    heading: 'Error',
    notFound: 'The requested page could not be found.',
    unexpected: 'An unexpected error occurred.',
  },
};

export type Translations = typeof en;
