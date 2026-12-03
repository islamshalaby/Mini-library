import { readFile } from 'node:fs/promises';
import { Logger, type INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootstrap } from './bootstrap.js';

vi.mock('../../app.module.js', () => ({ AppModule: class AppModule {} }));

it('keeps the entry file limited to importing and invoking bootstrap', async () => {
  const main = await readFile(
    new URL('../../main.ts', import.meta.url),
    'utf8',
  );

  expect(main.trim()).toBe(
    "import { bootstrap } from './platform/bootstrap/bootstrap.js';\n\nawait bootstrap();",
  );
});

describe('bootstrap', () => {
  const savedExitCode = process.exitCode;
  const app = {
    get: vi.fn(),
    listen: vi.fn(),
    close: vi.fn(),
    useLogger: vi.fn(),
    flushLogs: vi.fn(),
    enableShutdownHooks: vi.fn(),
  };

  beforeEach(() => {
    vi.resetAllMocks();
    app.get.mockReturnValue({
      get: (setting: string) => (setting === 'PORT' ? 4000 : '127.0.0.1'),
    });
    vi.spyOn(NestFactory, 'create').mockResolvedValue(
      app as unknown as INestApplication,
    );
  });

  afterEach(() => {
    process.exitCode = savedExitCode;
    vi.restoreAllMocks();
  });

  it('binds the configured address and flushes startup logs after listening', async () => {
    app.flushLogs.mockImplementation(() => Logger.flush());

    await bootstrap();

    expect(app.listen).toHaveBeenCalledExactlyOnceWith(4000, '127.0.0.1');
    expect(app.listen).toHaveBeenCalledBefore(app.useLogger);
    expect(app.useLogger).toHaveBeenCalledBefore(app.flushLogs);
    expect(app.close).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(savedExitCode);
  });

  it('enables Nest shutdown hooks before listening', async () => {
    app.flushLogs.mockImplementation(() => Logger.flush());

    await bootstrap();

    expect(app.enableShutdownHooks).toHaveBeenCalledOnce();
    expect(app.enableShutdownHooks).toHaveBeenCalledBefore(app.listen);
  });

  it('awaits failed startup cleanup before emitting the safe bind diagnostic', async () => {
    app.listen.mockRejectedValue(new Error('HOST=SENTINEL_9f3k'));
    const cleanupFinished = vi.fn();
    app.close.mockImplementation(async () => {
      await Promise.resolve();
      cleanupFinished();
      throw new Error('Cleanup failed: SENTINEL_9f3k');
    });
    const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true);

    await bootstrap();

    expect(app.listen).toHaveBeenCalledBefore(app.close);
    expect(cleanupFinished).toHaveBeenCalledBefore(stderr);
    expect(stderr).toHaveBeenCalledExactlyOnceWith(
      'Startup failed: unable to bind HTTP listener (HOST/PORT).\n',
    );
    expect(process.exitCode).toBe(1);
  });
});
