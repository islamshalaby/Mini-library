import { describe, expect, it } from 'vitest';
import { validateRuntimeConfig } from './runtime-config.validation.js';

const VALID_DATABASE_URL = 'postgresql://user:password@127.0.0.1:5432/library';

/** Validates settings on top of the required database URL fixture. */
function validate(input: Record<string, unknown>) {
  return validateRuntimeConfig({ DATABASE_URL: VALID_DATABASE_URL, ...input });
}

describe('runtime configuration', () => {
  it('defaults absent LOG_LEVEL to info', () => {
    expect(validate({})).toHaveProperty('LOG_LEVEL', 'info');
  });

  it.each(['fatal', 'error', 'warn', 'info', 'debug', 'trace'])(
    'accepts LOG_LEVEL %s',
    (LOG_LEVEL) => {
      expect(validate({ LOG_LEVEL })).toHaveProperty('LOG_LEVEL', LOG_LEVEL);
    },
  );

  it.each(['', 'INFO', ' info', 'silent', 'SENTINEL_LOG_LEVEL_9f3k'])(
    'rejects invalid LOG_LEVEL %j with a fixed diagnostic',
    (LOG_LEVEL) => {
      expect(() => validate({ LOG_LEVEL })).toThrow(
        /^Invalid runtime configuration: LOG_LEVEL: must be one of fatal, error, warn, info, debug or trace$/,
      );
    },
  );

  it.each([
    ['PORT', 3000],
    ['HOST', '127.0.0.1'],
    ['NODE_ENV', 'development'],
  ] as const)('defaults absent %s only', (setting, expected) => {
    expect(validate({})[setting]).toBe(expected);
  });
  it.each(['1', '80', '4000', '65535'])('converts decimal PORT %s', (PORT) => {
    expect(validate({ PORT }).PORT).toBe(Number(PORT));
  });

  it.each([
    '',
    'abc',
    '3.5',
    '0',
    '65536',
    '+80',
    ' 80',
    '0x50',
    '1e3',
    '80\n',
  ])('rejects malformed PORT %j', (PORT) => {
    expect(() => validate({ PORT })).toThrow('PORT');
  });

  it.each(['080', '0080', '065535', '00'])(
    'rejects noncanonical leading-zero PORT %s safely',
    (PORT) => {
      expect(() => validate({ PORT })).toThrow(
        /^Invalid runtime configuration: PORT: must be a decimal integer from 1 through 65535$/,
      );
    },
  );

  it('accepts a nonempty HOST and unrelated OS variables', () => {
    expect(validate({ HOST: '0.0.0.0', FOO_UNRELATED: 'x' }).HOST).toBe(
      '0.0.0.0',
    );
  });

  it.each(['development', 'test', 'production'])(
    'accepts NODE_ENV %s',
    (NODE_ENV) => {
      expect(validate({ NODE_ENV }).NODE_ENV).toBe(NODE_ENV);
    },
  );

  it('rejects an explicit empty HOST', () => {
    expect(() => validate({ HOST: '' })).toThrow('HOST: must be nonempty');
  });

  it.each(['', 'staging', 'SENTINEL_9f3k'])(
    'rejects invalid NODE_ENV %j safely',
    (NODE_ENV) => {
      expect(() => validate({ NODE_ENV })).toThrow(
        /^Invalid runtime configuration: NODE_ENV: must be development, test or production$/,
      );
    },
  );

  it('names all failing settings without echoing inputs', () => {
    expect(() =>
      validate({
        PORT: 'SENTINEL_9f3k',
        HOST: '',
        NODE_ENV: 'SECRET',
      }),
    ).toThrow(
      /^Invalid runtime configuration: PORT: must be a decimal integer from 1 through 65535; HOST: must be nonempty; NODE_ENV: must be development, test or production$/,
    );
  });

  it('never echoes supplied PORT in diagnostics', () => {
    expect(() => validate({ PORT: 'SENTINEL_9f3k' })).toThrow(
      /^Invalid runtime configuration: PORT: must be a decimal integer from 1 through 65535$/,
    );
  });
});

