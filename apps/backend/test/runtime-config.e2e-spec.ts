import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRuntimeConfigRegistration } from '../src/platform/config/runtime-config.loader.js';
import { COMPOSE_TEST_DATABASE_URL } from './test-database.js';

let directory: string;
let envFile: string;
let saved: NodeJS.ProcessEnv;

beforeEach(async () => {
  saved = { ...process.env };
  for (const key of [
    'PORT',
    'HOST',
    'NODE_ENV',
    'LOG_LEVEL',
    'BODY_LIMIT',
    'CORS_ORIGINS',
  ]) {
    delete process.env[key];
  }
  process.env.DATABASE_URL = COMPOSE_TEST_DATABASE_URL;
  directory = await mkdtemp(join(tmpdir(), 'minilib-config-'));
  envFile = join(directory, '.env');
});

afterEach(async () => {
  for (const key of Object.keys(process.env))
    if (!(key in saved)) delete process.env[key];
  Object.assign(process.env, saved);
  vi.doUnmock('../src/platform/config/runtime-config.registration.js');
  vi.resetModules();
  await rm(directory, { recursive: true, force: true });
});

/** Boots the real library registration and always disposes the testing context. */
async function loadedSettings() {
  const fixtureRegistration = createRuntimeConfigRegistration(envFile);
  const module = await Test.createTestingModule({
    imports: [fixtureRegistration],
  }).compile();
  try {
    const config = module.get(ConfigService);
    return {
      PORT: config.get('PORT'),
      HOST: config.get('HOST'),
      NODE_ENV: config.get('NODE_ENV'),
      LOG_LEVEL: config.get('LOG_LEVEL'),
      BODY_LIMIT: config.get('BODY_LIMIT'),
      CORS_ORIGINS: config.get('CORS_ORIGINS'),
    };
  } finally {
    await module.close();
  }
}

