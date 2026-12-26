import type { ChildProcess } from 'node:child_process';
import { writeFile, mkdir } from 'node:fs/promises';
import { get } from 'node:http';
import { createServer, type Server } from 'node:net';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createBuiltApp, freePort } from './built-app.js';
import {
  COMPOSE_TEST_DATABASE_URL,
  unreachableDatabaseUrl,
} from './test-database.js';

let root: string;
let app: string;
let launch: Awaited<ReturnType<typeof createBuiltApp>>['launch'];
let exited: (child: ChildProcess) => Promise<number | null>;
let dispose: () => Promise<void>;
const servers: Server[] = [];

beforeEach(async () => {
  ({ root, app, launch, exited, dispose } = await createBuiltApp());
});

afterEach(async () => {
  await dispose();
  for (const server of servers.splice(0)) {
    await new Promise<void>((done, reject) =>
      server.close((error) => (error ? reject(error) : done())),
    );
  }
});

/** Reserves an OS-assigned port, released explicitly before application startup. */
async function reservePort() {
  const server = createServer();
  await new Promise<void>((done, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      done();
    });
  });
  servers.push(server);
  const address = server.address();
  if (!address || typeof address === 'string')
    throw new Error('Expected TCP address');
  return { server, port: address.port };
}

/** Fails clearly rather than accidentally accepting another service on a required fixed port. */
async function requireFreePort(port: number) {
  const server = createServer();
  await new Promise<void>((done, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', done);
  });
  await new Promise<void>((done) => server.close(() => done()));
}

/** Fetches without proxies and with a bounded connection/read timeout. */
function response(
  port: number,
  host = '127.0.0.1',
): Promise<number | undefined> {
  return new Promise((done, reject) => {
    const request = get({ host, port, path: '/', timeout: 200 }, (res) => {
      res.on('end', () => done(res.statusCode));
      res.resume();
    });
    request.on('timeout', () =>
      request.destroy(new Error('Request timed out')),
    );
    request.on('error', reject);
  });
}

/** Waits a bounded interval for the expected HTTP binding, then fails the example. */
async function listening(port: number, host = '127.0.0.1') {
  const deadline = Date.now() + 4000;
  while (Date.now() < deadline) {
    try {
      return await response(port, host);
    } catch {
      await delay(25);
    }
  }
  throw new Error('No HTTP listener opened on the expected binding');
}

