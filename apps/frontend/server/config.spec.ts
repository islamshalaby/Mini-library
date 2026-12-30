import { describe, expect, it } from 'vitest';
import {
  FrontendConfigValidationError,
  validateFrontendConfig,
} from './config.ts';

describe('validateFrontendConfig', () => {
  it('applies loopback and port 5173 defaults when settings are absent', () => {
    expect(validateFrontendConfig({}, 'production')).toEqual({
      host: '127.0.0.1',
      port: 5173,
      mode: 'production',
    });
    expect(validateFrontendConfig({}, 'development')).toEqual({
      host: '127.0.0.1',
      port: 5173,
      mode: 'development',
    });
  });

  it('accepts valid explicit HOST, PORT, and matching NODE_ENV values', () => {
    expect(
      validateFrontendConfig(
        { HOST: 'localhost', PORT: '1', NODE_ENV: 'production' },
        'production',
      ),
    ).toEqual({
      host: 'localhost',
      port: 1,
      mode: 'production',
    });

    expect(
      validateFrontendConfig(
        { HOST: '::1', PORT: '65535', NODE_ENV: 'development' },
        'development',
      ),
    ).toEqual({
      host: '::1',
      port: 65535,
      mode: 'development',
    });
  });

  it.each([
    '',
    ' ',
    '   ',
    '0',
    '05173',
    '65536',
    '-1',
    '+5173',
    '5173.0',
    '5173 ',
    ' 5173',
    '5173\n',
    'abc',
  ])('rejects invalid PORT %j without repeating its value', (badPort) => {
    let caught: unknown;
    try {
      validateFrontendConfig({ PORT: badPort }, 'production');
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(FrontendConfigValidationError);
    const message = (caught as Error).message;
    expect(message).toContain('PORT');
    if (badPort.trim().length > 0) {
      expect(message).not.toContain(badPort);
    }
  });

  it.each(['', ' ', '   ', 'bad\n', 'bad\0'])(
    'rejects invalid HOST %j without repeating its value',
    (badHost) => {
      let caught: unknown;
      try {
        validateFrontendConfig({ HOST: badHost }, 'production');
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(FrontendConfigValidationError);
      const message = (caught as Error).message;
      expect(message).toContain('HOST');
      if (badHost.trim().length > 0) {
        expect(message).not.toContain(badHost);
      }
    },
  );

  it.each([
    ['development', 'production'],
    ['production', 'development'],
    ['development', 'test'],
    ['production', 'test'],
    ['development', ''],
    ['production', 'SECRET_ENV_VALUE'],
  ] as const)(
    'rejects conflicting NODE_ENV in %s mode without repeating its value',
    (mode, nodeEnv) => {
      let caught: unknown;
      try {
        validateFrontendConfig({ NODE_ENV: nodeEnv }, mode);
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(FrontendConfigValidationError);
      const message = (caught as Error).message;
      expect(message).toContain('NODE_ENV');
      expect(message).toContain('conflict');
      if (nodeEnv.length > 0) {
        expect(message).not.toContain(nodeEnv);
      }
    },
  );

  it('reports every invalid setting together without leaking any value', () => {
    const sentinelPort = 'SENTINEL_PORT_91x';
    const sentinelEnv = 'SENTINEL_ENV_42z';
    let caught: unknown;
    try {
      validateFrontendConfig(
        { HOST: '', PORT: sentinelPort, NODE_ENV: sentinelEnv },
        'production',
      );
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(FrontendConfigValidationError);
    const message = (caught as Error).message;
    expect(message).toContain('HOST');
    expect(message).toContain('PORT');
    expect(message).toContain('NODE_ENV');
    expect(message).not.toContain(sentinelPort);
    expect(message).not.toContain(sentinelEnv);
  });
});
