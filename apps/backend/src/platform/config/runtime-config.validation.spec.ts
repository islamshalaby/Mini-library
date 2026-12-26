import { describe, expect, it } from 'vitest';
import { validateRuntimeConfig } from './runtime-config.validation.js';

describe('runtime configuration', () => {
  it('defaults absent LOG_LEVEL to info', () => {
    expect(validateRuntimeConfig({})).toHaveProperty('LOG_LEVEL', 'info');
  });

  it.each(['fatal', 'error', 'warn', 'info', 'debug', 'trace'])(
    'accepts LOG_LEVEL %s',
    (LOG_LEVEL) => {
      expect(validateRuntimeConfig({ LOG_LEVEL })).toHaveProperty(
        'LOG_LEVEL',
        LOG_LEVEL,
      );
    },
  );

  it.each(['', 'INFO', ' info', 'silent', 'SENTINEL_LOG_LEVEL_9f3k'])(
    'rejects invalid LOG_LEVEL %j with a fixed diagnostic',
    (LOG_LEVEL) => {
      expect(() => validateRuntimeConfig({ LOG_LEVEL })).toThrow(
        /^Invalid runtime configuration: LOG_LEVEL: must be one of fatal, error, warn, info, debug or trace$/,
      );
    },
  );

  it.each([
    ['PORT', 3000],
    ['HOST', '127.0.0.1'],
    ['NODE_ENV', 'development'],
  ] as const)('defaults absent %s only', (setting, expected) => {
    expect(validateRuntimeConfig({})[setting]).toBe(expected);
  });
  it.each(['1', '80', '4000', '65535'])('converts decimal PORT %s', (PORT) => {
    expect(validateRuntimeConfig({ PORT }).PORT).toBe(Number(PORT));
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
    expect(() => validateRuntimeConfig({ PORT })).toThrow('PORT');
  });

  it.each(['080', '0080', '065535', '00'])(
    'rejects noncanonical leading-zero PORT %s safely',
    (PORT) => {
      expect(() => validateRuntimeConfig({ PORT })).toThrow(
        /^Invalid runtime configuration: PORT: must be a decimal integer from 1 through 65535$/,
      );
    },
  );

  it('accepts a nonempty HOST and unrelated OS variables', () => {
    expect(
      validateRuntimeConfig({ HOST: '0.0.0.0', FOO_UNRELATED: 'x' }).HOST,
    ).toBe('0.0.0.0');
  });

  it.each(['development', 'test', 'production'])(
    'accepts NODE_ENV %s',
    (NODE_ENV) => {
      expect(validateRuntimeConfig({ NODE_ENV }).NODE_ENV).toBe(NODE_ENV);
    },
  );

  it('rejects an explicit empty HOST', () => {
    expect(() => validateRuntimeConfig({ HOST: '' })).toThrow(
      'HOST: must be nonempty',
    );
  });

  it.each(['', 'staging', 'SENTINEL_9f3k'])(
    'rejects invalid NODE_ENV %j safely',
    (NODE_ENV) => {
      expect(() => validateRuntimeConfig({ NODE_ENV })).toThrow(
        /^Invalid runtime configuration: NODE_ENV: must be development, test or production$/,
      );
    },
  );

  it('names all failing settings without echoing inputs', () => {
    expect(() =>
      validateRuntimeConfig({
        PORT: 'SENTINEL_9f3k',
        HOST: '',
        NODE_ENV: 'SECRET',
      }),
    ).toThrow(
      /^Invalid runtime configuration: PORT: must be a decimal integer from 1 through 65535; HOST: must be nonempty; NODE_ENV: must be development, test or production$/,
    );
  });

  it('never echoes supplied PORT in diagnostics', () => {
    expect(() => validateRuntimeConfig({ PORT: 'SENTINEL_9f3k' })).toThrow(
      /^Invalid runtime configuration: PORT: must be a decimal integer from 1 through 65535$/,
    );
  });
});

describe('BODY_LIMIT', () => {
  it('defaults only absent BODY_LIMIT to 100kb', () => {
    expect(validateRuntimeConfig({}).BODY_LIMIT).toBe('100kb');
  });

  it.each(['1kb', '100kb', '1mb', '5mb', '5120kb'])(
    'accepts canonical bounded %s',
    (BODY_LIMIT) => {
      expect(validateRuntimeConfig({ BODY_LIMIT }).BODY_LIMIT).toBe(BODY_LIMIT);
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
      expect(() => validateRuntimeConfig({ BODY_LIMIT })).toThrow(
        'Invalid runtime configuration: BODY_LIMIT: must be a canonical positive integer with lowercase kb or mb and at most 5 MiB',
      );
    },
  );
});

describe('CORS_ORIGINS', () => {
  const diagnostic =
    /^Invalid runtime configuration: CORS_ORIGINS: must be a comma-separated list of exact http or https origins$/;

  it('defaults only absent CORS_ORIGINS to an empty allowlist', () => {
    expect(validateRuntimeConfig({})).toHaveProperty('CORS_ORIGINS', []);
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
    expect(validateRuntimeConfig({ CORS_ORIGINS })).toHaveProperty(
      'CORS_ORIGINS',
      expected,
    );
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
      expect(() => validateRuntimeConfig({ CORS_ORIGINS })).toThrow(diagnostic);
    },
  );
});
