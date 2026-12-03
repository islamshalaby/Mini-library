import { ConfigModule } from '@nestjs/config';
import { validateRuntimeConfig } from './runtime-config.validation.js';

/** Creates a registration against an explicit fixture or application env-file path. */
export function createRuntimeConfigRegistration(envFilePath: string) {
  return ConfigModule.forRoot({
    envFilePath,
    validate: validateRuntimeConfig,
    skipProcessEnv: true,
  });
}
