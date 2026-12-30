import { z } from 'zod';

export type FrontendMode = 'development' | 'production';

export interface FrontendConfig {
  host: string;
  port: number;
  mode: FrontendMode;
}

/** A diagnostic constructed exclusively from fixed setting names and reasons. */
export class FrontendConfigValidationError extends Error {}

const CONTROL_CHARACTER = /\p{Cc}/u;

const frontendConfigSchema = z.object({
  HOST: z
    .string()
    .refine(
      (value) => value.trim().length > 0 && !CONTROL_CHARACTER.test(value),
    )
    .default('127.0.0.1'),
  // Canonical decimal only: no sign, whitespace, leading zeros, or other notation.
  PORT: z
    .string()
    .regex(/^[1-9][0-9]*$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(65535))
    .default(5173),
});

const safeReasons = {
  HOST: 'must be nonempty',
  PORT: 'must be a decimal integer from 1 through 65535',
  NODE_ENV: 'conflicts with the requested server mode',
} as const;

type SettingName = keyof typeof safeReasons;

/**
 * Validates HOST, PORT, and NODE_ENV compatibility against the launcher mode.
 * Defaults apply only when a setting is absent (`undefined`), never empty strings.
 * Throws fixed setting-specific reasons without repeating input values.
 */
export function validateFrontendConfig(
  input: Record<string, unknown>,
  mode: FrontendMode,
): FrontendConfig {
  const parsed = frontendConfigSchema.safeParse({
    HOST: input.HOST,
    PORT: input.PORT,
  });
  const failed = new Set<SettingName>();

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === 'HOST' || key === 'PORT') {
        failed.add(key);
      }
    }
  }

  if (input.NODE_ENV !== undefined && input.NODE_ENV !== mode) {
    failed.add('NODE_ENV');
  }

  if (failed.size > 0) {
    const reasons = (Object.keys(safeReasons) as SettingName[])
      .filter((key) => failed.has(key))
      .map((key) => `${key}: ${safeReasons[key]}`);
    throw new FrontendConfigValidationError(
      `Invalid frontend configuration: ${reasons.join('; ')}`,
    );
  }

  if (!parsed.success) {
    throw new FrontendConfigValidationError('Invalid frontend configuration');
  }

  return {
    host: parsed.data.HOST,
    port: parsed.data.PORT,
    mode,
  };
}
