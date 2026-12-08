import {
  Module,
  NotFoundException,
  StandardSchemaValidationPipe,
  type OnModuleInit,
} from '@nestjs/common';
import { APP_FILTER, APP_PIPE, HttpAdapterHost } from '@nestjs/core';
import { ValidationException } from './validation.exception.js';
import { ProblemDetailsFilter } from './problem-details.filter.js';

/** Owns the application-wide HTTP error boundary and validation policy. */
@Module({
  providers: [
    {
      provide: APP_PIPE,
      useFactory: () =>
        new StandardSchemaValidationPipe({
          exceptionFactory: (issues) => new ValidationException(issues),
        }),
    },
    { provide: APP_FILTER, useClass: ProblemDetailsFilter },
  ],
})
export class HttpModule implements OnModuleInit {
  constructor(private readonly adapterHost: HttpAdapterHost) {}

  /** Forwards unmatched paths anywhere to Nest's shared exception boundary. */
  onModuleInit(): void {
    this.adapterHost.httpAdapter.use(
      (_request: unknown, _response: unknown, next: (error: unknown) => void) =>
        next(new NotFoundException()),
    );
  }
}
