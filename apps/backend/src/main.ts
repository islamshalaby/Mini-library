import {
  activateStartupLogger,
  configureApplication,
  createApplication,
  startHttpServer,
} from './platform/bootstrap/application-stages.js';
import { runIfMainModule } from './platform/bootstrap/run-if-main-module.js';
import { runStartupSafely } from './platform/bootstrap/run-startup-safely.js';

/** Creates and configures the backend, then starts HTTP and releases startup logs. */
export async function bootstrap(): Promise<void> {
  await runStartupSafely(async ({ registerApp, bind }) => {
    const app = await createApplication();
    registerApp(app);
    configureApplication(app);
    await startHttpServer(app, bind);
    activateStartupLogger(app);
  });
}

await runIfMainModule(import.meta.url, bootstrap);
