import type { StandardSchemaValidationPipeOptions } from '@nestjs/common';

export type ValidationIssues = readonly (Parameters<
  NonNullable<StandardSchemaValidationPipeOptions['exceptionFactory']>
>[0][number] & { code?: string })[];

const messages = {
  invalid_type: 'Value is missing or has an invalid type.',
  too_small: 'Value is below the minimum allowed size or range.',
  too_big: 'Value exceeds the maximum allowed size or range.',
  invalid_format: 'Value has an invalid format.',
  not_multiple_of: 'Value must be a valid multiple of the required step.',
  unrecognized_field: 'Unrecognized field is not allowed.',
  invalid_value: 'Value is not an allowed option.',
  invalid_union: 'Value does not match any allowed format or variant.',
  invalid_key: 'Object contains an invalid key.',
  invalid_element: 'Collection contains an invalid element.',
  custom_validation: 'Value failed validation.',
  invalid_input: 'Value is invalid.',
} as const;

type ValidationCode = keyof typeof messages;
const codes: Readonly<Record<string, ValidationCode>> = {
  invalid_type: 'invalid_type',
  too_small: 'too_small',
  too_big: 'too_big',
  invalid_format: 'invalid_format',
  not_multiple_of: 'not_multiple_of',
  unrecognized_keys: 'unrecognized_field',
  invalid_value: 'invalid_value',
  invalid_union: 'invalid_union',
  invalid_key: 'invalid_key',
  invalid_element: 'invalid_element',
  custom: 'custom_validation',
};

export interface ValidationError {
  path: string;
  code: ValidationCode;
  message: string;
}

/** Maps only allowlisted codes and bounded paths; overlong paths drop the issue. */
export function mapValidationErrors(issues: ValidationIssues): {
  errors: ValidationError[];
  errorsTruncated?: true;
} {
  const errors: ValidationError[] = [];
  let dropped = false;
  for (const issue of issues) {
    if (errors.length === 25) {
      dropped = true;
      break;
    }
    const code =
      issue.code && Object.hasOwn(codes, issue.code)
        ? codes[issue.code]
        : 'invalid_input';
    const segments = (issue.path ?? []).map((segment) =>
      segment !== null && typeof segment === 'object' ? segment.key : segment,
    );
    if (code === 'invalid_key') segments.pop();
    const path = segments.map(String).join('.');
    if (segments.length > 16 || path.length > 128) {
      dropped = true;
      continue;
    }
    errors.push({ path, code, message: messages[code] });
  }
  return { errors, ...(dropped ? { errorsTruncated: true } : {}) };
}
