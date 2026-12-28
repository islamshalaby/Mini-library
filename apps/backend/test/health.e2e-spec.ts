import { mkdtemp, rm } from 'node:fs/promises';
import type { Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ConsoleLogger, Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { agent, type Response } from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  activateStartupLogger,
  configureApplication,
} from '../src/platform/bootstrap/application-stages.js';
import { createRuntimeConfigRegistration } from '../src/platform/config/runtime-config.loader.js';
import type { DatabaseService } from '../src/platform/database/database.service.js';
import { createDatabaseProxy } from './database-proxy.js';
import { COMPOSE_TEST_DATABASE_URL } from './test-database.js';

let app: NestExpressApplication<Server> | undefined;
let database: DatabaseService;
let directory: string;
let saved: NodeJS.ProcessEnv;
let output: string;

beforeEach(async () => {
  saved = { ...process.env };
  for (const key of ['PORT', 'HOST', 'LOG_LEVEL', 'BODY_LIMIT', 'CORS_ORIGINS'])
    delete process.env[key];
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = COMPOSE_TEST_DATABASE_URL;
  directory = await mkdtemp(join(tmpdir(), 'minilib-health-'));
  output = '';
  vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
    output += chunk.toString();
    return true;
  });
});

afterEach(async () => {
  try {
    await app?.close();
  } finally {
    app = undefined;
    Logger.overrideLogger(new ConsoleLogger());
    vi.restoreAllMocks();
    for (const key of Object.keys(process.env))
      if (!(key in saved)) delete process.env[key];
    Object.assign(process.env, saved);
    vi.doUnmock('../src/platform/config/runtime-config.registration.js');
    vi.resetModules();
    await rm(directory, { recursive: true, force: true });
  }
});

/**
 * Starts the real AppModule with the current environment, which the config
 * registration reads when it is created. The `ping` spy calls through and is
 * installed after startup, so the startup ping is not counted.
 */
async function boot() {
  const fixtureRegistration = createRuntimeConfigRegistration(
    join(directory, '.env'),
  );
  vi.doMock('../src/platform/config/runtime-config.registration.js', () => ({
    runtimeConfigRegistration: fixtureRegistration,
  }));
  const { AppModule } = await import('../src/app.module.js');
  const service = await import('../src/platform/database/database.service.js');
  const fixture = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  app = fixture.createNestApplication<NestExpressApplication<Server>>();
  configureApplication(app);
  await app.init();
  activateStartupLogger(app);
  database = app.get(service.DatabaseService);
  output = '';
  return {
    client: agent(app.getHttpServer()),
    ping: vi.spyOn(database, 'ping'),
  };
}

const NO_CACHE = 'no-cache, no-store, must-revalidate';

/** Headers every probe response carries, whatever its status. */
function expectSharedHeaders(response: Response) {
  expect(response.headers['x-request-id']).toMatch(/^[\da-f-]{36}$/i);
  expect(response.headers['x-content-type-options']).toBe('nosniff');
  expect(response.headers['x-frame-options']).toBe('SAMEORIGIN');
  expect(response.headers['strict-transport-security']).toBe(
    'max-age=31536000; includeSubDomains',
  );
  expect(response.headers['content-security-policy']).toContain(
    "default-src 'self'",
  );
  expect(response.headers['x-powered-by']).toBeUndefined();
}

/** The approved Problem Details envelope, correlated with the response header. */
function expectProblem(response: Response, status: number, title: string) {
  expect(response.status).toBe(status);
  expect(response.headers['content-type']).toMatch(
    /^application\/problem\+json/,
  );
  const requestId = response.headers['x-request-id'];
  expect(JSON.parse(response.text)).toMatchObject({
    type: 'about:blank',
    title,
    status,
    requestId,
    instance: `urn:uuid:${requestId}`,
  });
}

/** Parsed JSON log records; every line the application writes is one. */
function logRecords() {
  return output
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Record<string, unknown>);
}

/**
 * The records of one request, once its access record is written: that one is
 * logged when the response finishes, which can follow the client's receipt.
 */
async function accessRecords(requestId: string) {
  return vi.waitFor(() => {
    const own = logRecords().filter(
      (record) => (record.req as { id?: string })?.id === requestId,
    );
    expect(own.some((record) => 'responseTime' in record)).toBe(true);
    return own;
  });
}

describe('liveness probe', () => {
  it('answers 200 without touching the database', async () => {
    const { client, ping } = await boot();

    const response = await client.get('/health/live');

    expect(response.status).toBe(200);
    expect(response.text).toBe('{"status":"ok"}');
    expect(ping).not.toHaveBeenCalled();
  });

  it('forbids caching and keeps the request ID and security headers', async () => {
    const { client } = await boot();

    const response = await client.get('/health/live');

    expect(response.headers['cache-control']).toBe(NO_CACHE);
    expectSharedHeaders(response);
  });

  it.each([
    ...['live', 'ready'].flatMap((probe) =>
      ['/api/v1', '/api', '/v1'].map(
        (prefix) => ['get', `${prefix}/health/${probe}`] as const,
      ),
    ),
    ['post', '/health/live'],
    ['delete', '/health/live'],
    ['post', '/health/ready'],
    ['delete', '/health/ready'],
  ] as const)('has no route for %s %s', async (method, path) => {
    const { client, ping } = await boot();

    const response = await client[method](path);

    expectProblem(response, 404, 'Not Found');
    expect(ping).not.toHaveBeenCalled();
  });
});