describe('built runtime startup', () => {
  it('rejects invalid LOG_LEVEL before listening without exposing the value', async () => {
    const sentinel = 'SENTINEL_LOG_LEVEL_9f3k';
    const run = launch({ NODE_ENV: 'test', LOG_LEVEL: sentinel });
    const timeout = new AbortController();
    try {
      const result = await Promise.race([
        exited(run.child),
        delay(4000, 'still running', { ref: false, signal: timeout.signal }),
      ]);
      expect(result).toBe(1);
    } finally {
      timeout.abort();
    }
    expect(run.output()).toBe(
      'Invalid runtime configuration: LOG_LEVEL: must be one of fatal, error, warn, info, debug or trace\n',
    );
    expect(run.output()).not.toContain(sentinel);
  });

  it('emits JSON Nest startup and HTTP logs on successful startup', async () => {
    const port = await freePort();
    const run = launch({ PORT: String(port), NODE_ENV: 'test' });
    expect(await listening(port)).toBe(404);
    run.child.kill('SIGTERM');
    await exited(run.child);
    const records: unknown[] = run
      .stdout()
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    expect(records).toContainEqual(
      expect.objectContaining({
        context: 'NestApplication',
        msg: 'Nest application successfully started',
      }),
    );
    expect(records).toContainEqual(
      expect.objectContaining({
        req: expect.objectContaining({ method: 'GET', url: '/' }),
        res: expect.objectContaining({ statusCode: 404 }),
      }),
    );
  });

  it('prints sanitized structured Nest logs through pino-pretty in development', async () => {
    const fixture = join(app, 'pretty-probe.mjs');
    await writeFile(
      fixture,
      `
import { Logger } from 'nestjs-pino';
import { createApplication, activateStartupLogger } from './dist/platform/bootstrap/application-stages.js';
const app = await createApplication();
try {
  await app.init();
  activateStartupLogger(app);
  app.get(Logger).log({ accessToken: 'SENTINEL_PRETTY_TOKEN', note: 'pretty probe' });
} finally {
  await app.close();
}
`,
    );
    const run = launch({ NODE_ENV: 'development' }, root, fixture);

    expect(await exited(run.child)).toBe(0);
    expect(run.stdout()).toMatch(/INFO.*Nest application successfully started/);
    expect(run.stdout()).toContain('note: "pretty probe"');
    expect(run.output()).not.toContain('SENTINEL');
    expect(run.stdout()).toContain('accessToken: "[Redacted]"');
  });

  it('defaults to loopback port 3000 without a file; unrelated OS vars are fine', async () => {
    await requireFreePort(3000);
    launch({ FOO_UNRELATED: 'x' });
    expect(await listening(3000)).toBe(404);
    await expect(response(3000, '127.0.0.2')).rejects.toThrow();
  });

  it('listens using the validated explicit host and port', async () => {
    const port = await freePort();
    launch({ PORT: String(port), HOST: '127.0.0.2', NODE_ENV: 'production' });
    expect(await listening(port, '127.0.0.2')).toBe(404);
    await expect(response(port)).rejects.toThrow();
  });

  it.each(['root', 'app', 'other'])(
    'resolves the app-local file from %s cwd',
    async (cwd) => {
      const port = await freePort();
      await writeFile(
        join(app, '.env'),
        `PORT=${port}\nHOST=127.0.0.1\nNODE_ENV=test\n`,
      );
      const other = join(root, 'elsewhere');
      await mkdir(other);
      launch({}, cwd === 'app' ? app : cwd === 'other' ? other : root);
      expect(await listening(port)).toBe(404);
    },
  );

  it('uses process port 4000 rather than file port 3001', async () => {
    await requireFreePort(3001);
    await requireFreePort(4000);
    await writeFile(join(app, '.env'), 'PORT=3001\n');
    launch({ PORT: '4000' });
    expect(await listening(4000)).toBe(404);
    await expect(response(3001)).rejects.toThrow();
  });

  it.each(['abc', 'SENTINEL_9f3k'])(
    'fails before listening for invalid PORT (%s) with safe output',
    async (PORT) => {
      const port = await freePort();
      await writeFile(join(app, '.env'), `PORT=${port}\n`);
      const run = launch({ PORT });
      expect(await exited(run.child)).toBe(1);
      expect(run.output()).toBe(
        'Invalid runtime configuration: PORT: must be a decimal integer from 1 through 65535\n',
      );
      expect(run.output()).not.toContain(PORT);
      await expect(response(port)).rejects.toThrow();
    },
  );

  it.each([
    { HOST: '', NODE_ENV: 'test' },
    { HOST: '127.0.0.1', NODE_ENV: '' },
    { HOST: '127.0.0.1', NODE_ENV: 'SENTINEL_9f3k' },
  ])(
    'rejects empty/invalid host or environment before listening (%j)',
    async (settings) => {
      const port = await freePort();
      const run = launch({ PORT: String(port), ...settings });
      expect(await exited(run.child)).toBe(1);
      expect(run.output()).toContain(
        settings.HOST === ''
          ? 'HOST: must be nonempty'
          : 'NODE_ENV: must be development, test or production',
      );
      expect(run.output()).not.toContain('SENTINEL_9f3k');
      await expect(response(port)).rejects.toThrow();
    },
  );

  it('fails an occupied port with a fixed safe message', async () => {
    const { port } = await reservePort();
    const run = launch({ PORT: String(port) });
    expect(await exited(run.child)).toBe(1);
    expect(run.output()).toBe(
      'Startup failed: unable to bind HTTP listener (HOST/PORT).\n',
    );
    expect(run.output()).not.toContain(String(port));
  });

  it('fails an invalid host without exposing its supplied value', async () => {
    const run = launch({
      PORT: String(await freePort()),
      HOST: 'SENTINEL_9f3k.invalid',
    });
    expect(await exited(run.child)).toBe(1);
    expect(run.output()).toBe(
      'Startup failed: unable to bind HTTP listener (HOST/PORT).\n',
    );
    expect(run.output()).not.toContain('SENTINEL_9f3k');
  });
  it.each(['SENTINEL_BODY_LIMIT', '6mb'])(
    'rejects BODY_LIMIT %s in the built process before listening',
    async (BODY_LIMIT) => {
      const port = await freePort();
      const run = launch({ PORT: String(port), NODE_ENV: 'test', BODY_LIMIT });
      expect(await exited(run.child)).toBe(1);
      expect(run.output()).toBe(
        'Invalid runtime configuration: BODY_LIMIT: must be a canonical positive integer with lowercase kb or mb and at most 5 MiB\n',
      );
      expect(run.output()).not.toContain(BODY_LIMIT);
      await expect(response(port)).rejects.toThrow();
    },
  );

  it.each(['', '*', 'https://reader.example/', 'SENTINEL_CORS_9f3k'])(
    'rejects CORS_ORIGINS %j in the built process before listening',
    async (CORS_ORIGINS) => {
      const port = await freePort();
      const run = launch({
        PORT: String(port),
        NODE_ENV: 'test',
        CORS_ORIGINS,
      });
      expect(await exited(run.child)).toBe(1);
      expect(run.output()).toBe(
        'Invalid runtime configuration: CORS_ORIGINS: must be a comma-separated list of exact http or https origins\n',
      );
      if (CORS_ORIGINS) expect(run.output()).not.toContain(CORS_ORIGINS);
      await expect(response(port)).rejects.toThrow();
    },
  );

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['malformed', 'SENTINEL_DATABASE_URL_9f3k'],
    // The driver would throw on this port and leave shutdown unsettled.
    [
      'port-overriding',
      'postgresql://SENTINEL_USER@127.0.0.1:5433/minilib_test?port=65536',
    ],
    [
      'stray-% IPv6',
      'postgresql://SENTINEL_USER:SENTINEL_PASSWORD@[::1]/SENTINEL_test?application_name=%zz',
    ],
    [
      'silently truncated',
      'postgresql://SENTINEL_USER:SENTINEL#PASSWORD@127.0.0.1:5433/minilib_test',
    ],
  ])(
    'rejects a %s DATABASE_URL in the built process before listening',
    async (_case, DATABASE_URL) => {
      const port = await freePort();
      const run = launch({
        PORT: String(port),
        NODE_ENV: 'test',
        DATABASE_URL,
      });
      expect(await exited(run.child)).toBe(1);
      expect(run.output()).toBe(
        'Invalid runtime configuration: DATABASE_URL: must be a PostgreSQL connection URL\n',
      );
      await expect(response(port)).rejects.toThrow();
    },
  );

  /** A reachable server that refuses the supplied password. */
  function wrongPasswordUrl() {
    const url = new URL(COMPOSE_TEST_DATABASE_URL);
    url.password = 'SENTINEL_WRONG_PASSWORD';
    return url.href;
  }

  it.each([
    ['no listener', 'test', unreachableDatabaseUrl],
    ['no listener', 'development', unreachableDatabaseUrl],
    ['a refused password', 'production', async () => wrongPasswordUrl()],
  ])(
    'exits with one fixed line for %s (%s)',
    async (_case, NODE_ENV, databaseUrl) => {
      const port = await freePort();
      const run = launch({
        PORT: String(port),
        NODE_ENV,
        DATABASE_URL: await databaseUrl(),
      });
      expect(await exited(run.child)).toBe(1);
      // The exact output leaves no room for a host, user, password or driver text.
      expect(run.output()).toBe(
        'Startup failed: unable to connect to the database (DATABASE_URL).\n',
      );
      await expect(response(port)).rejects.toThrow();
    },
  );

  it.each([
    [
      'an unusable PGPORT and a URL without a port',
      { PGPORT: '65536' },
      async (): Promise<string> =>
        'postgresql://SENTINEL_USER:SENTINEL_PASSWORD@127.0.0.2/SENTINEL_test',
    ],
    [
      'an sslmode alias, without a driver warning',
      {},
      async (): Promise<string> =>
        `${await unreachableDatabaseUrl()}?sslmode=require`,
    ],
  ])('prints only the fixed line for %s', async (_case, env, databaseUrl) => {
    const run = launch({
      ...env,
      PORT: String(await freePort()),
      NODE_ENV: 'test',
      DATABASE_URL: await databaseUrl(),
    });
    expect(await exited(run.child)).toBe(1);
    expect(run.output()).toBe(
      'Startup failed: unable to connect to the database (DATABASE_URL).\n',
    );
  });

  it('ends promptly when the server asks for a password the URL lacks', async () => {
    const url = new URL(COMPOSE_TEST_DATABASE_URL);
    url.password = '';
    const run = launch({
      PORT: String(await freePort()),
      NODE_ENV: 'test',
      DATABASE_URL: url.href,
      // No other password source, or the server would accept the connection.
      PGPASSWORD: undefined,
      PGPASSFILE: join(root, 'no-pgpass'),
    });
    const timeout = new AbortController();
    try {
      expect(
        await Promise.race([
          exited(run.child),
          delay(4000, 'still running', { ref: false, signal: timeout.signal }),
        ]),
      ).toBe(1);
    } finally {
      timeout.abort();
    }
    expect(run.output()).toBe(
      'Startup failed: unable to connect to the database (DATABASE_URL).\n',
    );
  });
});
