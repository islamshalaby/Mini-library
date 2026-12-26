import { RuntimeConfigValidationError } from '../config/runtime-config.validation.js';
import { DatabaseConnectionError } from '../database/database-connection.error.js';

/**
 * Preserves value-free configuration diagnostics, names `DATABASE_URL` for a
 * database failure in either phase, and classifies other errors by startup
 * phase without exposing their messages or stacks.
 */
export function startupFailureMessage(
  error: unknown,
  binding: boolean,
): string {
  if (error instanceof RuntimeConfigValidationError) return error.message;
  if (error instanceof DatabaseConnectionError) {
    return 'Startup failed: unable to connect to the database (DATABASE_URL).';
  }

  return binding
    ? 'Startup failed: unable to bind HTTP listener (HOST/PORT).'
    : 'Startup failed: unable to initialize application.';
}
