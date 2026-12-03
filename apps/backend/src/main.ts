import { ConsoleLogger, Logger, type INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import {
  RuntimeConfigValidationError,
  type RuntimeConfig,
} from './platform/config/runtime-config.validation.js';

/**
 * Validates before listening and binds only the provider's normalized HOST/PORT.
 * Startup failures exit unsuccessfully without framework errors/stacks exposing inputs.
 * Dynamic import keeps configuration-module evaluation inside the safe error boundary.
 */
async function bootstrap(): Promise<void> {
  let app: INestApplication | undefined;
  let binding = false;
  const logger = new ConsoleLogger();
  Logger.attachBuffer();
  try {
    const { AppModule } = await import('./app.module.js');
    // Do not auto-flush initialization or bind errors: they may contain inputs.
    app = await NestFactory.create(AppModule, {
      bufferLogs: true,
      autoFlushLogs: false,
      abortOnError: false,
    });
    const config = app.get(ConfigService<RuntimeConfig, true>);
    binding = true;
    await app.listen(
      config.get('PORT', { infer: true }),
      config.get('HOST', { infer: true }),
    );
    app.useLogger(logger);
    app.flushLogs();
  } catch (error: unknown) {
    const message =
      error instanceof RuntimeConfigValidationError
        ? error.message
        : binding
          ? 'Startup failed: unable to bind HTTP listener (HOST/PORT).'
          : 'Startup failed: unable to initialize application.';
    await app?.close().catch(() => undefined);
    // Discard buffered failure/cleanup logs under a disabled sink, then restore it.
    Logger.overrideLogger(false);
    Logger.flush();
    Logger.overrideLogger(logger);
    process.stderr.write(`${message}\n`);
    process.exitCode = 1;
  }
}
await bootstrap();
