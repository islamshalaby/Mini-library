import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NestApplication, NestFactory } from '@nestjs/core';
import { ConsoleLogger, Logger, type INestApplication } from '@nestjs/common';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  COMPOSE_TEST_DATABASE_URL,
  unreachableDatabaseUrl,
} from './test-database.js';

/** Reloads the startup boundary with the same isolated module graph as config. */
async function bootstrap() {
  const main = await import('../src/main.js');
  await main.bootstrap();
}

let directory: string;
let envFile: string;
let saved: NodeJS.ProcessEnv;
const savedExitCode = process.exitCode;

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'minilib-bootstrap-'));
  envFile = join(directory, '.env');
  // Clear only declared variables, restoring the original object in place afterward.
  saved = { ...process.env };
  for (const key of ['PORT', 'HOST', 'NODE_ENV', 'LOG_LEVEL', 'BODY_LIMIT']) {
    delete process.env[key];
  }
  process.env.DATABASE_URL = COMPOSE_TEST_DATABASE_URL;
  vi.doMock(
    '../src/platform/config/runtime-config.loader.js',
    async (importOriginal) => {
      const actual =
        await importOriginal<
          typeof import('../src/platform/config/runtime-config.loader.js')
        >();
      // Preserve real registration/module evaluation: only redirect its env-file path.
      return {
        createRuntimeConfigRegistration: () =>
          actual.createRuntimeConfigRegistration(envFile),
      };
    },
  );
});

afterEach(async () => {
  process.exitCode = savedExitCode;
  Logger.overrideLogger(new ConsoleLogger());
  vi.restoreAllMocks();
  vi.doUnmock('../src/platform/config/runtime-config.loader.js');
  vi.resetModules();
  for (const key of Object.keys(process.env))
    if (!(key in saved)) delete process.env[key];
  Object.assign(process.env, saved);
  await rm(directory, { recursive: true, force: true });
});

it('never creates an application or invokes listen when configuration validation fails', async () => {
  await writeFile(envFile, 'PORT=SENTINEL_9f3k\n');
  const listen = vi.fn();
  const create = vi
    .spyOn(NestFactory, 'create')
    .mockResolvedValue({ listen } as unknown as INestApplication);
  const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true);

  await bootstrap();
  expect(create).not.toHaveBeenCalled();
  expect(listen).not.toHaveBeenCalled();
  expect(process.exitCode).toBe(1);
  expect(stderr.mock.calls.map(([message]) => String(message)).join('')).toBe(
    'Invalid runtime configuration: PORT: must be a decimal integer from 1 through 65535\n',
  );
});

it('flushes buffered Nest logs as JSON after the bind stage succeeds', async () => {
  await writeFile(envFile, 'NODE_ENV=test\n');
  const stdout = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  const create = vi.spyOn(NestFactory, 'create');
  const listen = vi
    .spyOn(NestApplication.prototype, 'listen')
    .mockImplementation(async function (this: NestApplication) {
      await this.init();
      expect(stdout).not.toHaveBeenCalled();
      return this.getHttpServer();
    });

  try {
    await bootstrap();
    expect(listen).toHaveBeenCalledExactlyOnceWith(3000, '127.0.0.1');
    expect(process.exitCode).toBe(savedExitCode);
    const records: unknown[] = stdout.mock.calls.map(([line]) =>
      JSON.parse(String(line)),
    );
    expect(records).toContainEqual(
      expect.objectContaining({
        context: 'NestApplication',
        msg: 'Nest application successfully started',
      }),
    );
  } finally {
    const app = await create.mock.results[0]?.value;
    await app?.close();
  }
});

it('never calls listen when the database is unreachable', async () => {
  await writeFile(envFile, 'NODE_ENV=test\n');
  process.env.DATABASE_URL = await unreachableDatabaseUrl();
  const stdout = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  const listen = vi.spyOn(NestApplication.prototype, 'listen');

  await bootstrap();

  expect(listen).not.toHaveBeenCalled();
  expect(stdout).not.toHaveBeenCalled();
  expect(stderr).toHaveBeenCalledExactlyOnceWith(
    'Startup failed: unable to connect to the database (DATABASE_URL).\n',
  );
  expect(process.exitCode).toBe(1);
});

it('discards buffered framework errors when binding fails with Pino initialized', async () => {
  await writeFile(envFile, 'NODE_ENV=test\n');
  const stdout = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  const listen = vi
    .spyOn(NestApplication.prototype, 'listen')
    .mockImplementation(async function (this: NestApplication) {
      await this.init();
      Logger.error('SENTINEL_BUFFERED_BIND_FAILURE');
      throw new Error('SENTINEL_BIND_FAILURE');
    });

  await bootstrap();

  expect(listen).toHaveBeenCalledOnce();
  expect(stdout).not.toHaveBeenCalled();
  expect(stderr).toHaveBeenCalledExactlyOnceWith(
    'Startup failed: unable to bind HTTP listener (HOST/PORT).\n',
  );
  expect(process.exitCode).toBe(1);
});

it.each(['SENTINEL_BODY_LIMIT', '5121kb'])(
  'fails BODY_LIMIT %s before creating an app or listening',
  async (value) => {
    await writeFile(envFile, `BODY_LIMIT=${value}\n`);
    const listen = vi.fn();
    const create = vi
      .spyOn(NestFactory, 'create')
      .mockResolvedValue({ listen } as unknown as INestApplication);
    const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    await bootstrap();
    expect(create).not.toHaveBeenCalled();
    expect(listen).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
    const output = stderr.mock.calls.map(([line]) => String(line)).join('');
    expect(output).toBe(
      'Invalid runtime configuration: BODY_LIMIT: must be a canonical positive integer with lowercase kb or mb and at most 5 MiB\n',
    );
    expect(output).not.toContain(value);
  },
);

it.each(['', '*', 'https://reader.example/', 'SENTINEL_CORS_9f3k'])(
  'starts and ignores CORS_ORIGINS %j',
  async (value) => {
    await writeFile(envFile, `NODE_ENV=test\nCORS_ORIGINS=${value}\n`);
    vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    const create = vi.spyOn(NestFactory, 'create');
    const listen = vi
      .spyOn(NestApplication.prototype, 'listen')
      .mockImplementation(async function (this: NestApplication) {
        await this.init();
        return this.getHttpServer();
      });

    try {
      await bootstrap();
      expect(listen).toHaveBeenCalledExactlyOnceWith(3000, '127.0.0.1');
      expect(stderr).not.toHaveBeenCalled();
      expect(process.exitCode).toBe(savedExitCode);
    } finally {
      const app = await create.mock.results[0]?.value;
      await app?.close();
    }
  },
);
