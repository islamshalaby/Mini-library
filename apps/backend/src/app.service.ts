import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  /** Returns the generated starter greeting without external dependencies. */
  getHello(): string {
    return 'Hello World!';
  }
}
