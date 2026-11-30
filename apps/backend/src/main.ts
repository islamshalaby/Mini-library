import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

/** Boots the generated Express application and opens its HTTP listener. */
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
