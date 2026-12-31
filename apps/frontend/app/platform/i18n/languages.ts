export const LANGUAGES = ['ar', 'en'] as const;

export type Language = (typeof LANGUAGES)[number];
export type Direction = 'rtl' | 'ltr';

export const DEFAULT_LANGUAGE: Language = 'ar';

const DIRECTIONS: Record<Language, Direction> = { ar: 'rtl', en: 'ltr' };

export function directionOf(language: Language): Direction {
  return DIRECTIONS[language];
}

/**
 * The language named by the first path segment, or null. The segment must match
 * exactly: `/AR`, `/en-US` and `/arabic` are not language prefixes (TD-047).
 */
export function languagePrefixOf(pathname: string): Language | null {
  const segment = pathname.split('/')[1];
  return LANGUAGES.find((language) => language === segment) ?? null;
}

/** The language of a page: its prefix, or Arabic without a valid one. */
export function languageFromPath(pathname: string): Language {
  return languagePrefixOf(pathname) ?? DEFAULT_LANGUAGE;
}

export function otherLanguage(language: Language): Language {
  return language === 'ar' ? 'en' : 'ar';
}

/** The same page under `language`; a path without a prefix gains one. */
export function pathInLanguage(pathname: string, language: Language): string {
  const prefix = languagePrefixOf(pathname);
  const page = prefix ? pathname.slice(prefix.length + 1) : pathname;
  return `/${language}${page}`;
}
