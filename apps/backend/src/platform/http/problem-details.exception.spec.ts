import { expect, it } from 'vitest';
import { ProblemDetailsException } from './problem-details.exception.js';

it.each([199, 399, 500, 599, 409.5, NaN])(
  'rejects custom detail outside integer 4xx statuses (%s)',
  (status) => {
    expect(
      () => new ProblemDetailsException({ status, detail: 'SENTINEL' }),
    ).toThrow(RangeError);
  },
);

it('preserves the trusted 4xx description and internal-only cause', () => {
  const cause = new Error('Internal');
  const error = new ProblemDetailsException({
    status: 409,
    detail: 'Safe detail.',
    cause,
  });
  expect(error.getStatus()).toBe(409);
  expect(error.cause).toBe(cause);
});
