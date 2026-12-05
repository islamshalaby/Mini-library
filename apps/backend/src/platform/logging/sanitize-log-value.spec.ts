import { describe, expect, it } from 'vitest';
import { sanitizeLogValue } from './sanitize-log-value.js';

describe('structured log redaction', () => {
  it.each([
    'password',
    'newPassword',
    'passwordHash',
    'password_hash',
    'PASSWORD-HASH',
    'userPasswordHash',
    'PASSWD',
    'dbPasswd',
    'passphrase',
    'keyPassphrase',
    'token',
    'refreshTOKEN',
    'secret',
    'client_secret',
    'clientSecret',
    'api-key',
    'x-api-key',
    'API_KEY',
    'apiKey',
    'private-key',
    'sshPrivateKey',
    'authorization',
    'PROXY-AUTHORIZATION',
    'cookie',
    'sessionCookies',
    'set-cookie',
    'credential',
    'loginCredentials',
    'session-id',
    'session_id',
    'sessionId',
  ])('redacts credential key %s', (key) => {
    expect(sanitizeLogValue({ [key]: 'SENTINEL' })).toEqual({
      [key]: '[Redacted]',
    });
  });

  it.each([
    'tokenizer',
    'author',
    'keyboard',
    'secretary',
    'cookieName',
    'credentialType',
  ])('preserves unrelated key %s', (key) => {
    expect(sanitizeLogValue({ [key]: 'visible' })).toEqual({
      [key]: 'visible',
    });
  });
});

/** Builds a chain with a known number of edges from its root to its value. */
function nested(depth: number, value: unknown): unknown {
  for (let level = 0; level < depth; level++) value = { next: value };
  return value;
}

describe('structured log traversal bounds', () => {
  it('keeps values at depth eight and replaces deeper values', () => {
    expect(sanitizeLogValue(nested(8, 'visible'))).toEqual(
      nested(8, 'visible'),
    );
    expect(sanitizeLogValue(nested(10, 'SENTINEL'))).toEqual(
      nested(9, '[MaxDepth]'),
    );
  });

  it('uses the depth marker for a credential value beyond the depth limit', () => {
    expect(sanitizeLogValue(nested(8, { password: 'SENTINEL' }))).toEqual(
      nested(8, { password: '[MaxDepth]' }),
    );
  });

  it('visits at most 256 nodes per call across nested arrays and objects', () => {
    const input = { entries: Array.from({ length: 300 }, (_, index) => index) };
    const expected = {
      entries: [...input.entries.slice(0, 254), '[Truncated]'],
    };
    expect(sanitizeLogValue(input)).toEqual(expected);
    expect(sanitizeLogValue(input)).toEqual(expected);
  });

  it.each([
    ['Buffer', Buffer.from('SENTINEL')],
    ['ArrayBuffer', new ArrayBuffer(8)],
    ['typed array', new Uint8Array([1, 2, 3])],
    ['DataView', new DataView(new ArrayBuffer(8))],
  ])('replaces %s without enumerating its contents', (_name, binary) => {
    expect(sanitizeLogValue({ binary })).toEqual({ binary: '[Binary]' });
  });

  it('skips accessor getters on objects and arrays', () => {
    const entries = ['visible'];
    Object.defineProperty(entries, '1', {
      enumerable: true,
      get() {
        throw new Error('Array getter ran');
      },
    });
    const value = {
      entries,
      get lazy() {
        throw new Error('Object getter ran');
      },
    };
    const sanitized = sanitizeLogValue(value);
    expect(sanitized).toEqual({ entries: ['visible', undefined] });
  });

  it('bounds visits to accessor properties without evaluating them', () => {
    const input = {};
    for (let index = 0; index < 256; index++) {
      Object.defineProperty(input, `field${index}`, {
        enumerable: true,
        get() {
          throw new Error('Object getter ran');
        },
      });
    }
    Object.defineProperty(input, 'tail', {
      value: 'SENTINEL',
      enumerable: true,
    });
    expect(sanitizeLogValue(input)).toEqual({ field255: '[Truncated]' });
  });

  it('preserves the stack and message of a null-prototype Error', () => {
    const error = new Error('Failure');
    Object.setPrototypeOf(error, null);
    expect(sanitizeLogValue(error)).toMatchObject({
      type: 'Error',
      message: 'Failure',
      stack: expect.stringContaining('Error: Failure'),
    });
  });
});
