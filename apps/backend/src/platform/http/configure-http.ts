import { VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { RuntimeConfig } from '../config/runtime-config.validation.js';
import { HTTP_LOGGING_MIDDLEWARE } from '../logging/logging.tokens.js';
import { createCorsOptions } from './cors-options.js';

/** Configures the shared runtime/test HTTP conventions before initialization. */
export function configureHttp(app: NestExpressApplication): void {
  app.use(app.get(HTTP_LOGGING_MIDDLEWARE));
  app.useSecurityHeaders();
  const config = app.get(ConfigService<RuntimeConfig, true>);
  app.enableCors(
    createCorsOptions(config.get('CORS_ORIGINS', { infer: true })),
  );
  const limit = config.get('BODY_LIMIT', { infer: true });
  app.useBodyParser('json', { limit });
  app.useBodyParser('urlencoded', { limit, extended: true });
  app.setGlobalPrefix('api', { exclude: ['health/live', 'health/ready'] });
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
}
