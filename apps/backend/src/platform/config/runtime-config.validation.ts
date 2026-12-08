import { z } from 'zod';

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
