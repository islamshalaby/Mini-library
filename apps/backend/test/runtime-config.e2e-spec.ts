import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRuntimeConfigRegistration } from '../src/platform/config/runtime-config.loader.js';

let directory: string;
let envFile: string;
let saved: NodeJS.ProcessEnv;

beforeEach(async () => {
  saved = { ...process.env };
  for (const key of ['PORT', 'HOST', 'NODE_ENV', 'LOG_LEVEL']) {
    delete process.env[key];
  }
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
    };
  } finally {
    await module.close();
  }
}

describe('runtime configuration integration', () => {
  it('loads all declared settings from an isolated optional file', async () => {
    await writeFile(
      envFile,
      'PORT=3001\nHOST=0.0.0.0\nNODE_ENV=production\nLOG_LEVEL=warn\n',
    );
    expect(await loadedSettings()).toEqual({
      PORT: 3001,
      HOST: '0.0.0.0',
      NODE_ENV: 'production',
      LOG_LEVEL: 'warn',
    });
  });

  it('prefers process settings, including LOG_LEVEL, over file settings', async () => {
    await writeFile(
      envFile,
      'PORT=3001\nHOST=0.0.0.0\nNODE_ENV=production\nLOG_LEVEL=warn\n',
    );
    Object.assign(process.env, {
      PORT: '4000',
      HOST: '127.0.0.1',
      NODE_ENV: 'test',
      LOG_LEVEL: 'debug',
      FOO_UNRELATED: 'x',
    });
    expect(await loadedSettings()).toEqual({
      PORT: 4000,
      HOST: '127.0.0.1',
      NODE_ENV: 'test',
      LOG_LEVEL: 'debug',
    });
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
    } finally {
      await module.close();
    }
  });
});