describe('readiness probe', () => {
  it('answers 200 after exactly one ping for each request', async () => {
    const { client, ping } = await boot();

    for (const requests of [1, 2]) {
      const response = await client.get('/health/ready');

      expect(response.status).toBe(200);
      expect(response.text).toBe('{"status":"ok"}');
      expect(ping).toHaveBeenCalledTimes(requests);
    }
  });

  it('forbids caching and keeps the request ID and security headers', async () => {
    const { client } = await boot();

    const response = await client.get('/health/ready');

    expect(response.headers['cache-control']).toBe(NO_CACHE);
    expectSharedHeaders(response);
  });
});

/** A rejected ping carrying a distinct sentinel for each connection detail. */
function driverError() {
  return Object.assign(
    new Error(
      'connect SENTINEL_HOST:SENTINEL_PORT as SENTINEL_USER/SENTINEL_PASSWORD',
    ),
    { address: 'SENTINEL_HOST', port: 'SENTINEL_PORT' },
  );
}

describe('readiness failure', () => {
  it('answers a correlated 503 with the fixed text and no connection detail', async () => {
    const { client, ping } = await boot();
    ping.mockRejectedValue(driverError());

    const response = await client.get('/health/ready');

    expectProblem(response, 503, 'Service Unavailable');
    expect(JSON.parse(response.text).detail).toBe(
      'The service is temporarily unavailable. Please try again later.',
    );
    expect(response.headers['cache-control']).toBe(NO_CACHE);
    expectSharedHeaders(response);
    expect(response.text).not.toContain('SENTINEL');
    await accessRecords(response.headers['x-request-id']);
    expect(output).not.toContain('SENTINEL');
  });
});

describe('probe logs', () => {
  it.each(['live', 'ready'])(
    'writes one access record for a successful %s probe',
    async (probe) => {
      const { client } = await boot();

      const response = await client.get(`/health/${probe}`);

      expect(
        await accessRecords(response.headers['x-request-id']),
      ).toMatchObject([
        { res: { statusCode: 200 }, responseTime: expect.any(Number) },
      ]);
      expect(logRecords()).toHaveLength(1);
    },
  );

  it('writes one filter error and one access record for a failed probe', async () => {
    const { client, ping } = await boot();
    ping.mockRejectedValue(new Error('unavailable'));

    const response = await client.get('/health/ready');

    const own = await accessRecords(response.headers['x-request-id']);
    expect(own).toHaveLength(2);
    expect(
      own.filter((record) => record.context === 'ProblemDetailsFilter'),
    ).toHaveLength(1);
    expect(own.filter((record) => 'responseTime' in record)).toHaveLength(1);
    // No other record at all, so Terminus wrote none outside the request either.
    expect(logRecords()).toHaveLength(2);
  });
});

describe('database outage', () => {
  let proxy: Awaited<ReturnType<typeof createDatabaseProxy>>;

  beforeEach(async () => {
    proxy = await createDatabaseProxy();
    process.env.DATABASE_URL = proxy.url;
  });

  // Runs before the outer hook, so the pool can close without waiting.
  afterEach(async () => {
    await proxy.close();
  });

  it('turns readiness to 503 and back while liveness stays 200', async () => {
    const { client } = await boot();
    const statuses = async () => ({
      live: (await client.get('/health/live')).status,
      ready: (await client.get('/health/ready')).status,
    });

    expect(await statuses()).toEqual({ live: 200, ready: 200 });
    proxy.use('drop');
    expect(await statuses()).toEqual({ live: 200, ready: 503 });
    proxy.use('forward');
    expect(await statuses()).toEqual({ live: 200, ready: 200 });

    // The `Host` header and client address are on every request record, so the
    // check is for driver text and the test user.
    expect(output).toContain('The database ping failed.');
    expect(output).not.toMatch(
      /minilib_test|Connection terminated|ECONNRE|EPIPE|timeout exceeded/,
    );
  });

  it('gives up after 3000 ms on a database that stays silent', async () => {
    const { client } = await boot();
    expect((await client.get('/health/ready')).status).toBe(200);
    proxy.use('silent');

    const started = performance.now();
    const response = await client.get('/health/ready');
    const elapsed = performance.now() - started;

    expectProblem(response, 503, 'Service Unavailable');
    // `ping` alone would fail only at its own five-second limit.
    expect(elapsed).toBeGreaterThanOrEqual(2900);
    expect(elapsed).toBeLessThan(4500);
    // The window alone would also pass another limit, such as 4000 ms.
    const failure = (
      await accessRecords(response.headers['x-request-id'])
    ).find((record) => record.context === 'ProblemDetailsFilter');
    expect(JSON.stringify(failure)).toContain('timeout of 3000ms exceeded');

    proxy.use('forward');
    expect((await client.get('/health/ready')).status).toBe(200);
  }, 15000);
});
