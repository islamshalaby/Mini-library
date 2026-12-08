import { Module } from '@nestjs/common';
import { LoggerModule, PARAMS_PROVIDER_TOKEN, type Params } from 'nestjs-pino';
import { pinoHttp, type Options } from 'pino-http';
import { loggingRegistration } from './logging.registration.js';
import { HTTP_LOGGING_MIDDLEWARE } from './logging.tokens.js';

/** Builds the sole mounted access logger using the registered shared Pino instance. */
function createHttpLoggingMiddleware(params: Params) {
  return pinoHttp(params.pinoHttp as Options);
}

/** Owns operational logging and makes the Nest logger provider available. */
@Module({
  imports: [loggingRegistration],
  providers: [
    {
      provide: HTTP_LOGGING_MIDDLEWARE,
      inject: [PARAMS_PROVIDER_TOKEN],
      useFactory: createHttpLoggingMiddleware,
    },
  ],
  exports: [LoggerModule, HTTP_LOGGING_MIDDLEWARE],
})
export class LoggingModule {}
