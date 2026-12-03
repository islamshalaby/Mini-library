import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import { afterEach, expect, it, vi } from 'vitest';
import { bootstrap } from '../src/platform/bootstrap/bootstrap.js';

let directory: string;
const savedExitCode = process.exitCode;

afterEach(async () => {
  process.exitCode = savedExitCode;
  vi.restoreAllMocks();
  vi.doUnmock('../src/platform/config/runtime-config.loader.js');
  vi.resetModules();
  await rm(directory, { recursive: true, force: true });
});

it('never creates an application or invokes listen when configuration validation fails', async () => {
  directory = await mkdtemp(join(tmpdir(), 'minilib-bootstrap-'));
  const envFile = join(directory, '.env');
  await writeFile(envFile, 'PORT=SENTINEL_9f3k\n');
  // Clear only declared variables, restoring the original object in place afterward.
  const saved = { ...process.env };
  for (const key of ['PORT', 'HOST', 'NODE_ENV']) delete process.env[key];
  const listen = vi.fn();
  const create = vi
    .spyOn(NestFactory, 'create')
    .mockResolvedValue({ listen } as unknown as INestApplication);
  const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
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
  try {
    await bootstrap();
    expect(create).not.toHaveBeenCalled();
    expect(listen).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
    expect(stderr.mock.calls.map(([message]) => String(message)).join('')).toBe(
      'Invalid runtime configuration: PORT: must be a decimal integer from 1 through 65535\n',
    );
  } finally {
    for (const key of Object.keys(process.env))
      if (!(key in saved)) delete process.env[key];
    Object.assign(process.env, saved);
  }
});
