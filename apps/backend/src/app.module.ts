import { Module } from '@nestjs/common';
import { RuntimeConfigModule } from './platform/config/config.module.js';
import { LoggingModule } from './platform/logging/logging.module.js';

@Module({
  imports: [RuntimeConfigModule, LoggingModule],
})
export class AppModule {}
