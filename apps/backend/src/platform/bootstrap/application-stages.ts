import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import type { RuntimeConfig } from '../config/runtime-config.validation.js';
import type { BindHttpListener } from './run-startup-safely.js';

/**
 * Loads AppModule on demand so runtime config validation runs inside the
 * startup boundary. Keeps Nest errors buffered and lets that boundary handle
 * creation failures.
 */
export async function createApplication(): Promise<INestApplication> {
  const { AppModule } = await import('../../app.module.js');
  return NestFactory.create(AppModule, {
    bufferLogs: true,
    autoFlushLogs: false,
    abortOnError: false,
  });
}

/** Enables Nest lifecycle shutdown hooks for runtime and test applications. */
export function configureApplication(app: INestApplication): void {
  app.enableShutdownHooks();
}

/** Resolves the configuration provider before binding to its validated address. */
export async function startHttpServer(
  app: INestApplication,
  bind: BindHttpListener,
): Promise<void> {
  const config = app.get(ConfigService<RuntimeConfig, true>);
  await bind(() =>
    app.listen(
      config.get('PORT', { infer: true }),
      config.get('HOST', { infer: true }),
    ),
  );
}

/** Installs the logger and flushes buffered Nest output once HTTP is listening. */
export function activateStartupLogger(app: INestApplication): void {
  app.useLogger(app.get(Logger));
  app.flushLogs();
}
