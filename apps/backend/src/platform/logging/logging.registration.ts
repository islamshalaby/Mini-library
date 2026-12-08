import { ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import {
  pino,
  type Bindings,
  type ChildLoggerOptions,
  type Logger,
} from 'pino';
import type { Options } from 'pino-http';
import { RuntimeConfigModule } from '../config/config.module.js';
import type { RuntimeConfig } from '../config/runtime-config.validation.js';
import { generateHttpRequestId } from '../http/request-id.js';
import {
  serializeHttpRequest,
  serializeHttpResponse,
} from '../http/request-log.js';
import {
  sanitizeLogBindings,
  sanitizeLogFields,
  sanitizeLogValue,
} from './sanitize-log-value.js';

/** Builds the Pino HTTP options from validated application settings. */
export function createLoggingParams(
  config: ConfigService<RuntimeConfig, true>,
): { pinoHttp: Options; useExisting: true } {
  const pinoHttp: Options = {
    level: config.get('LOG_LEVEL', { infer: true }),
    genReqId: generateHttpRequestId,
    // Give the sanitizer the original Error before Pino's error serializer can tag it.
    wrapSerializers: false,
    formatters: { log: sanitizeLogFields, bindings: sanitizeLogBindings },
    serializers: {
      req: serializeHttpRequest,
      res: serializeHttpResponse,
      err: sanitizeLogValue,
      error: sanitizeLogValue,
    },
    redact: {
      censor: '[Redacted]',
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        'req.headers["proxy-authorization"]',
        'res.headers["set-cookie"]',
        'password',
        'token',
        '*.password',
        '*.token',
        '*.*.password',
        '*.*.token',
        '*.*.*.password',
        '*.*.*.token',
      ],
    },
  };
  if (config.get('NODE_ENV', { infer: true }) === 'development') {
    pinoHttp.transport = { target: 'pino-pretty' };
  }
  return { pinoHttp, useExisting: true };
}

/** Creates the shared Pino logger and retains binding redaction on its descendants. */
function createRegisteredLoggingParams(
  config: ConfigService<RuntimeConfig, true>,
): { pinoHttp: Options; useExisting: true } {
  const { pinoHttp } = createLoggingParams(config);
  const logger = pino(pinoHttp);
  const createChild = logger.child;
  // Pino resets the binding formatter unless the child receives it explicitly.
  logger.child = function <Levels extends string = never>(
    this: Logger,
    bindings: Bindings,
    options?: ChildLoggerOptions<Levels>,
  ) {
    return (createChild<Levels>).call(this, bindings, {
      ...options,
      formatters: { ...options?.formatters, bindings: sanitizeLogBindings },
    });
  };
  return { pinoHttp: { ...pinoHttp, logger }, useExisting: true };
}

export const loggingRegistration = LoggerModule.forRootAsync({
  imports: [RuntimeConfigModule],
  inject: [ConfigService],
  useFactory: createRegisteredLoggingParams,
});
