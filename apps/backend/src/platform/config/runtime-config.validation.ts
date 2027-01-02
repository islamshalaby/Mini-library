import { z } from 'zod';

/** C0, DEL and C1, for both the raw and the decoded database URL. */
const CONTROL_CHARACTER = /\p{Cc}/u;
/**
 * The only query parameters a database URL may carry. `pg` reads many more,
 * some of which redirect the connection or break inside the driver.
 */
const DATABASE_URL_PARAMETERS = [
  'sslmode',
  'sslrootcert',
  'sslcert',
  'sslkey',
  'application_name',
];

/**
 * Returns true for a `postgres:`/`postgresql:` URL with a host, one database
 * name, when present a port from 1 through 65535 without leading zeros, and at
 * most one of each parameter in `DATABASE_URL_PARAMETERS`.
 * The raw text is checked first, because `URL` strips or normalizes characters,
 * ports and path segments, and an unencoded `#` in a password silently cuts the
 * URL short. Decoded control characters are refused, because a NUL ends a value
 * in the PostgreSQL startup packet, and so is a `%` escape that cannot be
 * decoded, which makes the driver parser re-encode the whole URL.
 */
function isPostgresUrl(value: string): boolean {
  if (CONTROL_CHARACTER.test(value) || /[\s#]/.test(value)) return false;
  if (!/^postgres(?:ql)?:\/\//i.test(value)) return false;
  const afterScheme = value.slice(value.indexOf('//') + 2);
  const [authority] = afterScheme.split(/[/?]/, 1);
  const [path] = afterScheme.slice(authority.length).split('?', 1);
  if (!/^\/[^/]+$/.test(path)) return false;
  const hostAndPort = authority.slice(authority.lastIndexOf('@') + 1);
  // Skips the colons of a bracketed IPv6 host.
  const port = hostAndPort
    .slice(hostAndPort.lastIndexOf(']') + 1)
    .split(':')[1];
  if (port !== undefined && !/^[1-9][0-9]*$/.test(port)) return false;
  try {
    const url = new URL(value);
    const names = [...url.searchParams.keys()];
    if (
      new Set(names).size !== names.length ||
      !names.every((name) => DATABASE_URL_PARAMETERS.includes(name))
    ) {
      return false;
    }
    const { username, password, hostname, pathname, search } = url;
    // The driver percent-decodes these parts; a bad escape throws here.
    const decoded = [username, password, hostname, pathname, search].map(
      (part) => decodeURIComponent(part),
    );
    if (decoded.some((part) => CONTROL_CHARACTER.test(part))) return false;
    // A dot segment leaves no database name behind.
    return hostname.length > 0 && pathname.length > 1;
  } catch {
    return false;
  }
}

/** Backend-private schema. Defaults apply to undefined, never explicit empty values. */
export const runtimeConfigSchema = z.object({
  // Secret and required: there is deliberately no default.
  DATABASE_URL: z.string().refine(isPostgresUrl),
  // Canonical decimal only: no sign, whitespace, leading zeros or other notation.
  PORT: z
    .string()
    .regex(/^[1-9][0-9]*$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(65535))
    .default(3000),
  BODY_LIMIT: z
    .string()
    .refine((value) => {
      if (!/^[1-9][0-9]*(?:kb|mb)$/.test(value) || value.endsWith('\n'))
        return false;
      const amount = Number(value.slice(0, -2));
      return (
        Number.isSafeInteger(amount) &&
        amount <= (value.endsWith('mb') ? 5 : 5120)
      );
    })
    .default('100kb'),
  HOST: z.string().min(1).default('127.0.0.1'),
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace'])
    .default('info'),
});

export type RuntimeConfig = z.output<typeof runtimeConfigSchema>;

/** A diagnostic constructed exclusively from fixed setting names and reasons. */
export class RuntimeConfigValidationError extends Error {}

const safeReasons = {
  PORT: 'must be a decimal integer from 1 through 65535',
  BODY_LIMIT:
    'must be a canonical positive integer with lowercase kb or mb and at most 5 MiB',
  HOST: 'must be nonempty',
  NODE_ENV: 'must be development, test or production',
  LOG_LEVEL: 'must be one of fatal, error, warn, info, debug or trace',
  DATABASE_URL: 'must be a PostgreSQL connection URL',
} as const;

/**
 * Validates declared settings and strips unrelated OS variables.
 * @returns Normalized settings, including numeric PORT and absent-only defaults.
 * @throws Error with fixed setting-specific reasons, never Zod messages or inputs.
 */
export function validateRuntimeConfig(
  input: Record<string, unknown>,
): RuntimeConfig {
  const result = runtimeConfigSchema.safeParse(input);
  if (!result.success) {
    const failed = new Set(result.error.issues.map((issue) => issue.path[0]));
    const reasons = (Object.keys(safeReasons) as (keyof RuntimeConfig)[])
      .filter((key) => failed.has(key))
      .map((key) => `${key}: ${safeReasons[key]}`);
    throw new RuntimeConfigValidationError(
      `Invalid runtime configuration: ${reasons.join('; ')}`,
    );
  }
  return result.data;
}
