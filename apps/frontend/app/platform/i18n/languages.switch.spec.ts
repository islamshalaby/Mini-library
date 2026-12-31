import { describe, expect, it } from 'vitest';
import { otherLanguage, pathInLanguage } from './languages';

describe('switching language', () => {
  it('offers the other language', () => {
    expect(otherLanguage('ar')).toBe('en');
    expect(otherLanguage('en')).toBe('ar');
  });

  it.each([
    ['/ar', 'en', '/en'],
    ['/en/', 'ar', '/ar/'],
    ['/ar/books/7', 'en', '/en/books/7'],
    ['/missing', 'en', '/en/missing'],
    ['/fr/books', 'en', '/en/fr/books'],
    ['//example.com', 'en', '/en//example.com'],
  ] as const)('keeps the page of %s in %s', (pathname, language, expected) => {
    expect(pathInLanguage(pathname, language)).toBe(expected);
  });
});
