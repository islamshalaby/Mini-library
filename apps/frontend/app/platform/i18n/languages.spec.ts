import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LANGUAGE,
  directionOf,
  languageFromPath,
  languagePrefixOf,
} from './languages';

describe('supported languages', () => {
  it('uses Arabic by default', () => {
    expect(DEFAULT_LANGUAGE).toBe('ar');
  });

  it('reads Arabic right to left and English left to right', () => {
    expect(directionOf('ar')).toBe('rtl');
    expect(directionOf('en')).toBe('ltr');
  });

  it.each([
    ['/ar', 'ar'],
    ['/ar/', 'ar'],
    ['/ar/books', 'ar'],
    ['/en', 'en'],
    ['/en/missing', 'en'],
  ])('accepts the language prefix of %s', (pathname, language) => {
    expect(languagePrefixOf(pathname)).toBe(language);
  });

  it.each([
    '/',
    '/fr',
    '/missing',
    '/arabic',
    '/en-US',
    '/AR',
    '/En/books',
    '/%65n',
    '//en',
    '/books/en',
  ])('finds no language prefix in %s', (pathname) => {
    expect(languagePrefixOf(pathname)).toBeNull();
  });

  it('falls back to Arabic for an address without a valid prefix', () => {
    expect(languageFromPath('/en/missing')).toBe('en');
    expect(languageFromPath('/fr')).toBe('ar');
    expect(languageFromPath('/missing')).toBe('ar');
  });
});