describe('BODY_LIMIT', () => {
  it('defaults only absent BODY_LIMIT to 100kb', () => {
    expect(validate({}).BODY_LIMIT).toBe('100kb');
  });

  it.each(['1kb', '100kb', '1mb', '5mb', '5120kb'])(
    'accepts canonical bounded %s',
    (BODY_LIMIT) => {
      expect(validate({ BODY_LIMIT }).BODY_LIMIT).toBe(BODY_LIMIT);
    },
  );

  it.each([
    '',
    '0kb',
    '01kb',
    '+1kb',
    '-1kb',
    '1.5kb',
    ' 1kb',
    '1kb ',
    '1KB',
    '1Kb',
    '1gb',
    '1kbjunk',
    '1kb\n',
    '5121kb',
    '6mb',
    '999999999999999999999999999999999999kb',
  ])(
    'rejects invalid or above-ceiling %j with fixed value-free diagnostics',
    (BODY_LIMIT) => {
      expect(() => validate({ BODY_LIMIT })).toThrow(
        'Invalid runtime configuration: BODY_LIMIT: must be a canonical positive integer with lowercase kb or mb and at most 5 MiB',
      );
    },
  );
});

describe('CORS_ORIGINS', () => {
  const diagnostic =
    /^Invalid runtime configuration: CORS_ORIGINS: must be a comma-separated list of exact http or https origins$/;

  it('defaults only absent CORS_ORIGINS to an empty allowlist', () => {
    expect(validate({})).toHaveProperty('CORS_ORIGINS', []);
  });

  it.each([
    ['https://reader.example', ['https://reader.example']],
    ['http://localhost:5173', ['http://localhost:5173']],
    ['http://[::1]:5173', ['http://[::1]:5173']],
    [
      'https://reader.example, http://localhost:5173',
      ['https://reader.example', 'http://localhost:5173'],
    ],
    [
      '  https://reader.example ,  http://localhost:5173  ',
      ['https://reader.example', 'http://localhost:5173'],
    ],
    [
      'HTTPS://Reader.Example:443, https://reader.example, https://admin.example:8443',
      ['https://reader.example', 'https://admin.example:8443'],
    ],
    [
      'https://b.example, https://a.example, https://b.example',
      ['https://b.example', 'https://a.example'],
    ],
  ])('normalizes and deduplicates %j', (CORS_ORIGINS, expected) => {
    expect(validate({ CORS_ORIGINS })).toHaveProperty('CORS_ORIGINS', expected);
  });

  it.each([
    '',
    ' ',
    '   ',
    '*',
    'https://*.example',
    'null',
    'NULL',
    'ftp://reader.example',
    'javascript:alert(1)',
    'reader.example',
    'https:reader.example',
    'https://reader.example/',
    'https://reader.example/app',
    'https://reader.example?x=1',
    'https://reader.example?',
    'https://reader.example#frag',
    'https://reader.example#',
    'https://user:pass@reader.example',
    'https://user@reader.example',
    'https://reader.example\\path',
    'https://reader.example:',
    'http://reader.example:0',
    'http://reader.example:99999',
    'http://reader.example:abc',
    'https://reader.example,',
    ',https://reader.example',
    'https://reader.example, ,https://admin.example',
    'https://reader.example\n',
    'https://reader.example\r\n',
    'https://reader.example\t',
    '\thttps://reader.example',
    'https://reader.example\u0000',
    'https://reader.example\u00a0',
    'https://reader.example https://admin.example',
    'SENTINEL_CORS_9f3k',
  ])(
    'rejects invalid CORS_ORIGINS %j with a fixed value-free diagnostic',
    (CORS_ORIGINS) => {
      expect(() => validate({ CORS_ORIGINS })).toThrow(diagnostic);
    },
  );
});

