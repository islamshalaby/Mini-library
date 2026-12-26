import type { CorsOptions } from '@nestjs/common';

const CORS_ALLOWED_METHODS = ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'];
const CORS_ALLOWED_HEADERS = ['Content-Type', 'Accept', 'X-Request-Id'];
const CORS_EXPOSED_HEADERS = ['x-request-id'];

/**
 * Builds Nest/Express CORS options from validated runtime origins.
 * An empty allowlist disables CORS entirely so `OPTIONS` is not intercepted as `204`.
 * Non-empty allowlists match exact origins through a `Set` without credentials or wildcards.
 */
export function createCorsOptions(
  allowedOrigins: readonly string[],
): CorsOptions {
  if (allowedOrigins.length === 0) {
    return { origin: false };
  }
  const allowed = new Set(allowedOrigins);
  return {
    origin: (requestOrigin, callback) => {
      callback(
        null,
        typeof requestOrigin === 'string' && allowed.has(requestOrigin),
      );
    },
    credentials: false,
    methods: CORS_ALLOWED_METHODS,
    allowedHeaders: CORS_ALLOWED_HEADERS,
    exposedHeaders: CORS_EXPOSED_HEADERS,
  };
}
