import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  Body,
  ConsoleLogger,
  Controller,
  Get,
  Logger,
  Post,
} from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { agent, type Response } from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import {
  activateStartupLogger,
  configureApplication,
} from '../src/platform/bootstrap/application-stages.js';
import { createRuntimeConfigRegistration } from '../src/platform/config/runtime-config.loader.js';
import { COMPOSE_TEST_DATABASE_URL } from './test-database.js';

const ALLOWED_PRIMARY = 'https://reader.example';
const ALLOWED_SECONDARY = 'http://localhost:5173';
const DISALLOWED_ORIGIN = 'https://other.example';
const SUPPLIED_REQUEST_ID = '01234567-89ab-4def-8123-456789abcdef';

const EXPECTED_SECURITY_HEADERS: Record<string, string> = {
  'content-security-policy':
    "default-src 'self';base-uri 'self';font-src 'self' https: data:;form-action 'self';frame-ancestors 'self';img-src 'self' data:;object-src 'none';script-src 'self';script-src-attr 'none';style-src 'self' https: 'unsafe-inline';upgrade-insecure-requests",
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-resource-policy': 'same-origin',
  'origin-agent-cluster': '?1',
  'referrer-policy': 'no-referrer',
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
  'x-content-type-options': 'nosniff',
  'x-dns-prefetch-control': 'off',
  'x-download-options': 'noopen',
  'x-frame-options': 'SAMEORIGIN',
  'x-permitted-cross-domain-policies': 'none',
  'x-xss-protection': '0',
};

@Controller('security-fixture')
class SecurityFixtureController {
  /** Serves a minimal 200 JSON response for header and CORS checks. */
  @Get('ok')
  ok() {
    return { status: 'ok' };
  }

  /** Validates a small JSON payload to cover 400 validation and 413 parser errors. */
  @Post('validated')
  validated(
    @Body({ schema: z.strictObject({ text: z.string().min(2) }) })
    body: unknown,
  ) {
    return body;
  }

  /** Triggers an unexpected 500 error handled by ProblemDetailsFilter. */
  @Get('fail')
  fail(): never {
    throw new Error('SENTINEL_UNEXPECTED_SECURITY_ERROR');
  }
}

/** Asserts all 12 Nest default security headers and absence of X-Powered-By. */
function expectSecurityHeaders(response: Response): void {
  for (const [name, expected] of Object.entries(EXPECTED_SECURITY_HEADERS)) {
    expect(response.headers[name], `header ${name}`).toBe(expected);
  }
  expect(response.headers['x-powered-by']).toBeUndefined();
}

/** Asserts that no CORS grant headers were emitted on a response. */
function expectNoCorsHeaders(response: Response): void {
  expect(response.headers['access-control-allow-origin']).toBeUndefined();
  expect(response.headers['access-control-allow-credentials']).toBeUndefined();
  expect(response.headers['access-control-allow-methods']).toBeUndefined();
  expect(response.headers['access-control-allow-headers']).toBeUndefined();
  expect(response.headers['access-control-expose-headers']).toBeUndefined();
}

/** Asserts that a response is correlated 404 Problem Details. */
function expectCorrelated404Problem(response: Response): string {
  expect(response.status).toBe(404);
  expect(response.headers['content-type']).toMatch(
    /^application\/problem\+json/,
  );
  const requestId = String(response.headers['x-request-id'] ?? '');
  expect(requestId).toMatch(/^[\da-f-]{36}$/i);
  expect(response.body).toMatchObject({
    type: 'about:blank',
    title: 'Not Found',
    status: 404,
    detail: 'The requested resource was not found.',
    requestId,
    instance: `urn:uuid:${requestId}`,
  });
  return requestId;
}

/** Parses emitted Pino JSON lines into structured records. */
function parseAccessLogs(output: string): Record<string, unknown>[] {
  return output
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Record<string, unknown>)
    .filter((record) => 'responseTime' in record);
}

