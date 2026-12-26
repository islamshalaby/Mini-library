import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Body, ConsoleLogger, Controller, Logger, Post } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import {
  configureApplication,
  activateStartupLogger,
} from '../src/platform/bootstrap/application-stages.js';
import { createRuntimeConfigRegistration } from '../src/platform/config/runtime-config.loader.js';
import { COMPOSE_TEST_DATABASE_URL } from './test-database.js';
import { request } from './http-request.js';

@Controller('parser-fixture')
class ParserFixture {
  /** Reports parsed length without reflecting input. */
  @Post()
  parse(@Body() body: { text?: string; nested?: { text: string } }) {
    return { length: (body.text ?? body.nested?.text ?? '').length };
  }
}

let app: NestExpressApplication | undefined;
let directory: string;
let saved: NodeJS.ProcessEnv;
let output: string;

beforeEach(async () => {
  saved = { ...process.env };
  for (const key of ['PORT', 'HOST', 'LOG_LEVEL', 'BODY_LIMIT', 'CORS_ORIGINS'])
    delete process.env[key];
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = COMPOSE_TEST_DATABASE_URL;
  directory = await mkdtemp(join(tmpdir(), 'minilib-parsers-'));
  output = '';
  vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
    output += chunk.toString();
    return true;
  });
});

/** Uses the real registration and defaults, including Nest's enabled default parsers. */
async function boot(limit?: string, disableDefaults = false) {
  const envFile = join(directory, '.env');
  if (limit !== undefined) await writeFile(envFile, `BODY_LIMIT=${limit}\n`);
  const registration = createRuntimeConfigRegistration(envFile);
  vi.doMock('../src/platform/config/runtime-config.registration.js', () => ({
    runtimeConfigRegistration: registration,
  }));
  const { AppModule } = await import('../src/app.module.js');
  const module = await Test.createTestingModule({
    imports: [AppModule],
    controllers: [ParserFixture],
  }).compile();
  app = module.createNestApplication<NestExpressApplication>(
    disableDefaults ? { bodyParser: false } : {},
  );
  configureApplication(app);
  await app.init();
  activateStartupLogger(app);
  output = '';
  return app.getHttpServer();
}

afterEach(async () => {
  await app?.close();
  app = undefined;
  Logger.overrideLogger(new ConsoleLogger());
  vi.restoreAllMocks();
  for (const key of Object.keys(process.env))
    if (!(key in saved)) delete process.env[key];
  Object.assign(process.env, saved);
  vi.doUnmock('../src/platform/config/runtime-config.registration.js');
  vi.resetModules();
  await rm(directory, { recursive: true, force: true });
});

it.each(['application/json', 'application/x-www-form-urlencoded'])(
  'enforces %s at, below and above a configured 1kb limit',
  async (type) => {
    const server = await boot('1kb');
    for (const bytes of [1023, 1024, 1025]) {
      const text = 'x'.repeat(bytes - (type === 'application/json' ? 11 : 5));
      const body =
        type === 'application/json' ? JSON.stringify({ text }) : `text=${text}`;
      expect(Buffer.byteLength(body)).toBe(bytes);
      const response = await request(
        server,
        'POST',
        '/api/v1/parser-fixture',
        body,
        { 'Content-Type': type },
      );
      expect(response.status).toBe(bytes > 1024 ? 413 : 201);
      if (bytes <= 1024) expect(response.body).toEqual({ length: text.length });
      else {
        expect(response.headers['content-type']).toMatch(
          /^application\/problem\+json/,
        );
        expect(response.body).toMatchObject({
          type: 'about:blank',
          title: 'Payload Too Large',
          detail: 'The request payload exceeds the maximum allowed size.',
          requestId: response.headers['x-request-id'],
          instance: `urn:uuid:${response.headers['x-request-id']}`,
        });
      }
    }
    expect(
      output
        .trim()
        .split('\n')
        .filter((line) => 'responseTime' in JSON.parse(line)),
    ).toHaveLength(3);
  },
);

it.each(['application/json', 'application/x-www-form-urlencoded'])(
  'uses the default 100kb boundary for %s',
  async (type) => {
    const server = await boot();
    for (const bytes of [102399, 102400, 102401]) {
      const text = 'x'.repeat(bytes - (type === 'application/json' ? 11 : 5));
      const body =
        type === 'application/json' ? JSON.stringify({ text }) : `text=${text}`;
      expect(
        (
          await request(server, 'POST', '/api/v1/parser-fixture', body, {
            'Content-Type': type,
          })
        ).status,
      ).toBe(bytes > 102400 ? 413 : 201);
    }
  },
);

it.each([false, true])(
  'registers parsers by name so defaults cannot preempt a larger limit (bodyParser:false %s)',
  async (disableDefaults) => {
    const server = await boot('200kb', disableDefaults);
    for (const type of [
      'application/json',
      'application/x-www-form-urlencoded',
    ]) {
      const text = 'x'.repeat(150000);
      const response = await request(
        server,
        'POST',
        '/api/v1/parser-fixture',
        type === 'application/json' ? JSON.stringify({ text }) : `text=${text}`,
        { 'Content-Type': type },
      );
      expect(response.status).toBe(201);
      expect(response.body).toEqual({ length: 150000 });
    }
  },
);

it('parses nested urlencoded data with extended: true', async () => {
  const response = await request(
    await boot(),
    'POST',
    '/api/v1/parser-fixture',
    'nested[text]=abc',
    { 'Content-Type': 'application/x-www-form-urlencoded' },
  );
  expect(response.status).toBe(201);
  expect(response.body).toEqual({ length: 3 });
});

it.each([
  [
    'application/json',
    undefined,
    '{"SENTINEL_JSON_FRAGMENT":',
    400,
    'Bad Request',
    'The request body is not valid JSON.',
  ],
  [
    'application/json; charset=iso-8859-1',
    undefined,
    '{}',
    415,
    'Unsupported Media Type',
    'The request media type, charset, or content encoding is not supported.',
  ],
  [
    'application/json',
    'SENTINEL_ENCODING',
    '{}',
    415,
    'Unsupported Media Type',
    'The request media type, charset, or content encoding is not supported.',
  ],
])(
  'safely maps parser errors for %s / %s',
  async (type, encoding, body, status, title, detail) => {
    const server = await boot();
    const response = await request(
      server,
      'POST',
      '/api/v1/parser-fixture?token=SENTINEL_URL',
      body!,
      {
        'Content-Type': type!,
        ...(encoding ? { 'Content-Encoding': encoding } : {}),
      },
    );
    expect(response.status).toBe(status);
    expect(response.headers['content-type']).toMatch(
      /^application\/problem\+json/,
    );
    const id = response.headers['x-request-id'];
    expect(id).toMatch(/^[\da-f-]{36}$/i);
    expect(response.body).toEqual({
      type: 'about:blank',
      title,
      status,
      detail,
      requestId: id,
      instance: `urn:uuid:${id}`,
    });
    expect(response.text).not.toContain('SENTINEL');
    expect(output).not.toContain('SENTINEL');
    const records = output
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line));
    expect(records.filter((record) => 'responseTime' in record)).toHaveLength(
      1,
    );
    expect(records[0]).toMatchObject({
      req: { id },
      res: { statusCode: status },
    });
  },
);
