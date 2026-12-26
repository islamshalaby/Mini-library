import type { NestExpressApplication } from '@nestjs/platform-express';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import { afterEach, expect, it, vi } from 'vitest';
import {
  activateStartupLogger,
  configureApplication,
  createApplication,
  startHttpServer,
} from './application-stages.js';

const { configureHttp } = vi.hoisted(() => ({ configureHttp: vi.fn() }));
vi.mock('../http/configure-http.js', () => ({ configureHttp }));

const { loadAppModule, AppModule } = vi.hoisted(() => ({
  loadAppModule: vi.fn(),
  AppModule: class AppModule {},
}));
vi.mock('../../app.module.js', () => {
  loadAppModule();
  return { AppModule };
});

afterEach(() => {
  vi.restoreAllMocks();
});

it('loads AppModule on demand and creates Nest with buffered startup logs', async () => {
  const app = {} as INestApplication;
  const create = vi.spyOn(NestFactory, 'create').mockResolvedValue(app);
  expect(loadAppModule).not.toHaveBeenCalled();

  expect(await createApplication()).toBe(app);

  expect(loadAppModule).toHaveBeenCalledBefore(create);
  expect(create).toHaveBeenCalledExactlyOnceWith(AppModule, {
    bufferLogs: true,
    autoFlushLogs: false,
    abortOnError: false,
  });
});

it('enables Nest shutdown hooks on the supplied application', () => {
  const enableShutdownHooks = vi.fn();
  const app = { enableShutdownHooks } as unknown as NestExpressApplication;

  configureApplication(app);

  expect(enableShutdownHooks).toHaveBeenCalledExactlyOnceWith();
  expect(configureHttp).toHaveBeenCalledExactlyOnceWith(app);
});

it('gets the validated bind address and awaits the HTTP listener in the bind phase', async () => {
  const getSetting = vi.fn((key: string) =>
    key === 'PORT' ? 4000 : '127.0.0.1',
  );
  const get = vi.fn().mockReturnValue({ get: getSetting });
  const listening = vi.fn();
  const listen = vi.fn(async () => {
    await new Promise<void>((resolve) => setImmediate(resolve));
    listening();
  });
  const bind = vi.fn(async (startListener: () => Promise<unknown>) => {
    await startListener();
  });
  const init = vi.fn().mockResolvedValue(undefined);
  const app = { get, init, listen } as unknown as INestApplication;

  await startHttpServer(app, bind);

  expect(init).toHaveBeenCalledOnce();
  expect(init).toHaveBeenCalledBefore(bind);

  expect(get).toHaveBeenCalledExactlyOnceWith(ConfigService);
  expect(get).toHaveBeenCalledBefore(bind);
  expect(getSetting.mock.calls).toEqual([
    ['PORT', { infer: true }],
    ['HOST', { infer: true }],
  ]);
  expect(bind).toHaveBeenCalledBefore(listen);
  expect(listen).toHaveBeenCalledExactlyOnceWith(4000, '127.0.0.1');
  expect(listening).toHaveBeenCalledOnce();
});

it('never enters the bind phase when initialization fails', async () => {
  const failure = new Error('initialization failed');
  const get = vi.fn().mockReturnValue({ get: vi.fn() });
  const init = vi.fn().mockRejectedValue(failure);
  const listen = vi.fn();
  const bind = vi.fn(async (startListener: () => Promise<unknown>) => {
    await startListener();
  });
  const app = { get, init, listen } as unknown as INestApplication;

  await expect(startHttpServer(app, bind)).rejects.toBe(failure);

  expect(bind).not.toHaveBeenCalled();
  expect(listen).not.toHaveBeenCalled();
});

it('resolves the nestjs-pino Logger and attaches it before flushing buffered logs', () => {
  const logger = { log: vi.fn() };
  const get = vi.fn().mockReturnValue(logger);
  const useLogger = vi.fn();
  const flushLogs = vi.fn();
  const app = { get, useLogger, flushLogs } as unknown as INestApplication;

  activateStartupLogger(app);

  expect(get).toHaveBeenCalledExactlyOnceWith(Logger);
  expect(get).toHaveBeenCalledBefore(useLogger);
  expect(useLogger).toHaveBeenCalledExactlyOnceWith(logger);
  expect(flushLogs).toHaveBeenCalledExactlyOnceWith();
  expect(useLogger).toHaveBeenCalledBefore(flushLogs);
});
