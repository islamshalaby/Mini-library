import { describe, expect, it } from 'vitest';
import { RuntimeConfigValidationError } from '../config/runtime-config.validation.js';
import { DatabaseConnectionError } from '../database/database-connection.error.js';
import { startupFailureMessage } from './startup-failure-message.js';

describe('startupFailureMessage', () => {
  it('preserves the safe runtime configuration diagnostic verbatim', () => {
    const diagnostic = 'Invalid runtime configuration: HOST: must be nonempty';
    const error = new RuntimeConfigValidationError(diagnostic);

    expect(startupFailureMessage(error, false)).toBe(diagnostic);
  });

  it.each([
    [false, 'Startup failed: unable to initialize application.'],
    [true, 'Startup failed: unable to bind HTTP listener (HOST/PORT).'],
  ])(
    'maps other errors to a fixed diagnostic (binding: %s)',
    (binding, message) => {
      expect(
        startupFailureMessage(new Error('HOST=SENTINEL_9f3k'), binding),
      ).toBe(message);
    },
  );

  it.each([false, true])(
    'names DATABASE_URL for a database failure (binding: %s)',
    (binding) => {
      expect(
        startupFailureMessage(new DatabaseConnectionError(), binding),
      ).toBe(
        'Startup failed: unable to connect to the database (DATABASE_URL).',
      );
    },
  );
});
