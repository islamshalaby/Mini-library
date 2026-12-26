import { Logger, type INestApplication } from '@nestjs/common';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { validateRuntimeConfig } from '../config/runtime-config.validation.js';
import { runStartupSafely } from './run-startup-safely.js';

const savedExitCode = process.exitCode;

beforeEach(() => {
  vi.spyOn(Logger, 'attachBuffer').mockImplementation(() => undefined);
  vi.spyOn(Logger, 'overrideLogger').mockImplementation(() => undefined);
  vi.spyOn(Logger, 'flush').mockImplementation(() => undefined);
});

afterEach(() => {
  process.exitCode = savedExitCode;
  vi.restoreAllMocks();
});

it('attaches the log buffer before startup and awaits the listener before continuing', async () => {
  const close = vi.fn();
  const app = { close } as unknown as INestApplication;
  const initialize = vi.fn();
  const listen = vi.fn();
  const listening = vi.fn();
  const activateLogger = vi.fn();

  await runStartupSafely(async ({ registerApp, bind }) => {
    initialize();
    registerApp(app);
    await bind(async () => {
      listen();
      await new Promise<void>((resolve) => setImmediate(resolve));
      listening();
    });
    activateLogger(app);
  });

  expect(Logger.attachBuffer).toHaveBeenCalledOnce();
  expect(Logger.attachBuffer).toHaveBeenCalledBefore(initialize);
  expect(initialize).toHaveBeenCalledBefore(listen);
  expect(listening).toHaveBeenCalledBefore(activateLogger);
  expect(activateLogger).toHaveBeenCalledExactlyOnceWith(app);
  expect(close).not.toHaveBeenCalled();
  expect(process.exitCode).toBe(savedExitCode);
});

it('reports invalid configuration before any application has been registered', async () => {
  const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  const close = vi.fn();
  const create = vi.fn(() => ({ close }) as unknown as INestApplication);

  await expect(
    runStartupSafely(async ({ registerApp }) => {
      validateRuntimeConfig({
        DATABASE_URL: 'postgresql://user@127.0.0.1:5432/library',
        PORT: 'SENTINEL_9f3k',
      });
      registerApp(create());
    }),
  ).resolves.toBeUndefined();

  expect(create).not.toHaveBeenCalled();
  expect(close).not.toHaveBeenCalled();
  expect(stderr).toHaveBeenCalledExactlyOnceWith(
    'Invalid runtime configuration: PORT: must be a decimal integer from 1 through 65535\n',
  );
  expect(process.exitCode).toBe(1);
});

it('awaits application cleanup before reporting an initialization failure', async () => {
  const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  const cleanupFinished = vi.fn();
  const close = vi.fn(async () => {
    await Promise.resolve();
    cleanupFinished();
  });
  const app = { close } as unknown as INestApplication;

  await runStartupSafely(async ({ registerApp }) => {
    registerApp(app);
    throw new Error('Initialization failed: SENTINEL_9f3k');
  });

  expect(close).toHaveBeenCalledOnce();
  expect(cleanupFinished).toHaveBeenCalledBefore(stderr);
  expect(stderr).toHaveBeenCalledExactlyOnceWith(
    'Startup failed: unable to initialize application.\n',
  );
  expect(process.exitCode).toBe(1);
});

it('awaits rejecting cleanup before emitting the safe bind diagnostic', async () => {
  const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  const listen = vi.fn().mockRejectedValue(new Error('HOST=SENTINEL_9f3k'));
  const cleanupFinished = vi.fn();
  const close = vi.fn(async () => {
    await Promise.resolve();
    cleanupFinished();
    throw new Error('Cleanup failed: SENTINEL_9f3k');
  });
  const app = { close } as unknown as INestApplication;

  await runStartupSafely(async ({ registerApp, bind }) => {
    registerApp(app);
    await bind(listen);
  });

  expect(listen).toHaveBeenCalledBefore(close);
  expect(cleanupFinished).toHaveBeenCalledBefore(stderr);
  expect(stderr).toHaveBeenCalledExactlyOnceWith(
    'Startup failed: unable to bind HTTP listener (HOST/PORT).\n',
  );
  expect(process.exitCode).toBe(1);
});
