import { fileURLToPath } from 'node:url';
import { createRuntimeConfigRegistration } from './runtime-config.loader.js';

/** Both src/platform/config and dist/platform/config resolve the same app-local file. */
export const runtimeConfigEnvFile = fileURLToPath(
  new URL('../../../.env', import.meta.url),
);

export const runtimeConfigRegistration =
  await createRuntimeConfigRegistration(runtimeConfigEnvFile);
