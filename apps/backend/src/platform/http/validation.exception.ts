import { HttpException } from '@nestjs/common';
import {
  mapValidationErrors,
  type ValidationIssues,
} from './validation-errors.js';

/** Carries only bounded, safe validation metadata to the HTTP boundary. */
export class ValidationException extends HttpException {
  readonly validation;

  constructor(issues: ValidationIssues) {
    super('Request validation failed.', 400);
    this.validation = mapValidationErrors(issues);
  }
}