describe('DATABASE_URL', () => {
  const diagnostic =
    /^Invalid runtime configuration: DATABASE_URL: must be a PostgreSQL connection URL$/;

  it.each([
    'postgres://user:password@127.0.0.1:5432/library',
    'postgresql://user@localhost/library',
    'postgresql://db.example:65535/library?sslmode=require&sslrootcert=/tls/ca.pem&sslcert=/tls/client.pem&sslkey=/tls/client.key&application_name=api',
    'postgresql://user:p%23ss%40word@[::1]:1/library',
    'postgresql://user@localhost/library?ssl%6Dode=disable&application_name=50%25%20off',
    'postgresql://user@localhost/library?application_name=mini+library%2B',
  ])('accepts %j unchanged', (DATABASE_URL) => {
    expect(validate({ DATABASE_URL })).toHaveProperty(
      'DATABASE_URL',
      DATABASE_URL,
    );
  });

  it('has no default', () => {
    expect(() => validateRuntimeConfig({})).toThrow(diagnostic);
  });

  it.each([
    '',
    ' ',
    'SENTINEL_DATABASE_URL_9f3k',
    'mysql://user:password@localhost/library',
    'http://localhost/library',
    'postgresql:localhost/library',
    'postgresql:/library',
    'postgresql:///library',
    'postgresql://user:password@/library',
    'postgresql://:5432/library',
    'postgresql://localhost',
    'postgresql://localhost/',
    'postgresql://localhost/library/other',
    'postgresql://localhost/library/',
    'postgresql://localhost:/library',
    'postgresql://[::1]:/library',
    'postgresql://localhost:0/library',
    'postgresql://localhost:05432/library',
    'postgresql://localhost:65536/library',
    'postgresql://localhost:abc/library',
    ' postgresql://localhost/library',
    'postgresql://localhost/library ',
    'postgresql://localhost/lib rary',
    'postgresql://localhost/library\n',
    'postgresql://localhost/lib\trary',
    'postgresql://localhost/library\u0000',
    'postgresql://localhost/library\u007f',
    'postgresql://user:pa#ss@localhost/library',
    'postgresql://localhost/library#fragment',
    'postgresql://localhost/library#',
    'postgresql://user:%ff@localhost/library',
    'postgresql://%ff/library',
    'postgresql://user@%c0%af/library',
    'postgresql://user@%zz/library',
    // `pg` lets these parameters override the authority.
    'postgresql://user@localhost/library?host=db.example',
    'postgresql://user@localhost/library?host=%00',
    'postgresql://user@localhost/library?sslmode=require&ho%73t=db.example',
    'postgresql://user@localhost/library?port=5433',
    'postgresql://user@localhost/library?port=65536',
    'postgresql://user@localhost/library?port=abc',
    'postgresql://user@localhost/library?p%6Frt=5433',
    // Percent-encoded control characters reach the driver decoded.
    'postgresql://user@%00:5432/library',
    'postgresql://us%00er@localhost/library',
    'postgresql://user:pass%00word@localhost/library',
    'postgresql://user@localhost/lib%00rary',
    'postgresql://user@localhost/library%0A',
    'postgresql://user%7F@localhost/library',
    // A query value or name carries a NUL into the startup packet too.
    'postgresql://user@localhost/library?application_name=x%00database%00other',
    'postgresql://user@localhost/library?options=%00database%00other',
    'postgresql://user@localhost/library?a%00database%00other=1',
    'postgresql://user@localhost/library?sslmode=require&application_name=%0A',
    'postgresql://user@localhost/library?application_name=%7F',
    // A bad escape makes the driver parser re-encode the whole URL.
    'postgresql://user@localhost/library?a=%zz',
    'postgresql://user@localhost/library?a=%ff',
    'postgresql://user@localhost/library?a=50%',
    // Only the named parameters may reach the driver, each once.
    'postgresql://user@localhost/library?ssl=false',
    'postgresql://user@localhost/library?ssl=SENTINEL',
    'postgresql://user@localhost/library?connect_timeout=5',
    'postgresql://user@localhost/library?query_timeout=-1',
    'postgresql://user@localhost/library?options=-c%20search_path%3Dx',
    'postgresql://user@localhost/library?uselibpqcompat=true&sslmode=require',
    'postgresql://user@localhost/library?user=other',
    'postgresql://user@localhost/library?password=SENTINEL',
    'postgresql://user@localhost/library?SSLMODE=disable',
    'postgresql://user@localhost/library?=x',
    'postgresql://user@localhost/library?sslmode=require&sslmode=disable',
    'postgresql://user@localhost/library?application_name=a&application_name=b',
    // The raw path is checked before `URL` normalizes it.
    'postgresql://localhost/%zz/../library_test',
    'postgresql://localhost/%00/../library_test',
    'postgresql://localhost/other/../library_test',
    'postgresql://localhost/..',
    // C1 control characters count too, raw or encoded.
    'postgresql://localhost/lib\u0085rary',
    'postgresql://localhost/lib%C2%85rary',
    'postgresql://user@localhost/library?application_name=%C2%9F',
  ])('rejects %j with a fixed value-free diagnostic', (DATABASE_URL) => {
    expect(() => validate({ DATABASE_URL })).toThrow(diagnostic);
  });
});
