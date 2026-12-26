import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  VERSION_NEUTRAL,
  HttpException,
  Param,
  ConsoleLogger,
  Logger,
} from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { request, type HttpResponse } from './http-request.js';
import { vi } from 'vitest';
import { z } from 'zod';
import {
  configureApplication,
  activateStartupLogger,
} from '../src/platform/bootstrap/application-stages.js';
import { createRuntimeConfigRegistration } from '../src/platform/config/runtime-config.loader.js';
import { COMPOSE_TEST_DATABASE_URL } from './test-database.js';

@Controller('http-fixture')
class HttpFixture {
  /** Validates nested body shapes through the global Nest pipe. */
  @Post('body')
  body(
    @Body({
      schema: z.strictObject({
        items: z.array(z.strictObject({ title: z.string().min(2) })),
      }),
    })
    body: unknown,
  ) {
    return body;
  }

  /** Validates object query schemas. */
  @Get('query')
  query(
    @Query({ schema: z.object({ page: z.string().regex(/^[1-9][0-9]*$/) }) })
    query: unknown,
  ) {
    return query;
  }

  /** Validates all path parameters as an object. */
  @Get('param/:id')
  param(
    @Param({ schema: z.object({ id: z.string().uuid() }) }) param: unknown,
  ) {
    return param;
  }

  /** Rejects unsafe record keys and custom regex messages. */
  @Post('record')
  record(
    @Body({
      schema: z.object({
        records: z.record(
          z.string().regex(/^APPROVED_PATTERN_SENTINEL$/),
          z.string(),
        ),
      }),
    })
    body: unknown,
  ) {
    return body;
  }

  /** Exercises status mapping without shipping a product handler. */
  @Get('status/:status')
  status(@Param('status') status: string): never {
    throw new HttpException('SENTINEL_INTERNAL_MESSAGE', Number(status));
  }

  /** Exercises unexpected errors and safe internal logging. */
  @Get('unexpected')
  unexpected(): never {
    throw new Error('SENTINEL_INTERNAL_STACK');
  }

  /** Exercises explicitly trusted custom details. */
  @Get('custom/:status')
  async custom(@Param('status') status: string): Promise<never> {
    const { ProblemDetailsException } =
      await import('../src/platform/http/problem-details.exception.js');
    throw new ProblemDetailsException({
      status: Number(status),
      detail: 'Safe custom detail.',
      title: 'Custom title',
      type: 'urn:fixture:custom',
      cause: new Error('SENTINEL_CAUSE'),
    });
  }
}

@Controller({ path: 'health', version: VERSION_NEUTRAL })
class HealthFixture {
  /** Proves the reserved neutral health paths bypass prefix and versioning. */
  @Get(['live', 'ready'])
  health() {
    return { status: 'ok' };
  }
}

let app: NestExpressApplication;
let directory: string;
let saved: NodeJS.ProcessEnv;
let output: string;
const prefix = '/api/v1';

beforeEach(async () => {
  saved = { ...process.env };
  for (const key of ['PORT', 'HOST', 'LOG_LEVEL', 'BODY_LIMIT', 'CORS_ORIGINS'])
    delete process.env[key];
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = COMPOSE_TEST_DATABASE_URL;
  directory = await mkdtemp(join(tmpdir(), 'minilib-problems-'));
  output = '';
  vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
    output += chunk.toString();
    return true;
  });
  const fixtureRegistration = createRuntimeConfigRegistration(
    join(directory, '.env'),
  );
  vi.doMock('../src/platform/config/runtime-config.registration.js', () => ({
    runtimeConfigRegistration: fixtureRegistration,
  }));
  const { AppModule } = await import('../src/app.module.js');
  const module = await Test.createTestingModule({
    imports: [AppModule],
    controllers: [HttpFixture, HealthFixture],
  }).compile();
  app = module.createNestApplication<NestExpressApplication>();
  configureApplication(app);
  await app.init();
  activateStartupLogger(app);
  output = '';
});

afterEach(async () => {
  await app?.close();
  Logger.overrideLogger(new ConsoleLogger());
  vi.restoreAllMocks();
  for (const key of Object.keys(process.env))
    if (!(key in saved)) delete process.env[key];
  Object.assign(process.env, saved);
  vi.doUnmock('../src/platform/config/runtime-config.registration.js');
  vi.resetModules();
  await rm(directory, { recursive: true, force: true });
});

