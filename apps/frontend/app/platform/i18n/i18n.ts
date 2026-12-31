import { createInstance, type i18n } from 'i18next';

import type { Language } from './languages';
import { ar } from './locales/ar';
import { en, type Translations } from './locales/en';

export const translations: Record<Language, Translations> = { ar, en };

const resources = {
  ar: { common: translations.ar },
  en: { common: translations.en },
};

/**
 * A new i18next instance that is ready on return. Each render gets its own, so
 * two requests never share a language (TDR-022). Deliberately without
 * `initReactI18next`, which would register a process-wide default instance.
 */
export function createI18n(language: Language): i18n {
  const instance = createInstance();
  void instance.init({
    lng: language,
    fallbackLng: false,
    defaultNS: 'common',
    resources,
    initAsync: false,
    // React already escapes rendered text.
    interpolation: { escapeValue: false },
  });
  return instance;
}
