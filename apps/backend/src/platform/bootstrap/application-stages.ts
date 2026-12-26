import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { configureHttp } from '../http/configure-http.js';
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
export async function createApplication(): Promise<NestExpressApplication> {
  const { AppModule } = await import('../../app.module.js');
  return NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    autoFlushLogs: false,
    abortOnError: false,
  });
}

/** Enables shutdown hooks and applies shared HTTP configuration through configureHttp. */
export function configureApplication(app: NestExpressApplication): void {
  app.enableShutdownHooks();
  configureHttp(app);
}

/**
 * Initializes the application, then binds it to the validated address.
 * Initialization runs before the bind phase so that a failing startup
 * dependency is never reported as a HOST/PORT problem.
 */
export async function startHttpServer(
  app: INestApplication,
  bind: BindHttpListener,
): Promise<void> {
  const config = app.get(ConfigService<RuntimeConfig, true>);
  await app.init();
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
