import { Logger, type LoggerService } from '@nestjs/common';

/**
 * Discards buffered Nest output, restores the logger, and reports the safe
 * diagnostic to stderr while marking the process for an unsuccessful exit.
 */
export function reportStartupFailure(
  message: string,
  logger: LoggerService,
): void {
  Logger.overrideLogger(false);
  Logger.flush();
  Logger.overrideLogger(logger);
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
}
