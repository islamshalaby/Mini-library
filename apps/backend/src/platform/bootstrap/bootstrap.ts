import { ConsoleLogger, Logger, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { RuntimeConfig } from '../config/runtime-config.validation.js';
import { reportStartupFailure } from './report-startup-failure.js';
import { startupFailureMessage } from './startup-failure-message.js';

/**
 * Starts Nest using the validated bind address and flushes logs after listening.
 * Keeps configuration evaluation inside the safe failure boundary so invalid
 * settings prevent application creation and never reach framework diagnostics.
 */
export async function bootstrap(): Promise<void> {
  let app: INestApplication | undefined;
  let binding = false;
  const logger = new ConsoleLogger();
  Logger.attachBuffer();
  try {
    const { AppModule } = await import('../../app.module.js');
    // Do not auto-flush initialization or bind errors: they may contain inputs.
    app = await NestFactory.create(AppModule, {
      bufferLogs: true,
      autoFlushLogs: false,
      abortOnError: false,
    });
    const config = app.get(ConfigService<RuntimeConfig, true>);
    app.enableShutdownHooks();
    binding = true;
    await app.listen(
      config.get('PORT', { infer: true }),
      config.get('HOST', { infer: true }),
    );
    app.useLogger(logger);
    app.flushLogs();
  } catch (error: unknown) {
    const message = startupFailureMessage(error, binding);
    await app?.close().catch(() => undefined);
    reportStartupFailure(message, logger);
  }
}
