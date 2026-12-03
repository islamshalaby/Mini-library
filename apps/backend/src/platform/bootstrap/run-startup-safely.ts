import {
  ConsoleLogger,
  Logger,
  type INestApplication,
  type LoggerService,
} from '@nestjs/common';
import { reportStartupFailure } from './report-startup-failure.js';
import { startupFailureMessage } from './startup-failure-message.js';

export type BindHttpListener = (
  listen: () => Promise<unknown>,
) => Promise<void>;

interface StartupContext {
  logger: LoggerService;
  registerApp: (app: INestApplication) => void;
  bind: BindHttpListener;
}

/**
 * Buffers Nest logs while startup runs. Register the app as soon as it is
 * created so failures can close it, and use `bind` when beginning HTTP listen
 * so diagnostics identify the startup phase without exposing inputs.
 */
export async function runStartupSafely(
  run: (context: StartupContext) => Promise<void>,
): Promise<void> {
  let app: INestApplication | undefined;
  let binding = false;
  const logger = new ConsoleLogger();
  Logger.attachBuffer();
  try {
    await run({
      logger,
      registerApp: (createdApp) => {
        app = createdApp;
      },
      bind: async (listen) => {
        binding = true;
        await listen();
      },
    });
  } catch (error: unknown) {
    const message = startupFailureMessage(error, binding);
    try {
      await app?.close();
    } catch {
      // Preserve the original startup diagnostic if cleanup also fails.
    }
    reportStartupFailure(message, logger);
  }
}
