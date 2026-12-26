import { readFile } from 'node:fs/promises';
import { Logger, type INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const { loadAppModule } = vi.hoisted(() => ({ loadAppModule: vi.fn() }));
vi.mock('./app.module.js', () => {
  loadAppModule();
  return { AppModule: class AppModule {} };
});

beforeEach(() => {
  vi.resetModules();
  loadAppModule.mockClear();
  vi.spyOn(Logger, 'attachBuffer').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

it('imports main without evaluating AppModule or starting Nest', async () => {
  const app = {
    get: vi.fn().mockReturnValue({ get: vi.fn() }),
    enableShutdownHooks: vi.fn(),
    use: vi.fn(),
    useSecurityHeaders: vi.fn(),
    enableCors: vi.fn(),
    useBodyParser: vi.fn(),
    setGlobalPrefix: vi.fn(),
    enableVersioning: vi.fn(),
    init: vi.fn().mockResolvedValue(undefined),
    listen: vi.fn().mockResolvedValue(undefined),
    useLogger: vi.fn(),
    flushLogs: vi.fn(),
  } as unknown as INestApplication;
  const create = vi.spyOn(NestFactory, 'create').mockResolvedValue(app);

  await import('./main.js');

  expect(create).not.toHaveBeenCalled();
  expect(loadAppModule).not.toHaveBeenCalled();
  expect(Logger.attachBuffer).not.toHaveBeenCalled();
});

it('runs the startup stages in order when bootstrap is called explicitly', async () => {
  const listening = vi.fn();
  const app = {
    get: vi.fn().mockReturnValue({
      get: (setting: string) =>
        setting === 'PORT'
          ? 4000
          : setting === 'CORS_ORIGINS'
            ? []
            : '127.0.0.1',
    }),
    enableShutdownHooks: vi.fn(),
    use: vi.fn(),
    useSecurityHeaders: vi.fn(),
    enableCors: vi.fn(),
    useBodyParser: vi.fn(),
    setGlobalPrefix: vi.fn(),
    enableVersioning: vi.fn(),
    init: vi.fn().mockResolvedValue(undefined),
    listen: vi.fn(async () => {
      await new Promise<void>((resolve) => setImmediate(resolve));
      listening();
    }),
    useLogger: vi.fn(),
    flushLogs: vi.fn(),
    close: vi.fn(),
  };
  const create = vi
    .spyOn(NestFactory, 'create')
    .mockResolvedValue(app as unknown as INestApplication);
  const main = await import('./main.js');

  expect(main).toHaveProperty('bootstrap', expect.any(Function));
  await main.bootstrap();

  expect(Logger.attachBuffer).toHaveBeenCalledBefore(create);
  expect(create).toHaveBeenCalledBefore(app.enableShutdownHooks);
  expect(app.enableShutdownHooks).toHaveBeenCalledBefore(app.listen);
  expect(app.listen).toHaveBeenCalledExactlyOnceWith(4000, '127.0.0.1');
  expect(listening).toHaveBeenCalledBefore(app.useLogger);
  expect(app.useLogger).toHaveBeenCalledBefore(app.flushLogs);
  expect(app.close).not.toHaveBeenCalled();
});

it('keeps main limited to guarded startup stage composition', async () => {
  const source = await readFile(new URL('./main.ts', import.meta.url), 'utf8');

  expect(source).toMatch(/\bexport\s+async\s+function\s+bootstrap\s*\(/);
  expect(source).toMatch(/\brunStartupSafely\s*\(/);
  expect(source).toMatch(
    /\bawait\s+runIfMainModule\(\s*import\.meta\.url\s*,\s*bootstrap\s*\)/,
  );
  expect(source).not.toMatch(
    /\b(?:NestFactory|ConfigService|Logger|ConsoleLogger|try|catch|binding|process|bufferLogs|autoFlushLogs|abortOnError|attachBuffer|overrideLogger|useLogger|flushLogs)\b|\bimport\s*\(|\.\s*useGlobal\w*\b/,
  );
});
