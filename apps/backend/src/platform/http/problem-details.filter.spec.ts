import { HttpException, Logger, type ArgumentsHost } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { afterEach, expect, it, vi } from 'vitest';
import { ProblemDetailsFilter } from './problem-details.filter.js';

afterEach(() => vi.restoreAllMocks());

it('never logs raw body-parser cause bodies, messages or stacks even on a server failure', () => {
  const adapter = new HttpAdapterHost();
  adapter.httpAdapter = {
    isHeadersSent: () => false,
    setHeader: vi.fn(),
    reply: vi.fn(),
  } as unknown as HttpAdapterHost['httpAdapter'];
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ id: 'fixture-id' }),
      getResponse: () => ({}),
    }),
  } as unknown as ArgumentsHost;
  const error = new HttpException('Parser processing failed', 500, {
    cause: Object.assign(new SyntaxError('SENTINEL_PARSER_MESSAGE'), {
      type: 'entity.parse.failed',
      body: 'SENTINEL_RAW_BODY',
    }),
  });
  const logged = vi
    .spyOn(Logger.prototype, 'error')
    .mockImplementation(() => undefined);
  new ProblemDetailsFilter(adapter).catch(error, host);
  expect(logged).toHaveBeenCalledOnce();
  expect(JSON.stringify(logged.mock.calls)).not.toContain('SENTINEL');
  expect(logged.mock.calls[0][0]).toMatchObject({ requestId: 'fixture-id' });
});
