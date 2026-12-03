import { RuntimeConfigValidationError } from '../config/runtime-config.validation.js';

/**
 * Preserves value-free configuration diagnostics and classifies other errors
 * by startup phase without exposing their messages or stacks.
 */
export function startupFailureMessage(
  error: unknown,
  binding: boolean,
): string {
  if (error instanceof RuntimeConfigValidationError) return error.message;

  return binding
    ? 'Startup failed: unable to bind HTTP listener (HOST/PORT).'
    : 'Startup failed: unable to initialize application.';
}
