import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import type { Server } from 'node:http';
import { Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { Logger as PinoNestLogger, PinoLogger } from 'nestjs-pino';
import {
  ConsoleLogger,
  Controller,
  Get,
  Header,
  HttpCode,
  Logger,
  Post,
} from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { agent } from 'supertest';
import { vi } from 'vitest';
import {
  activateStartupLogger,
  configureApplication,
} from '../src/platform/bootstrap/application-stages.js';
import { createRuntimeConfigRegistration } from '../src/platform/config/runtime-config.loader.js';
import { COMPOSE_TEST_DATABASE_URL } from './test-database.js';

const suppliedId = '01234567-89AB-4DEF-8123-456789ABCDEF';
const generatedId =
  /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/;

@Controller('logging-fixture')
class LoggingFixtureController {
  /** Returns real redirect and cookie headers for the response log projection. */
  @Get('redirect')
  @HttpCode(302)
  @Header('Location', 'https://example.test/reset?token=SENTINEL_LOCATION')
  @Header('Set-Cookie', 'session=SENTINEL_SET_COOKIE; HttpOnly')
  redirect() {
    return { redirect: true };
  }

  /** Drives the Nest exception handler with structured credentials on the error. */
  @Post()
  fail(): never {
    throw Object.assign(new Error('Logging fixture failed'), {
      details: {
        request: {
          headers: { authorization: 'SENTINEL_EXCEPTION_AUTHORIZATION' },
        },
      },
    });
  }
}

/** Collects writes while the real HTTP server parses bytes in process. */
class MemorySocket extends Socket {
  readonly chunks: string[] = [];

  override _read(): void {
    // The fixture feeds request bytes directly through push().
  }

  override _write(
    chunk: Buffer | string,
    _encoding: BufferEncoding,
    done: () => void,
  ): void {
    this.chunks.push(chunk.toString());
    done();
  }

  override _writev(
    entries: { chunk: Buffer | string }[],
    done: () => void,
  ): void {
    this.chunks.push(...entries.map(({ chunk }) => chunk.toString()));
    done();
  }
}

/** Sends an HTTP/1.1 request through Node's parser, preserving duplicate header lines. */
async function sendHttp(
  server: Server,
  requestLines: string[],
): Promise<string> {
  const socket = new MemorySocket();
  try {
    const done = once(socket, 'finish', { signal: AbortSignal.timeout(2000) });
    server.emit('connection', socket);
    socket.push(Buffer.from(requestLines.join('\r\n')));
    await done;
    return socket.chunks.join('');
  } finally {
    socket.destroy();
  }
}

/** Parses emitted Pino JSON lines into records for the HTTP assertions. */
function logRecords(output: string): unknown[] {
  return output
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

describe('AppModule (e2e)', () => {
  let app: NestExpressApplication<Server> | undefined;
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
    ])
      delete process.env[key];
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = COMPOSE_TEST_DATABASE_URL;
    output = '';
    vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
      output += chunk.toString();
      return true;
    });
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
      controllers: [LoggingFixtureController],
    }).compile();
    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApplication(app);
    await app.init();
  });

  it('boots the real runtime configuration provider through AppModule', () => {
    const config = app!.get(ConfigService);
    expect(config.get('PORT')).toBe(3000);
    expect(config.get('HOST')).toBe('127.0.0.1');
  });

  it('returns 404 Problem Details for GET /', async () => {
    const response = await agent(app!.getHttpServer()).get('/');
    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toMatch(
      /^application\/problem\+json/,
    );
    const body = JSON.parse(response.text);
    const requestId = response.headers['x-request-id'];
    expect(body).toMatchObject({
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      detail: 'The requested resource was not found.',
      requestId,
      instance: `urn:uuid:${requestId}`,
    });
  });

  it.each([
    {
      name: 'canonical mixed-case UUID',
      headers: [`X-Request-Id: ${suppliedId}`],
      expected: suppliedId,
      rejected: [],
    },
    { name: 'absent header', headers: [], expected: generatedId, rejected: [] },
    {
      name: 'empty header',
      headers: ['X-Request-Id:'],
      expected: generatedId,
      rejected: [],
    },
    {
      name: 'malformed header',
      headers: ['X-Request-Id: SENTINEL_INVALID_ID'],
      expected: generatedId,
      rejected: ['SENTINEL_INVALID_ID'],
    },
    {
      name: 'duplicate headers',
      headers: [`X-Request-Id: ${suppliedId}`, `x-request-id: ${suppliedId}`],
      expected: generatedId,
      rejected: [suppliedId],
    },
  ])(
    'correlates the response and HTTP log for $name',
    async ({ headers, expected, rejected }) => {
      const response = await sendHttp(app!.getHttpServer(), [
        'GET / HTTP/1.1',
        'Host: localhost',
        'Connection: close',
        ...headers,
        '',
        '',
      ]);
      expect(response).toMatch(/^HTTP\/1\.1 404 /);
      expect(response).toContain('application/problem+json');
      expect(response).toContain('urn:uuid:');
      const id = /^x-request-id: ([^\r\n]+)/im.exec(response)?.[1];
      expect(id ?? '').toEqual(
        typeof expected === 'string'
          ? expected
          : expect.stringMatching(expected),
      );
      expect(logRecords(output)).toContainEqual(
        expect.objectContaining({
          req: expect.objectContaining({ id, method: 'GET', url: '/' }),
          res: expect.objectContaining({ statusCode: 404 }),
          responseTime: expect.any(Number),
        }),
      );
      for (const value of rejected) {
        expect(response).not.toContain(value);
        expect(output).not.toContain(value);
      }
    },
  );

  it('logs only allowlisted request headers and credential markers', async () => {
    const body = '{"note":"SENTINEL_BODY"}';
    const response = await sendHttp(app!.getHttpServer(), [
      'POST /?token=SENTINEL_QUERY HTTP/1.1',
      'Host: localhost',
      'Connection: close',
      'User-Agent: Mini-library test',
      'Accept: application/json',
      'Authorization: Bearer SENTINEL_AUTHORIZATION',
      'Cookie: session=SENTINEL_COOKIE',
      'Proxy-Authorization: Basic SENTINEL_PROXY_AUTHORIZATION',
      'Referer: https://x/reset?token=SENTINEL_REFERER',
      'Origin: https://example.test',
      'X-Forwarded-For: 192.0.2.1',
      'Content-Type: application/json',
      `Content-Length: ${Buffer.byteLength(body)}`,
      '',
      body,
    ]);
    expect(response).toMatch(/^HTTP\/1\.1 404 /);
    expect(response).toContain('application/problem+json');
    expect(response).toContain('urn:uuid:');
    expect(response).not.toContain('SENTINEL');
    expect(output).not.toContain('SENTINEL');
    expect(logRecords(output)).toContainEqual(
      expect.objectContaining({
        req: expect.objectContaining({
          method: 'POST',
          url: '/',
          headers: {
            host: 'localhost',
            'user-agent': 'Mini-library test',
            'content-type': 'application/json',
            'content-length': String(Buffer.byteLength(body)),
            accept: 'application/json',
            authorization: '[Redacted]',
            cookie: '[Redacted]',
            'proxy-authorization': '[Redacted]',
          },
        }),
        res: expect.objectContaining({ statusCode: 404 }),
      }),
    );
  });

  it('logs only allowlisted response headers and a set-cookie marker', async () => {
    const response = await sendHttp(app!.getHttpServer(), [
      'GET /api/v1/logging-fixture/redirect HTTP/1.1',
      'Host: localhost',
      'Connection: close',
      `X-Request-Id: ${suppliedId}`,
      '',
      '',
    ]);

    expect(response).toMatch(/^HTTP\/1\.1 302 /);
    expect(response).toContain('SENTINEL_LOCATION');
    expect(response).toContain('SENTINEL_SET_COOKIE');
    expect(output).not.toContain('SENTINEL');
    expect(logRecords(output)).toContainEqual(
      expect.objectContaining({
        req: expect.objectContaining({ headers: { host: 'localhost' } }),
        res: {
          statusCode: 302,
          headers: {
            'content-type': 'application/json; charset=utf-8',
            'content-length': String(Buffer.byteLength('{"redirect":true}')),
            'x-request-id': suppliedId,
            'set-cookie': '[Redacted]',
          },
        },
      }),
    );
  });

  it('correlates and sanitizes the Nest exception log and the HTTP request log', async () => {
    activateStartupLogger(app!);
    const body =
      '{"password":"SENTINEL_BODY_PASSWORD","token":"SENTINEL_BODY_TOKEN"}';
    let response: string;
    try {
      response = await sendHttp(app!.getHttpServer(), [
        'POST /api/v1/logging-fixture?password=SENTINEL_QUERY_PASSWORD&token=SENTINEL_QUERY_TOKEN HTTP/1.1',
        'Host: localhost',
        'Connection: close',
        `X-Request-Id: ${suppliedId}`,
        'Authorization: Bearer SENTINEL_HTTP_AUTHORIZATION',
        'Cookie: session=SENTINEL_HTTP_COOKIE',
        'Content-Type: application/json',
        `Content-Length: ${Buffer.byteLength(body)}`,
        '',
        body,
      ]);
    } finally {
      Logger.overrideLogger(new ConsoleLogger());
    }

    expect(response).toMatch(/^HTTP\/1\.1 500 /);
    expect(response).toContain('application/problem+json');
    expect(response).not.toContain('Logging fixture failed');
    expect(response).not.toContain('SENTINEL');
    expect(/^x-request-id: ([^\r\n]+)$/im.exec(response)?.[1]).toBe(suppliedId);
    const records = logRecords(output);
    expect(records).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          context: 'ProblemDetailsFilter',
          req: expect.objectContaining({ id: suppliedId }),
          err: expect.objectContaining({ message: 'Logging fixture failed' }),
        }),
        expect.objectContaining({
          req: expect.objectContaining({
            id: suppliedId,
            url: '/api/v1/logging-fixture',
          }),
          res: expect.objectContaining({ statusCode: 500 }),
          responseTime: expect.any(Number),
        }),
      ]),
    );
    expect(output).not.toContain('SENTINEL');
    expect(records).toContainEqual(
      expect.objectContaining({
        context: 'ProblemDetailsFilter',
        err: expect.objectContaining({
          details: { request: { headers: { authorization: '[Redacted]' } } },
        }),
      }),
    );
  });

  it('redacts top-level and deeply nested fields in Nest logger messages', () => {
    const logger = app!.get(PinoNestLogger);
    logger.log({ accessToken: 'SENTINEL_ACCESS_TOKEN' });
    logger.warn({ authorization: 'SENTINEL_AUTHORIZATION' });
    logger.log({ cookie: 'SENTINEL_COOKIE', Password: 'SENTINEL_PASSWORD' });
    logger.log({
      details: {
        first: { second: { third: { password: 'SENTINEL_DEPTH_FIVE' } } },
      },
    });

    expect(output).not.toContain('SENTINEL');
    expect(logRecords(output)).toEqual([
      expect.objectContaining({ accessToken: '[Redacted]' }),
      expect.objectContaining({ level: 40, authorization: '[Redacted]' }),
      expect.objectContaining({ cookie: '[Redacted]', Password: '[Redacted]' }),
      expect.objectContaining({
        details: { first: { second: { third: { password: '[Redacted]' } } } },
      }),
    ]);
  });

  it('redacts PinoLogger bindings across nested child loggers and appended bindings', async () => {
    const logger = await app!.resolve(PinoLogger);
    logger.runInContext(
      () => {
        logger.assign({ authorization: 'SENTINEL_ASSIGNED' });
        logger.logger.setBindings({ cookie: 'SENTINEL_APPENDED' });
        logger.info('Structured bindings');
      },
      { bindings: { accessToken: 'SENTINEL_BOUND', contextName: 'fixture' } },
    );

    expect(output).not.toContain('SENTINEL');
    expect(logRecords(output)).toContainEqual(
      expect.objectContaining({
        msg: 'Structured bindings',
        contextName: 'fixture',
        accessToken: '[Redacted]',
        authorization: '[Redacted]',
        cookie: '[Redacted]',
      }),
    );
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
});
