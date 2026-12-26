import { ConfigService } from '@nestjs/config';
import { pino } from 'pino';
import { describe, expect, it, vi } from 'vitest';
import type { RuntimeConfig } from '../config/runtime-config.validation.js';
import { createLoggingParams } from './logging.registration.js';

vi.mock('../config/config.module.js', () => ({
  RuntimeConfigModule: class RuntimeConfigModule {},
}));

/** Supplies settings through the same provider interface as the registration. */
function config(
  NODE_ENV: RuntimeConfig['NODE_ENV'],
  LOG_LEVEL: RuntimeConfig['LOG_LEVEL'],
) {
  return new ConfigService<RuntimeConfig, true>({
    NODE_ENV,
    LOG_LEVEL,
    BODY_LIMIT: '100kb',
    CORS_ORIGINS: [],
  });
}

describe('logging registration', () => {
  it('reuses the externally mounted HTTP logger', () => {
    expect(createLoggingParams(config('test', 'info')).useExisting).toBe(true);
  });

  it('uses the validated LOG_LEVEL supplied by ConfigService', () => {
    const { pinoHttp } = createLoggingParams(config('test', 'warn'));
    expect(pinoHttp.level).toBe('warn');
  });

  it('selects the pino-pretty transport in development', () => {
    const { pinoHttp } = createLoggingParams(config('development', 'debug'));
    expect(pinoHttp.transport).toEqual({ target: 'pino-pretty' });
  });

  it.each(['test', 'production'] as const)(
    'keeps stdout in plain JSON in %s',
    (environment) => {
      const { pinoHttp } = createLoggingParams(config(environment, 'info'));
      expect(pinoHttp).not.toHaveProperty('transport');
    },
  );

  it('configures redaction for the standard HTTP header paths', () => {
    const { pinoHttp } = createLoggingParams(config('test', 'info'));
    expect(pinoHttp.redact).toEqual({
      censor: '[Redacted]',
      paths: expect.arrayContaining([
        'req.headers.authorization',
        'req.headers.cookie',
        'res.headers["set-cookie"]',
      ]),
    });
  });

  it('censors structured secrets after serialization while keeping diagnostic context', () => {
    const output: string[] = [];
    const { pinoHttp } = createLoggingParams(config('test', 'info'));
    const logger = pino(pinoHttp, { write: (line) => output.push(line) });
    const err = Object.assign(new Error('An operation failed'), {
      password: 'SENTINEL_ERR_PASSWORD',
      details: { session: { token: 'SENTINEL_ERR_TOKEN' } },
    });
    logger.error({
      err,
      error: { details: { password: 'SENTINEL_ERROR_PASSWORD' } },
      token: 'SENTINEL_ROOT_TOKEN',
      custom: { accounts: [{ password: 'SENTINEL_CUSTOM_PASSWORD' }] },
      res: {
        getHeaders: () => ({ 'set-cookie': ['session=SENTINEL_SET_COOKIE'] }),
      },
    });

    expect(output).toHaveLength(1);
    expect(output[0]).not.toContain('SENTINEL_');
    expect(JSON.parse(output[0])).toMatchObject({
      err: {
        message: 'An operation failed',
        password: '[Redacted]',
        details: { session: { token: '[Redacted]' } },
      },
      error: { details: { password: '[Redacted]' } },
      token: '[Redacted]',
      custom: { accounts: [{ password: '[Redacted]' }] },
      res: { headers: { 'set-cookie': '[Redacted]' } },
    });
  });

  it.each([
    {
      name: 'nested authorization',
      error: Object.assign(new Error('Request failed'), {
        request: { headers: { authorization: 'SENTINEL_ERR_AUTHORIZATION' } },
      }),
      expected: { request: { headers: { authorization: '[Redacted]' } } },
    },
    {
      name: 'nested cookie',
      error: Object.assign(new Error('Request failed'), {
        request: { headers: { cookie: 'SENTINEL_ERR_COOKIE' } },
      }),
      expected: { request: { headers: { cookie: '[Redacted]' } } },
    },
    {
      name: 'deep credentials',
      error: Object.assign(new Error('Request failed'), {
        details: { session: { fields: { token: 'SENTINEL_DEEP_TOKEN' } } },
      }),
      expected: {
        details: { session: { fields: { token: '[Redacted]' } } },
      },
    },
    {
      name: 'aggregate error details',
      error: new AggregateError(
        [
          Object.assign(new Error('Member error'), {
            details: { token: 'SENTINEL_AGGREGATE_TOKEN' },
          }),
        ],
        'Request failed',
      ),
      expected: {
        aggregateErrors: [
          { message: 'Member error', details: { token: '[Redacted]' } },
        ],
      },
    },
  ])(
    'serializes $name without leaking the credential',
    ({ error, expected }) => {
      const output: string[] = [];
      const { pinoHttp } = createLoggingParams(config('test', 'info'));
      const logger = pino(pinoHttp, { write: (line) => output.push(line) });

      logger.error({ err: error });

      expect(output).toHaveLength(1);
      expect(output[0]).not.toContain('SENTINEL');
      expect(JSON.parse(output[0])).toMatchObject({
        err: {
          ...expected,
          type: error.name,
          message: error.message,
          stack: error.stack,
        },
      });
    },
  );

  it('sanitizes a cyclic object with case-insensitive and suffixed credential keys without mutating it', () => {
    const output: string[] = [];
    const { pinoHttp } = createLoggingParams(config('test', 'info'));
    const logger = pino(pinoHttp, { write: (line) => output.push(line) });
    const credentials = {
      AUTHORIZATION: 'SENTINEL_AUTH',
      Cookie: 'SENTINEL_COOKIE',
      'Set-Cookie': 'SENTINEL_SET_COOKIE',
      accessToken: 'SENTINEL_ACCESS',
      RefreshTOKEN: 'SENTINEL_REFRESH',
      newPassword: 'SENTINEL_PASSWORD',
      user: 'reader',
    };
    const original = { details: [{ fields: credentials }], self: {} };
    original.self = original;

    logger.error({ error: original });

    expect(output).toHaveLength(1);
    expect(output[0]).not.toContain('SENTINEL');
    expect(JSON.parse(output[0])).toMatchObject({
      error: {
        details: [
          {
            fields: {
              AUTHORIZATION: '[Redacted]',
              Cookie: '[Redacted]',
              'Set-Cookie': '[Redacted]',
              accessToken: '[Redacted]',
              RefreshTOKEN: '[Redacted]',
              newPassword: '[Redacted]',
              user: 'reader',
            },
          },
        ],
        self: '[Circular]',
      },
    });
    expect(original.self).toBe(original);
    expect(original.details[0].fields).toEqual({
      AUTHORIZATION: 'SENTINEL_AUTH',
      Cookie: 'SENTINEL_COOKIE',
      'Set-Cookie': 'SENTINEL_SET_COOKIE',
      accessToken: 'SENTINEL_ACCESS',
      RefreshTOKEN: 'SENTINEL_REFRESH',
      newPassword: 'SENTINEL_PASSWORD',
      user: 'reader',
    });
  });

  it('serializes a frozen aggregate error with a circular member', () => {
    const output: string[] = [];
    const { pinoHttp } = createLoggingParams(config('test', 'info'));
    const logger = pino(pinoHttp, { write: (line) => output.push(line) });
    const error = new AggregateError([], 'Cyclic aggregate');
    error.errors.push(error);
    Object.freeze(error.errors);
    Object.freeze(error);

    logger.error({ err: error });

    expect(output).toHaveLength(1);
    expect(JSON.parse(output[0])).toMatchObject({
      err: {
        type: 'AggregateError',
        message: 'Cyclic aggregate',
        aggregateErrors: ['[Circular]'],
      },
    });
    expect(error.errors[0]).toBe(error);
  });
});