describe('HTTP security headers and CORS (e2e)', () => {
  let app: NestExpressApplication | undefined;
  let directory: string;
  let saved: NodeJS.ProcessEnv;
  let output: string;

  beforeEach(async () => {
    saved = { ...process.env };
    for (const key of [
      'PORT',
      'HOST',
      'LOG_LEVEL',
      'BODY_LIMIT',
      'CORS_ORIGINS',
    ]) {
      delete process.env[key];
    }
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = COMPOSE_TEST_DATABASE_URL;
    directory = await mkdtemp(join(tmpdir(), 'minilib-security-cors-'));
    output = '';
    vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
      output += chunk.toString();
      return true;
    });
  });

  afterEach(async () => {
    await app?.close();
    app = undefined;
    Logger.overrideLogger(new ConsoleLogger());
    vi.restoreAllMocks();
    for (const key of Object.keys(process.env)) {
      if (!(key in saved)) delete process.env[key];
    }
    Object.assign(process.env, saved);
    vi.doUnmock('../src/platform/config/runtime-config.registration.js');
    vi.resetModules();
    await rm(directory, { recursive: true, force: true });
  });

  /** Boots AppModule with an isolated .env fixture and the shared configureApplication path. */
  async function boot(envContent = ''): Promise<NestExpressApplication> {
    const envFile = join(directory, '.env');
    if (envContent) await writeFile(envFile, envContent);
    const registration = createRuntimeConfigRegistration(envFile);
    vi.doMock('../src/platform/config/runtime-config.registration.js', () => ({
      runtimeConfigRegistration: registration,
    }));
    const { AppModule } = await import('../src/app.module.js');
    const module = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [SecurityFixtureController],
    }).compile();
    app = module.createNestApplication<NestExpressApplication>();
    configureApplication(app);
    await app.init();
    activateStartupLogger(app);
    output = '';
    return app;
  }

  it('emits all 12 security headers and omits X-Powered-By across 2xx, 400, 404, 413, and 500 with empty CORS allowlist', async () => {
    const instance = await boot('BODY_LIMIT=1kb\n');
    const client = agent(instance.getHttpServer());

    const ok = await client
      .get('/api/v1/security-fixture/ok')
      .set('Origin', ALLOWED_PRIMARY);
    expect(ok.status).toBe(200);
    expectSecurityHeaders(ok);
    expectNoCorsHeaders(ok);

    const validationError = await client
      .post('/api/v1/security-fixture/validated')
      .set('Origin', ALLOWED_PRIMARY)
      .send({ text: 'a' });
    expect(validationError.status).toBe(400);
    expectSecurityHeaders(validationError);
    expectNoCorsHeaders(validationError);

    const notFound = await client
      .get('/unknown')
      .set('Origin', ALLOWED_PRIMARY);
    expectCorrelated404Problem(notFound);
    expectSecurityHeaders(notFound);
    expectNoCorsHeaders(notFound);

    const tooLarge = await client
      .post('/api/v1/security-fixture/validated')
      .set('Origin', ALLOWED_PRIMARY)
      .send({ text: 'x'.repeat(2048) });
    expect(tooLarge.status).toBe(413);
    expectSecurityHeaders(tooLarge);
    expectNoCorsHeaders(tooLarge);

    const serverError = await client
      .get('/api/v1/security-fixture/fail')
      .set('Origin', ALLOWED_PRIMARY);
    expect(serverError.status).toBe(500);
    expectSecurityHeaders(serverError);
    expectNoCorsHeaders(serverError);
    expect(serverError.text).not.toContain(
      'SENTINEL_UNEXPECTED_SECURITY_ERROR',
    );
  });

  it('does not intercept OPTIONS with 204 when CORS_ORIGINS is absent', async () => {
    const instance = await boot();
    const response = await agent(instance.getHttpServer())
      .options('/api/v1/security-fixture/ok')
      .set('Origin', ALLOWED_PRIMARY)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'X-Custom-Secret')
      .set('X-Request-Id', SUPPLIED_REQUEST_ID);

    expect(expectCorrelated404Problem(response)).toBe(SUPPLIED_REQUEST_ID);
    expectSecurityHeaders(response);
    expectNoCorsHeaders(response);
    expect(response.headers['access-control-allow-headers']).toBeUndefined();

    const accessLogs = parseAccessLogs(output);
    expect(accessLogs).toHaveLength(1);
    expect(accessLogs[0]).toMatchObject({
      req: { id: SUPPLIED_REQUEST_ID, method: 'OPTIONS' },
      res: { statusCode: 404 },
    });
  });

  it.each([ALLOWED_PRIMARY, ALLOWED_SECONDARY])(
    'grants exact-match CORS and 204 preflight with correlation logging for allowed origin %s',
    async (origin) => {
      const instance = await boot(
        `CORS_ORIGINS=${ALLOWED_PRIMARY}, ${ALLOWED_SECONDARY}\nBODY_LIMIT=1kb\n`,
      );
      const client = agent(instance.getHttpServer());

      const actual = await client
        .get('/api/v1/security-fixture/ok')
        .set('Origin', origin)
        .set('X-Request-Id', SUPPLIED_REQUEST_ID);
      expect(actual.status).toBe(200);
      expectSecurityHeaders(actual);
      expect(actual.headers['access-control-allow-origin']).toBe(origin);
      expect(actual.headers['access-control-allow-origin']).not.toBe('*');
      expect(actual.headers['vary']).toContain('Origin');
      expect(actual.headers['access-control-expose-headers']).toBe(
        'x-request-id',
      );
      expect(
        actual.headers['access-control-allow-credentials'],
      ).toBeUndefined();
      expect(actual.headers['x-request-id']).toBe(SUPPLIED_REQUEST_ID);

      output = '';
      const preflight = await client
        .options('/api/v1/security-fixture/validated')
        .set('Origin', origin)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'X-Custom-Secret')
        .set('X-Request-Id', SUPPLIED_REQUEST_ID);
      expect(preflight.status).toBe(204);
      expectSecurityHeaders(preflight);
      expect(preflight.headers['access-control-allow-origin']).toBe(origin);
      expect(preflight.headers['access-control-allow-origin']).not.toBe('*');
      expect(preflight.headers['vary']).toContain('Origin');
      expect(preflight.headers['access-control-allow-methods']).toBe(
        'GET,HEAD,PUT,PATCH,POST,DELETE',
      );
      expect(preflight.headers['access-control-allow-headers']).toBe(
        'Content-Type,Accept,X-Request-Id',
      );
      expect(preflight.headers['access-control-allow-headers']).not.toContain(
        'X-Custom-Secret',
      );
      expect(preflight.headers['access-control-expose-headers']).toBe(
        'x-request-id',
      );
      expect(
        preflight.headers['access-control-allow-credentials'],
      ).toBeUndefined();
      expect(preflight.headers['x-request-id']).toBe(SUPPLIED_REQUEST_ID);

      const accessLogs = parseAccessLogs(output);
      expect(accessLogs).toHaveLength(1);
      expect(accessLogs[0]).toMatchObject({
        req: { id: SUPPLIED_REQUEST_ID, method: 'OPTIONS' },
        res: { statusCode: 204 },
      });
    },
  );

  it('keeps CORS and security headers on parser 413, validation 400, malformed JSON 400, 404, and 500 for allowed origins', async () => {
    const instance = await boot(
      `CORS_ORIGINS=${ALLOWED_PRIMARY}\nBODY_LIMIT=1kb\n`,
    );
    const client = agent(instance.getHttpServer());

    const responses = [
      {
        status: 413,
        res: await client
          .post('/api/v1/security-fixture/validated')
          .set('Origin', ALLOWED_PRIMARY)
          .send({ text: 'x'.repeat(2048) }),
      },
      {
        status: 400,
        res: await client
          .post('/api/v1/security-fixture/validated')
          .set('Origin', ALLOWED_PRIMARY)
          .set('Content-Type', 'application/json')
          .send('{"text":'),
      },
      {
        status: 400,
        res: await client
          .post('/api/v1/security-fixture/validated')
          .set('Origin', ALLOWED_PRIMARY)
          .send({ text: 'a' }),
      },
      {
        status: 404,
        res: await client.get('/unknown').set('Origin', ALLOWED_PRIMARY),
      },
      {
        status: 500,
        res: await client
          .get('/api/v1/security-fixture/fail')
          .set('Origin', ALLOWED_PRIMARY),
      },
    ];

    for (const { status, res } of responses) {
      expect(res.status).toBe(status);
      expectSecurityHeaders(res);
      expect(res.headers['access-control-allow-origin']).toBe(ALLOWED_PRIMARY);
      expect(res.headers['vary']).toContain('Origin');
      expect(res.headers['access-control-expose-headers']).toBe('x-request-id');
      expect(res.headers['access-control-allow-credentials']).toBeUndefined();
    }
  });

  it.each([
    DISALLOWED_ORIGIN,
    'https://reader.example.evil',
    'https://sub.reader.example',
    'http://reader.example',
    'null',
  ])(
    'withholds CORS headers and returns correlated 404 Problem Details on OPTIONS for disallowed origin %s',
    async (origin) => {
      const instance = await boot(`CORS_ORIGINS=${ALLOWED_PRIMARY}\n`);
      const client = agent(instance.getHttpServer());

      const actual = await client
        .get('/api/v1/security-fixture/ok')
        .set('Origin', origin);
      expect(actual.status).toBe(200);
      expectSecurityHeaders(actual);
      expectNoCorsHeaders(actual);

      output = '';
      const preflight = await client
        .options('/api/v1/security-fixture/ok')
        .set('Origin', origin)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'X-Custom-Secret')
        .set('X-Request-Id', SUPPLIED_REQUEST_ID);
      expect(expectCorrelated404Problem(preflight)).toBe(SUPPLIED_REQUEST_ID);
      expectSecurityHeaders(preflight);
      expectNoCorsHeaders(preflight);
      expect(preflight.headers['access-control-allow-headers']).toBeUndefined();

      const accessLogs = parseAccessLogs(output);
      expect(accessLogs).toHaveLength(1);
      expect(accessLogs[0]).toMatchObject({
        req: { id: SUPPLIED_REQUEST_ID, method: 'OPTIONS' },
        res: { statusCode: 404 },
      });
    },
  );

  it('withholds CORS headers and does not return 204 preflight when Origin header is absent', async () => {
    const instance = await boot(`CORS_ORIGINS=${ALLOWED_PRIMARY}\n`);
    const client = agent(instance.getHttpServer());

    const actual = await client.get('/api/v1/security-fixture/ok');
    expect(actual.status).toBe(200);
    expectSecurityHeaders(actual);
    expectNoCorsHeaders(actual);

    const preflight = await client.options('/api/v1/security-fixture/ok');
    expectCorrelated404Problem(preflight);
    expectSecurityHeaders(preflight);
    expectNoCorsHeaders(preflight);
  });
});
