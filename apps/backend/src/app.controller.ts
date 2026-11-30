import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  /** Returns the starter greeting for GET / through the injected service. */
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}
