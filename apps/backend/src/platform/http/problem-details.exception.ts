import { HttpException } from '@nestjs/common';

export interface ProblemDetailsOptions {
  status: number;
  detail: string;
  title?: string;
  type?: string;
  cause?: unknown;
}

/** Opts trusted application code into a safe custom client error; rejects non-4xx statuses. */
export class ProblemDetailsException extends HttpException {
  constructor(readonly problem: ProblemDetailsOptions) {
    if (
      !Number.isInteger(problem.status) ||
      problem.status < 400 ||
      problem.status >= 500
    ) {
      throw new RangeError('ProblemDetailsException requires a 4xx status.');
    }
    super(problem.detail, problem.status, { cause: problem.cause });
  }
}
