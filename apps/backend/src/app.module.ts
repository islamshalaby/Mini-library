import { Module } from '@nestjs/common';
import { RuntimeConfigModule } from './platform/config/config.module.js';
import { LoggingModule } from './platform/logging/logging.module.js';
import { HttpModule } from './platform/http/http.module.js';
import { DatabaseModule } from './platform/database/database.module.js';
import { HealthModule } from './platform/health/health.module.js';

@Module({
  imports: [
    RuntimeConfigModule,
    LoggingModule,
    HttpModule,
    DatabaseModule,
    HealthModule,
  ],
})
export class AppModule {}
