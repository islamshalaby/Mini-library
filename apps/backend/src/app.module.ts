import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { RuntimeConfigModule } from './platform/config/config.module.js';

@Module({
  imports: [RuntimeConfigModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
