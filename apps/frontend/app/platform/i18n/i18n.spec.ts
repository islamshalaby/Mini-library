import { describe, expect, it } from 'vitest';
import { createI18n, translations } from './i18n';
import { LANGUAGES } from './languages';

function entries(value: object, prefix = ''): Array<[string, unknown]> {
  return Object.entries(value).flatMap(([key, child]) =>
    child !== null && typeof child === 'object'
      ? entries(child, `${prefix}${key}.`)
      : [[`${prefix}${key}`, child]],
  );
}

function keysOf(value: object): string[] {
  return entries(value)
    .map(([key]) => key)
    .sort();
}

describe('translation files', () => {
  it('have the same keys in every language', () => {
    const [first, ...others] = LANGUAGES;
    const expected = keysOf(translations[first]);
    expect(expected.length).toBeGreaterThan(0);
    for (const language of others) {
      expect(keysOf(translations[language])).toEqual(expected);
    }
  });

  it.each(LANGUAGES)('have no empty text in %s', (language) => {
    const texts = entries(translations[language]);
    expect(texts.length).toBeGreaterThan(0);
    for (const [key, text] of texts) {
      expect(typeof text === 'string' && text.trim() !== '', key).toBe(true);
    }
  });
});

describe('createI18n', () => {
  it('translates into the requested language from the first call', () => {
    expect(createI18n('ar').t('home.introduction')).toBe(
      'مكتبة صغيرة لاستعارة الكتب.',
    );
    expect(createI18n('en').t('home.introduction')).toBe(
      'A small library for borrowing books.',
    );
    expect(createI18n('ar').t('appName')).toBe('المكتبة الصغيرة');
    expect(createI18n('en').t('appName')).toBe('Mini-library');
  });

  it('gives every caller its own instance', async () => {
    const arabic = createI18n('ar');
    const english = createI18n('en');
    expect(english).not.toBe(arabic);
    await english.changeLanguage('en');
    expect(arabic.language).toBe('ar');
  });
});
