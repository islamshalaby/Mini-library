import { Module } from '@nestjs/common';
import { RuntimeConfigModule } from './platform/config/config.module.js';

@Module({
  imports: [RuntimeConfigModule],
})
export class AppModule {}
