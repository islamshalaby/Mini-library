import { describe, expect, it } from 'vitest';
import { clientDatabaseUrl } from './client-database-url.js';

const base = 'postgresql://user:pass%23word@db.example:6543/library';

describe('clientDatabaseUrl port', () => {
  it.each([
    [
      'postgresql://user@localhost/library',
      'postgresql://user@localhost:5432/library',
    ],
    [
      'postgres://user:pass%23word@[::1]/library?application_name=a',
      'postgres://user:pass%23word@[::1]:5432/library?application_name=a',
    ],
  ])('states the default port that %j omits', (databaseUrl, expected) => {
    expect(clientDatabaseUrl(databaseUrl)).toBe(expected);
  });

  it('keeps a stated port', () => {
    expect(clientDatabaseUrl(base)).toBe(base);
  });
});

describe('clientDatabaseUrl sslmode', () => {
  it.each(['prefer', 'require', 'verify-ca'])(
    'writes verify-full for the alias %s',
    (mode) => {
      expect(
        clientDatabaseUrl(`${base}?sslmode=${mode}&application_name=a`),
      ).toBe(`${base}?sslmode=verify-full&application_name=a`);
    },
  );

  it.each([
    '?sslmode=disable',
    '?sslmode=verify-full',
    '?sslmode=no-verify',
    '?sslmode=bogus',
    '?application_name=a%20b',
  ])('leaves %j untouched', (query) => {
    expect(clientDatabaseUrl(base + query)).toBe(base + query);
  });
});
