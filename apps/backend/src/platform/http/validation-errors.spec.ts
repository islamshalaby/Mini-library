import { expect, it } from 'vitest';
import {
  mapValidationErrors,
  type ValidationIssues,
} from './validation-errors.js';

const cases = [
  ['invalid_type', 'invalid_type', 'Value is missing or has an invalid type.'],
  [
    'too_small',
    'too_small',
    'Value is below the minimum allowed size or range.',
  ],
  ['too_big', 'too_big', 'Value exceeds the maximum allowed size or range.'],
  ['invalid_format', 'invalid_format', 'Value has an invalid format.'],
  [
    'not_multiple_of',
    'not_multiple_of',
    'Value must be a valid multiple of the required step.',
  ],
  [
    'unrecognized_keys',
    'unrecognized_field',
    'Unrecognized field is not allowed.',
  ],
  ['invalid_value', 'invalid_value', 'Value is not an allowed option.'],
  [
    'invalid_union',
    'invalid_union',
    'Value does not match any allowed format or variant.',
  ],
  ['invalid_key', 'invalid_key', 'Object contains an invalid key.'],
  [
    'invalid_element',
    'invalid_element',
    'Collection contains an invalid element.',
  ],
  ['custom', 'custom_validation', 'Value failed validation.'],
  ['new_unknown_code', 'invalid_input', 'Value is invalid.'],
];

it.each(cases)('maps %s to fixed allowlisted text', (input, code, message) => {
  const issues = [
    {
      code: input,
      path: [],
      message: 'SENTINEL_MESSAGE',
      keys: ['SENTINEL_KEY'],
      pattern: 'SENTINEL_PATTERN',
    },
  ];
  expect(mapValidationErrors(issues)).toEqual({
    errors: [{ path: '', code, message }],
  });
});

it('formats dotted array paths and Standard Schema key objects', () => {
  expect(
    mapValidationErrors([
      { code: 'too_small', path: [{ key: 'items' }, 0, 'title'], message: '' },
    ] as ValidationIssues).errors[0].path,
  ).toBe('items.0.title');
});

it('formats a null path segment without reading it as a key object', () => {
  const issues = [
    { code: 'invalid_type', path: ['items', null, 'title'], message: '' },
  ] as unknown as ValidationIssues;

  expect(mapValidationErrors(issues)).toEqual({
    errors: [
      {
        path: 'items.null.title',
        code: 'invalid_type',
        message: 'Value is missing or has an invalid type.',
      },
    ],
  });
});

it('drops the final invalid record key rather than reflecting it', () => {
  expect(
    mapValidationErrors([
      { code: 'invalid_key', path: ['records', 'SENTINEL_KEY'], message: '' },
    ]).errors[0].path,
  ).toBe('records');
});

it('keeps 25 issues and reports only actual issue omission', () => {
  const issues = Array.from({ length: 26 }, () => ({
    code: 'custom',
    message: '',
  }));
  expect(mapValidationErrors(issues.slice(0, 25)).errors).toHaveLength(25);
  expect(mapValidationErrors(issues.slice(0, 25))).not.toHaveProperty(
    'errorsTruncated',
  );
  expect(mapValidationErrors(issues)).toMatchObject({ errorsTruncated: true });
  expect(mapValidationErrors(issues).errors).toHaveLength(25);
});

it('accepts boundary paths and drops paths beyond 16 segments or 128 characters', () => {
  const paths = [
    Array(16).fill('a'),
    ['a'.repeat(128)],
    Array(17).fill('a'),
    ['a'.repeat(129)],
  ];
  expect(
    mapValidationErrors(
      paths.map((path) => ({ path, message: '', code: 'custom' })),
    ),
  ).toEqual({
    errors: [
      {
        path: Array(16).fill('a').join('.'),
        code: 'custom_validation',
        message: 'Value failed validation.',
      },
      {
        path: 'a'.repeat(128),
        code: 'custom_validation',
        message: 'Value failed validation.',
      },
    ],
    errorsTruncated: true,
  });
});

it.each([
  'custom_validation',
  'unrecognized_field',
  '__proto__',
  'constructor',
])('treats unknown source code %s as invalid_input', (code) => {
  expect(mapValidationErrors([{ code, message: 'SENTINEL' }]).errors).toEqual([
    { path: '', code: 'invalid_input', message: 'Value is invalid.' },
  ]);
});
