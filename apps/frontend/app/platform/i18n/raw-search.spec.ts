import { describe, expect, it } from 'vitest';
import { rawSearch } from './raw-search';

describe('the query as requested', () => {
  it.each([
    ['http://h/ar', ''],
    ['http://h/ar?', ''],
    ['http://h/ar?y=two%20words&flag', '?y=two%20words&flag'],
    ['http://h/ar?a=%2F&b=a+b&index', '?a=%2F&b=a+b&index'],
  ])('keeps %s unchanged', (url, search) => {
    expect(rawSearch(url)).toBe(search);
  });

  it.each([
    ['http://h/ar.data?_routes=root', ''],
    ['http://h/ar.data?x=1&_routes=root%2Cfoo', '?x=1'],
    ['http://h/ar.data?_routes=root&y=a%20b', '?y=a%20b'],
  ])("leaves out the framework's own parameter in %s", (url, search) => {
    expect(rawSearch(url)).toBe(search);
  });
});