describe('runtime configuration integration', () => {
  it('loads all declared settings from an isolated optional file', async () => {
    await writeFile(
      envFile,
      'PORT=3001\nHOST=0.0.0.0\nNODE_ENV=production\nLOG_LEVEL=warn\nBODY_LIMIT=1mb\nCORS_ORIGINS=https://reader.example, http://localhost:5173\n',
    );
    expect(await loadedSettings()).toEqual({
      PORT: 3001,
      HOST: '0.0.0.0',
      NODE_ENV: 'production',
      LOG_LEVEL: 'warn',
      BODY_LIMIT: '1mb',
      CORS_ORIGINS: ['https://reader.example', 'http://localhost:5173'],
    });
  });

  it('prefers process settings, including LOG_LEVEL and CORS_ORIGINS, over file settings', async () => {
    await writeFile(
      envFile,
      'PORT=3001\nHOST=0.0.0.0\nNODE_ENV=production\nLOG_LEVEL=warn\nBODY_LIMIT=1mb\nCORS_ORIGINS=https://file.example\n',
    );
    Object.assign(process.env, {
      PORT: '4000',
      HOST: '127.0.0.1',
      NODE_ENV: 'test',
      LOG_LEVEL: 'debug',
      BODY_LIMIT: '5mb',
      CORS_ORIGINS: 'https://process.example, https://process.example',
      FOO_UNRELATED: 'x',
    });
    expect(await loadedSettings()).toEqual({
      PORT: 4000,
      HOST: '127.0.0.1',
      NODE_ENV: 'test',
      LOG_LEVEL: 'debug',
      BODY_LIMIT: '5mb',
      CORS_ORIGINS: ['https://process.example'],
    });
  });

  it('loads DATABASE_URL from the file and prefers the process value', async () => {
    const fileUrl = 'postgresql://file@127.0.0.1:5432/from_file_test';
    await writeFile(envFile, `DATABASE_URL=${fileUrl}\n`);
    delete process.env.DATABASE_URL;
    const fileRegistration = createRuntimeConfigRegistration(envFile);
    const fromFile = await Test.createTestingModule({
      imports: [fileRegistration],
    }).compile();
    expect(fromFile.get(ConfigService).get('DATABASE_URL')).toBe(fileUrl);
    await fromFile.close();

    const processUrl = 'postgresql://process@127.0.0.1:5432/from_process_test';
    process.env.DATABASE_URL = processUrl;
    const processRegistration = createRuntimeConfigRegistration(envFile);
    const fromProcess = await Test.createTestingModule({
      imports: [processRegistration],
    }).compile();
    expect(fromProcess.get(ConfigService).get('DATABASE_URL')).toBe(processUrl);
    await fromProcess.close();
  });

  it('rejects an empty process LOG_LEVEL even with a valid file level', async () => {
    await writeFile(envFile, 'LOG_LEVEL=debug\n');
    process.env.LOG_LEVEL = '';
    await expect(loadedSettings()).rejects.toThrow(
      /^Invalid runtime configuration: LOG_LEVEL: must be one of fatal, error, warn, info, debug or trace$/,
    );
  });

  it('rejects explicit empty process values rather than falling back to file values', async () => {
    await writeFile(envFile, 'PORT=3001\n');
    process.env.PORT = '';
    await expect(loadedSettings()).rejects.toThrow('PORT');
  });

  it('rejects invalid file settings with safe output', async () => {
    await writeFile(envFile, 'NODE_ENV=SENTINEL_9f3k\n');
    await expect(loadedSettings()).rejects.toThrow(
      /^Invalid runtime configuration: NODE_ENV: must be development, test or production$/,
    );
  });

  it('exports the validated provider with defaults when the optional file is absent', async () => {
    const fixtureRegistration = createRuntimeConfigRegistration(envFile);
    vi.doMock('../src/platform/config/runtime-config.registration.js', () => ({
      runtimeConfigRegistration: fixtureRegistration,
    }));
    const { RuntimeConfigModule } =
      await import('../src/platform/config/config.module.js');
    const module = await Test.createTestingModule({
      imports: [RuntimeConfigModule],
      providers: [
        {
          provide: 'CONSUMER_CONFIG',
          useFactory: (config: ConfigService) => config,
          inject: [ConfigService],
        },
      ],
    }).compile();
    try {
      const config = module.get<ConfigService>('CONSUMER_CONFIG');
      expect(config.get('PORT')).toBe(3000);
      expect(config.get('HOST')).toBe('127.0.0.1');
      expect(config.get('NODE_ENV')).toBe('development');
      expect(config.get('LOG_LEVEL')).toBe('info');
      expect(config.get('BODY_LIMIT')).toBe('100kb');
      expect(config.get('CORS_ORIGINS')).toEqual([]);
    } finally {
      await module.close();
    }
  });
});

it.each(['SENTINEL_BODY_LIMIT', '6mb'])(
  'rejects invalid file BODY_LIMIT %s safely',
  async (value) => {
    await writeFile(envFile, `BODY_LIMIT=${value}\n`);
    await expect(loadedSettings()).rejects.toThrow(
      'Invalid runtime configuration: BODY_LIMIT: must be a canonical positive integer with lowercase kb or mb and at most 5 MiB',
    );
  },
);

it('rejects empty process BODY_LIMIT rather than using a valid file value', async () => {
  await writeFile(envFile, 'BODY_LIMIT=1mb\n');
  process.env.BODY_LIMIT = '';
  await expect(loadedSettings()).rejects.toThrow('BODY_LIMIT');
});

it.each(['SENTINEL_CORS_9f3k', '*', 'https://reader.example/'])(
  'rejects invalid file CORS_ORIGINS %s safely',
  async (value) => {
    await writeFile(envFile, `CORS_ORIGINS=${value}\n`);
    await expect(loadedSettings()).rejects.toThrow(
      /^Invalid runtime configuration: CORS_ORIGINS: must be a comma-separated list of exact http or https origins$/,
    );
  },
);

it('rejects empty process CORS_ORIGINS rather than using a valid file value', async () => {
  await writeFile(envFile, 'CORS_ORIGINS=https://reader.example\n');
  process.env.CORS_ORIGINS = '';
  await expect(loadedSettings()).rejects.toThrow(
    /^Invalid runtime configuration: CORS_ORIGINS: must be a comma-separated list of exact http or https origins$/,
  );
});
