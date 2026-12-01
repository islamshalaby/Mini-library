import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { runtimeConfigRegistration } from './runtime-config.registration.js';

/** Owns runtime loading/validation and exposes the validated ConfigService. */
@Module({ imports: [runtimeConfigRegistration], exports: [ConfigModule] })
export class RuntimeConfigModule {}
