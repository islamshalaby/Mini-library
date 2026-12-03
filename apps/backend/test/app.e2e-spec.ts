import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { agent } from 'supertest';
import type { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { configureApplication } from '../src/platform/bootstrap/application-stages.js';
import { createRuntimeConfigRegistration } from '../src/platform/config/runtime-config.loader.js';

describe('AppModule (e2e)', () => {
  let app: INestApplication<App> | undefined;
  let directory: string;
  let saved: NodeJS.ProcessEnv;

  beforeEach(async () => {
    saved = { ...process.env };
    for (const key of ['PORT', 'HOST', 'NODE_ENV']) delete process.env[key];
    directory = await mkdtemp(join(tmpdir(), 'minilib-http-'));
    // Keep the real module/provider; isolate only its environment-file registration.
    const fixtureRegistration = createRuntimeConfigRegistration(
      join(directory, '.env'),
    );
    vi.doMock('../src/platform/config/runtime-config.registration.js', () => ({
      runtimeConfigRegistration: fixtureRegistration,
    }));
    const { AppModule } = await import('../src/app.module.js');
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    configureApplication(app);
    await app.init();
  });

  it('boots the real runtime configuration provider through AppModule', () => {
    const config = app!.get(ConfigService);
    expect(config.get('PORT')).toBe(3000);
    expect(config.get('HOST')).toBe('127.0.0.1');
  });

  it('returns 404 for GET /', () => {
    return agent(app!.getHttpServer()).get('/').expect(404);
  });

  afterEach(async () => {
    await app?.close();
    app = undefined;
    for (const key of Object.keys(process.env))
      if (!(key in saved)) delete process.env[key];
    Object.assign(process.env, saved);
    vi.doUnmock('../src/platform/config/runtime-config.registration.js');
    vi.resetModules();
    await rm(directory, { recursive: true, force: true });
  });
});
