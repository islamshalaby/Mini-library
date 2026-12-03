import { ConsoleLogger, Logger } from '@nestjs/common';
import { afterEach, expect, it, vi } from 'vitest';
import { reportStartupFailure } from './report-startup-failure.js';

const savedExitCode = process.exitCode;

afterEach(() => {
  process.exitCode = savedExitCode;
  vi.restoreAllMocks();
});

it('discards buffered errors, reports only the safe diagnostic and restores logging', () => {
  const logger = new ConsoleLogger();
  const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
  const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  Logger.overrideLogger(logger);
  Logger.attachBuffer();
  Logger.error('HOST=SENTINEL_9f3k');

  reportStartupFailure(
    'Startup failed: unable to initialize application.',
    logger,
  );

  expect(error).not.toHaveBeenCalled();
  expect(stderr).toHaveBeenCalledExactlyOnceWith(
    'Startup failed: unable to initialize application.\n',
  );
  expect(process.exitCode).toBe(1);
  Logger.error('Runtime error');
  expect(error).toHaveBeenCalledExactlyOnceWith('Runtime error');
});
