import { STATUS_CODES } from 'node:http';
import { HttpException } from '@nestjs/common';
import { ProblemDetailsException } from './problem-details.exception.js';
import { ValidationException } from './validation.exception.js';

const details: Record<number, string> = {
  400: 'The request is invalid or malformed.',
  401: 'Authentication is required.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource was not found.',
  405: 'The HTTP method is not allowed for this resource.',
  409: 'The request conflicts with the current state of the resource.',
  413: 'The request payload exceeds the maximum allowed size.',
  415: 'The request media type, charset, or content encoding is not supported.',
  429: 'Too many requests. Please try again later.',
};

/** Projects only approved text; arbitrary exception response objects never cross HTTP. */
export function mapProblem(exception: unknown) {
  const candidate =
    exception instanceof HttpException ? exception.getStatus() : 500;
  const status =
    Number.isInteger(candidate) && candidate >= 400 && candidate <= 599
      ? candidate
      : 500;
  const generic = {
    type: 'about:blank',
    title: STATUS_CODES[status] ?? 'Unknown Error',
    status,
    detail:
      status === 503
        ? 'The service is temporarily unavailable. Please try again later.'
        : status >= 500
          ? 'An unexpected internal error occurred.'
          : (details[status] ?? 'The request could not be completed.'),
  };
  if (status === 400 && isMalformedJsonException(exception)) {
    return { ...generic, detail: 'The request body is not valid JSON.' };
  }
  if (exception instanceof ValidationException) {
    return {
      ...generic,
      type: 'urn:mini-library:problem:validation-error',
      title: 'Validation Failed',
      detail: 'Request validation failed.',
      ...exception.validation,
    };
  }
  if (exception instanceof ProblemDetailsException && status < 500) {
    return {
      ...generic,
      detail: exception.problem.detail,
      title: exception.problem.title ?? generic.title,
      type: exception.problem.type ?? generic.type,
    };
  }
  return generic;
}

/** Identifies Nest's wrapped JSON parser error without reading its body or message. */
export function isMalformedJsonException(exception: unknown): boolean {
  return (
    exception instanceof HttpException &&
    exception.cause instanceof SyntaxError &&
    'type' in exception.cause &&
    exception.cause.type === 'entity.parse.failed'
  );
}
