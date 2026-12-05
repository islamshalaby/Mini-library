import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { loggingRegistration } from './logging.registration.js';

/** Owns operational logging and makes the Nest logger provider available. */
@Module({ imports: [loggingRegistration], exports: [LoggerModule] })
export class LoggingModule {}
