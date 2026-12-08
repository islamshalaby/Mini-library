import { Module } from '@nestjs/common';
import { RuntimeConfigModule } from './platform/config/config.module.js';
import { LoggingModule } from './platform/logging/logging.module.js';
import { HttpModule } from './platform/http/http.module.js';

@Module({
  imports: [RuntimeConfigModule, LoggingModule, HttpModule],
})
export class AppModule {}