/** Verifies the public identity and media type independently of error mapping. */
function problem(response: HttpResponse, status: number) {
  expect(response.status).toBe(status);
  expect(response.headers['content-type']).toMatch(
    /^application\/problem\+json/,
  );
  const id = response.headers['x-request-id'];
  expect(id).toMatch(/^[\da-f-]{36}$/i);
  expect(response.body).toMatchObject({
    status,
    requestId: id,
    instance: `urn:uuid:${id}`,
  });
  expect(response.text).not.toContain('SENTINEL');
}

it.each([
  [400, 'Bad Request', 'The request is invalid or malformed.'],
  [401, 'Unauthorized', 'Authentication is required.'],
  [403, 'Forbidden', 'You do not have permission to perform this action.'],
  [404, 'Not Found', 'The requested resource was not found.'],
  [
    405,
    'Method Not Allowed',
    'The HTTP method is not allowed for this resource.',
  ],
  [
    409,
    'Conflict',
    'The request conflicts with the current state of the resource.',
  ],
  [
    413,
    'Payload Too Large',
    'The request payload exceeds the maximum allowed size.',
  ],
  [
    415,
    'Unsupported Media Type',
    'The request media type, charset, or content encoding is not supported.',
  ],
  [429, 'Too Many Requests', 'Too many requests. Please try again later.'],
  [422, 'Unprocessable Entity', 'The request could not be completed.'],
  [500, 'Internal Server Error', 'An unexpected internal error occurred.'],
  [503, 'Service Unavailable', 'An unexpected internal error occurred.'],
])(
  'maps HTTP %s to fixed safe Problem Details',
  async (status, title, detail) => {
    const response = await request(
      app.getHttpServer(),
      'GET',
      `${prefix}/http-fixture/status/${status}`,
    );
    problem(response, Number(status));
    expect(response.body).toEqual({
      type: 'about:blank',
      title,
      status,
      detail,
      requestId: response.headers['x-request-id'],
      instance: `urn:uuid:${response.headers['x-request-id']}`,
    });
  },
);

it('hides unexpected error messages and stacks', async () => {
  const response = await request(
    app.getHttpServer(),
    'GET',
    `${prefix}/http-fixture/unexpected`,
  );
  problem(response, 500);
  expect(response.body.detail).toBe('An unexpected internal error occurred.');
  expect(output).toContain('ProblemDetailsFilter');
});

it('permits only custom 4xx details', async () => {
  const client = await request(
    app.getHttpServer(),
    'GET',
    `${prefix}/http-fixture/custom/409`,
  );
  problem(client, 409);
  expect(client.body).toMatchObject({
    type: 'urn:fixture:custom',
    title: 'Custom title',
    detail: 'Safe custom detail.',
  });
  const server = await request(
    app.getHttpServer(),
    'GET',
    `${prefix}/http-fixture/custom/500`,
  );
  problem(server, 500);
  expect(server.body).toMatchObject({
    type: 'about:blank',
    title: 'Internal Server Error',
    detail: 'An unexpected internal error occurred.',
  });
});

it('validates nested bodies with safe fixed issue text', async () => {
  const response = await request(
    app.getHttpServer(),
    'POST',
    `${prefix}/http-fixture/body`,
    JSON.stringify({ items: [{ title: 'x', SENTINEL_KEY: 'SENTINEL_VALUE' }] }),
    { 'Content-Type': 'application/json' },
  );
  problem(response, 400);
  expect(response.body).toMatchObject({
    type: 'urn:mini-library:problem:validation-error',
    title: 'Validation Failed',
    detail: 'Request validation failed.',
    errors: [
      {
        path: 'items.0.title',
        code: 'too_small',
        message: 'Value is below the minimum allowed size or range.',
      },
      {
        path: 'items.0',
        code: 'unrecognized_field',
        message: 'Unrecognized field is not allowed.',
      },
    ],
  });
  expect(response.body).not.toHaveProperty('errorsTruncated');
});

