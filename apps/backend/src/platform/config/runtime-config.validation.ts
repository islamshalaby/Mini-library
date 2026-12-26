import { z } from 'zod';

const EXACT_HTTP_ORIGIN = /^https?:\/\/([^/?#@\\]+)$/i;

/** Returns true when a string contains any ASCII control character. */
function hasControlCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

/**
 * Parses a comma-separated list of exact `http`/`https` origins into unique
 * canonical `URL.origin` strings while preserving first-seen order.
 * Returns `null` for any malformed entry or empty segment.
 */
function parseCorsOrigins(value: string): string[] | null {
  if (hasControlCharacter(value)) return null;
  const origins = new Set<string>();
  for (const part of value.split(',')) {
    const entry = part.replace(/^ +| +$/g, '');
    if (
      entry.length === 0 ||
      entry.includes('*') ||
      entry.endsWith(':') ||
      /\s/.test(entry) ||
      !EXACT_HTTP_ORIGIN.test(entry)
    ) {
      return null;
    }
    let url: URL;
    try {
      url = new URL(entry);
    } catch {
      return null;
    }
    if (
      (url.protocol !== 'http:' && url.protocol !== 'https:') ||
      url.hostname.length === 0 ||
      url.username.length > 0 ||
      url.password.length > 0 ||
      url.search.length > 0 ||
      url.hash.length > 0 ||
      url.pathname !== '/' ||
      url.port === '0'
    ) {
      return null;
    }
    origins.add(url.origin);
  }
  return [...origins];
}

/** Backend-private schema. Defaults apply to undefined, never explicit empty values. */
export const runtimeConfigSchema = z.object({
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
  CORS_ORIGINS: z
    .string()
    .transform((value, ctx) => {
      const parsed = parseCorsOrigins(value);
      if (parsed === null) {
        ctx.addIssue({ code: 'custom' });
        return z.NEVER;
      }
      return parsed;
    })
    .default(() => []),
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
  CORS_ORIGINS: 'must be a comma-separated list of exact http or https origins',
  HOST: 'must be nonempty',
  NODE_ENV: 'must be development, test or production',
  LOG_LEVEL: 'must be one of fatal, error, warn, info, debug or trace',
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
