import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { get } from 'node:http';
import { tmpdir } from 'node:os';
import type { AddressInfo } from 'node:net';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { Controller, Get } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureApplication } from '../src/platform/bootstrap/application-stages.js';
import { createRuntimeConfigRegistration } from '../src/platform/config/runtime-config.loader.js';
import type { DatabaseService } from '../src/platform/database/database.service.js';
import { COMPOSE_TEST_DATABASE_URL } from './test-database.js';

const backend = resolve(import.meta.dirname, '..');

/** Lets a test hold a request open and decide when it runs its query. */
const inFlight = {
  entered: () => {},
  released: Promise.resolve(),
  query: async () => {},
};

@Controller('database-fixture')
class DatabaseFixtureController {
  /** Queries only after the test releases the already accepted request. */
  @Get()
  async queryLate() {
    inFlight.entered();
    await inFlight.released;
    await inFlight.query();
    return { queried: true };
  }
}

let app: NestExpressApplication | undefined;
let database: DatabaseService;
let consumed: DatabaseService;
let directory: string;
let saved: NodeJS.ProcessEnv;

beforeEach(async () => {
  saved = { ...process.env };
  for (const key of ['PORT', 'HOST', 'LOG_LEVEL', 'BODY_LIMIT', 'CORS_ORIGINS'])
    delete process.env[key];
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = COMPOSE_TEST_DATABASE_URL;
  vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  directory = await mkdtemp(join(tmpdir(), 'minilib-database-'));
  const fixtureRegistration = createRuntimeConfigRegistration(
    join(directory, '.env'),
  );
  vi.doMock('../src/platform/config/runtime-config.registration.js', () => ({
    runtimeConfigRegistration: fixtureRegistration,
  }));
  const { AppModule } = await import('../src/app.module.js');
  const { DatabaseModule } =
    await import('../src/platform/database/database.module.js');
  const service = await import('../src/platform/database/database.service.js');
  const fixture = await Test.createTestingModule({
    imports: [AppModule, DatabaseModule],
    controllers: [DatabaseFixtureController],
    providers: [
      {
        provide: 'DATABASE_CONSUMER',
        useFactory: (shared: DatabaseService) => shared,
        inject: [service.DatabaseService],
      },
    ],
  }).compile();
  app = fixture.createNestApplication<NestExpressApplication>();
  configureApplication(app);
  await app.init();
  database = app.get(service.DatabaseService);
  consumed = fixture.get<DatabaseService>('DATABASE_CONSUMER');
});

afterEach(async () => {
  try {
    await app?.close();
  } finally {
    app = undefined;
    vi.restoreAllMocks();
    for (const key of Object.keys(process.env))
      if (!(key in saved)) delete process.env[key];
    Object.assign(process.env, saved);
    vi.doUnmock('../src/platform/config/runtime-config.registration.js');
    vi.resetModules();
    await rm(directory, { recursive: true, force: true });
  }
});

/** A query through Prisma, as a feature would make it; `ping` uses the pool. */
function queryThroughClient() {
  const plan = database.client.raw.sql`SELECT 1 AS ok`
    .returnsRow({ ok: 'pg/int4@1' })
    .build();
  return database.client.query(plan);
}

describe('real PostgreSQL connectivity', () => {
  it('answers a ping through the real AppModule', async () => {
    await expect(database.ping()).resolves.toBeUndefined();
  });

  it('shares one client with every consumer of DatabaseModule', () => {
    expect(consumed).toBe(database);
    expect(consumed.client).toBe(database.client);
  });

  it('holds no table created by the project', async () => {
    const plan = database.client.raw.sql`
      SELECT count(*)::int AS tables FROM pg_catalog.pg_tables
      WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
    `
      .returnsRow({ tables: 'pg/int4@1' })
      .build();

    expect(await database.client.query(plan)).toEqual([{ tables: 0 }]);
  });

  it('lets a request in flight query before shutdown closes the client', async () => {
    const entered = new Promise<void>((done) => (inFlight.entered = done));
    let release = () => {};
    inFlight.released = new Promise<void>((done) => (release = done));
    let rows: unknown;
    inFlight.query = async () => {
      rows = await queryThroughClient();
    };
    await app!.listen(0, '127.0.0.1');
    const server = app!.getHttpServer();
    const { port } = server.address() as AddressInfo;
    const status = new Promise<number | undefined>((done, reject) => {
      get(
        {
          port,
          host: '127.0.0.1',
          path: '/api/v1/database-fixture',
          agent: false,
        },
        (response) => {
          response.on('end', () => done(response.statusCode));
          response.resume();
        },
      ).on('error', reject);
    });
    await entered;

    const closing = app!.close();
    // The server stops listening only after the earlier shutdown hooks ran.
    for (let attempt = 0; server.listening && attempt < 100; attempt++)
      await delay(10);
    expect(server.listening).toBe(false);
    release();

    expect(await status).toBe(200);
    expect(rows).toEqual([{ ok: 1 }]);
    await closing;
    await expect(queryThroughClient()).rejects.toThrow();
  });
});

describe('built contract files', () => {
  /** Reads the same generated file from the sources and from the build. */
  async function generated(file: string) {
    const path = `platform/database/generated/${file}`;
    return {
      source: await readFile(join(backend, 'src', path), 'utf8'),
      built: await readFile(join(backend, 'dist', path), 'utf8'),
    };
  }

  it('ships the contract.json data in dist', async () => {
    const { source, built } = await generated('contract.json');

    // `tsc` re-indents imported JSON, so compare the data.
    expect(JSON.parse(built)).toEqual(JSON.parse(source));
  });

  it('ships contract.d.ts in dist', async () => {
    const { source, built } = await generated('contract.d.ts');

    expect(built).toBe(source);
  });
});