it('validates body, query and object params while accepting valid values', async () => {
  const valid = { items: [{ title: 'Approved' }] };
  expect(
    (
      await request(
        app.getHttpServer(),
        'POST',
        `${prefix}/http-fixture/body`,
        JSON.stringify(valid),
        { 'Content-Type': 'application/json' },
      )
    ).body,
  ).toEqual(valid);
  expect(
    (
      await request(
        app.getHttpServer(),
        'GET',
        `${prefix}/http-fixture/query?page=1`,
      )
    ).body,
  ).toEqual({ page: '1' });
  const id = '01234567-89ab-4def-8123-456789abcdef';
  expect(
    (
      await request(
        app.getHttpServer(),
        'GET',
        `${prefix}/http-fixture/param/${id}`,
      )
    ).body,
  ).toEqual({ id });
  for (const path of [
    'query?page=bad',
    'query?page=1&page=2',
    'param/not-a-uuid',
  ]) {
    const response = await request(
      app.getHttpServer(),
      'GET',
      `${prefix}/http-fixture/${path}`,
    );
    problem(response, 400);
    expect(response.body.type).toBe(
      'urn:mini-library:problem:validation-error',
    );
  }
});

it('hides invalid record key names, regexes and raw issue messages', async () => {
  const response = await request(
    app.getHttpServer(),
    'POST',
    `${prefix}/http-fixture/record`,
    '{"records":{"SENTINEL_KEY":"value"}}',
    { 'Content-Type': 'application/json' },
  );
  problem(response, 400);
  expect(response.body.errors).toEqual([
    {
      path: 'records',
      code: 'invalid_key',
      message: 'Object contains an invalid key.',
    },
  ]);
});

it('serves neutral health fixtures only at their reserved paths', async () => {
  for (const path of ['/health/live', '/health/ready']) {
    const response = await request(app.getHttpServer(), 'GET', path);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  }
});

it.each([
  '/',
  '/?token=SENTINEL_URL',
  '/unknown',
  '/api/v1/unknown',
  '/http-fixture/query?page=1',
  '/api/http-fixture/query?page=1',
  '/v1/http-fixture/query?page=1',
  '/api/v1/health/live',
])('returns safe Problem Details for unmatched %s', async (path) => {
  const response = await request(app.getHttpServer(), 'GET', path);
  problem(response, 404);
  expect(response.body.detail).toBe('The requested resource was not found.');
});

it('returns Problem Details for wrong methods', async () => {
  problem(
    await request(
      app.getHttpServer(),
      'DELETE',
      `${prefix}/http-fixture/query`,
    ),
    404,
  );
});

it.each([
  ['GET', '/unknown', undefined],
  ['POST', '/api/v1/http-fixture/body', '{"SENTINEL_FRAGMENT":'],
  [
    'POST',
    '/api/v1/http-fixture/body',
    JSON.stringify({ text: 'x'.repeat(103000) }),
  ],
])(
  'access-logs %s %s exactly once even before routing',
  async (method, path, body) => {
    const response = await request(app.getHttpServer(), method!, path!, body, {
      'Content-Type': 'application/json',
    });
    problem(
      response,
      body === undefined ? 404 : body.length > 102400 ? 413 : 400,
    );
    const records = output
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line));
    const access = records.filter((record) => 'responseTime' in record);
    expect(access).toHaveLength(1);
    expect(access[0]).toMatchObject({
      req: { id: response.body.requestId },
      res: { statusCode: response.status },
    });
    expect(output).not.toContain('SENTINEL_FRAGMENT');
  },
);

it('caps validation errors at the actual HTTP boundary', async () => {
  const response = await request(
    app.getHttpServer(),
    'POST',
    `${prefix}/http-fixture/body`,
    JSON.stringify({
      items: Array.from({ length: 30 }, () => ({ title: '' })),
    }),
    { 'Content-Type': 'application/json' },
  );
  problem(response, 400);
  expect(response.body.errors).toHaveLength(25);
  expect(response.body.errorsTruncated).toBe(true);
  expect((response.body.errors as { path: string }[])[24].path).toBe(
    'items.24.title',
  );
});

it('uses an empty path for a root schema issue and never adds location', async () => {
  const response = await request(
    app.getHttpServer(),
    'POST',
    `${prefix}/http-fixture/body`,
    '[]',
    { 'Content-Type': 'application/json' },
  );
  problem(response, 400);
  expect(response.body.errors).toEqual([
    {
      path: '',
      code: 'invalid_type',
      message: 'Value is missing or has an invalid type.',
    },
  ]);
});
