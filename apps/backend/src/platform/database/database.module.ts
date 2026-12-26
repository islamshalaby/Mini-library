import { Module } from '@nestjs/common';
import { RuntimeConfigModule } from '../config/config.module.js';
import { DatabaseService } from './database.service.js';

/** Owns database connectivity; consumers import this module by name. */
@Module({
  imports: [RuntimeConfigModule],
  providers: [DatabaseService],
  exports: [DatabaseService],
})
export class DatabaseModule {}
