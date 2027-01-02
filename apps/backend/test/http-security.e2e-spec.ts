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

const CALLING_ORIGIN = 'https://reader.example';
/** The removed setting, still listing the calling site (TD-085). */
const LEFTOVER_SETTING = `CORS_ORIGINS=${CALLING_ORIGIN}\n`;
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
  /** Serves a minimal 200 JSON response for header checks. */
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

/** Asserts that no CORS header of any name was emitted on a response. */
function expectNoCorsHeaders(response: Response): void {
  const corsHeaders = Object.keys(response.headers).filter((name) =>
    name.startsWith('access-control-'),
  );
  expect(corsHeaders).toEqual([]);
  expect(response.headers['vary'] ?? '').not.toContain('Origin');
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

describe('HTTP security headers (e2e)', () => {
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
    directory = await mkdtemp(join(tmpdir(), 'minilib-security-'));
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

  it.each([
    ['without the removed setting', ''],
    ['with the removed setting listing the caller', LEFTOVER_SETTING],
  ])(
    'emits all 12 security headers and no CORS header across 200, 400, 404, 413 and 500 %s',
    async (_case, leftover) => {
      const instance = await boot(`${leftover}BODY_LIMIT=1kb\n`);
      const client = agent(instance.getHttpServer());

      const responses = [
        {
          status: 200,
          res: await client
            .get('/api/v1/security-fixture/ok')
            .set('Origin', CALLING_ORIGIN),
        },
        {
          status: 400,
          res: await client
            .post('/api/v1/security-fixture/validated')
            .set('Origin', CALLING_ORIGIN)
            .send({ text: 'a' }),
        },
        {
          status: 400,
          res: await client
            .post('/api/v1/security-fixture/validated')
            .set('Origin', CALLING_ORIGIN)
            .set('Content-Type', 'application/json')
            .send('{"text":'),
        },
        {
          status: 404,
          res: await client.get('/unknown').set('Origin', CALLING_ORIGIN),
        },
        {
          status: 413,
          res: await client
            .post('/api/v1/security-fixture/validated')
            .set('Origin', CALLING_ORIGIN)
            .send({ text: 'x'.repeat(2048) }),
        },
        {
          status: 500,
          res: await client
            .get('/api/v1/security-fixture/fail')
            .set('Origin', CALLING_ORIGIN),
        },
      ];

      for (const { status, res } of responses) {
        expect(res.status).toBe(status);
        expectSecurityHeaders(res);
        expectNoCorsHeaders(res);
        expect(res.text).not.toContain('SENTINEL_UNEXPECTED_SECURITY_ERROR');
      }
      expectCorrelated404Problem(responses[3].res);
    },
  );

  it.each([
    ['without the removed setting', '', undefined],
    ['with the removed setting in .env', LEFTOVER_SETTING, undefined],
    ['with the removed setting in the process', '', CALLING_ORIGIN],
  ])(
    'answers a preflight with a correlated 404, logged once, %s',
    async (_case, envContent, processValue) => {
      if (processValue !== undefined) process.env.CORS_ORIGINS = processValue;
      const instance = await boot(envContent);
      const response = await agent(instance.getHttpServer())
        .options('/api/v1/security-fixture/ok')
        .set('Origin', CALLING_ORIGIN)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'X-Custom-Secret')
        .set('X-Request-Id', SUPPLIED_REQUEST_ID);

      expect(expectCorrelated404Problem(response)).toBe(SUPPLIED_REQUEST_ID);
      expectSecurityHeaders(response);
      expectNoCorsHeaders(response);

      const accessLogs = parseAccessLogs(output);
      expect(accessLogs).toHaveLength(1);
      expect(accessLogs[0]).toMatchObject({
        req: { id: SUPPLIED_REQUEST_ID, method: 'OPTIONS' },
        res: { statusCode: 404 },
      });
    },
  );

  it('answers OPTIONS without an Origin header with a correlated 404', async () => {
    const instance = await boot(LEFTOVER_SETTING);
    const client = agent(instance.getHttpServer());

    const response = await client.options('/api/v1/security-fixture/ok');
    expectCorrelated404Problem(response);
    expectSecurityHeaders(response);
    expectNoCorsHeaders(response);
  });
});
