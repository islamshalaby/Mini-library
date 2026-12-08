import {
  ArgumentsHost,
  Catch,
  Logger,
  type ExceptionFilter,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { Request, Response } from 'express';
import { sanitizeLogValue } from '../logging/sanitize-log-value.js';
import {
  isMalformedJsonException,
  mapProblem,
} from './problem-details.mapping.js';

/** Singleton HTTP boundary: never serializes raw exceptions or request input. */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  /** Replies with the approved envelope and records sanitized server failures. */
  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const problem = mapProblem(exception);
    const requestId = request.id;
    if (problem.status >= 500) {
      this.logger.error({
        err: isMalformedJsonException(exception)
          ? { type: 'MalformedJsonError' }
          : sanitizeLogValue(exception),
        requestId,
      });
    }
    const adapter = this.adapterHost.httpAdapter;
    if (adapter.isHeadersSent(response)) {
      adapter.end(response);
      return;
    }
    adapter.setHeader(response, 'Content-Type', 'application/problem+json');
    adapter.reply(
      response,
      { ...problem, instance: `urn:uuid:${requestId}`, requestId },
      problem.status,
    );
  }
}
