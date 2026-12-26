import { spawn, type ChildProcess } from 'node:child_process';
import { closeSync, openSync, readFileSync } from 'node:fs';
import { cp, mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises';
import { get } from 'node:http';
import { createServer, type Server } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { childClosed } from './child-process-output.js';

let root: string;
let app: string;
const children: ChildProcess[] = [];
const servers: Server[] = [];
const closures = new WeakMap<ChildProcess, Promise<number | null>>();
const backend = resolve(import.meta.dirname, '..');

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'minilib-startup-'));
  app = join(root, 'apps/backend');
  await mkdir(app, { recursive: true });
  // Execute unchanged built artifacts in an isolated app layout, never the real .env.
  await cp(join(backend, 'dist'), join(app, 'dist'), { recursive: true });
  await cp(join(backend, 'package.json'), join(app, 'package.json'));
  await symlink(
    join(backend, 'node_modules'),
    join(app, 'node_modules'),
    'dir',
  );
});

afterEach(async () => {
  for (const child of children.splice(0)) {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill('SIGKILL');
    }
    await closures.get(child);
  }
  for (const server of servers.splice(0)) {
    await new Promise<void>((done, reject) =>
      server.close((error) => (error ? reject(error) : done())),
    );
  }
  await rm(root, { recursive: true, force: true });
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

/** Obtains a free candidate port; a competing bind still correctly fails startup. */
async function freePort() {
  const { server, port } = await reservePort();
  await new Promise<void>((done) => server.close(() => done()));
  servers.splice(servers.indexOf(server), 1);
  return port;
}

/** Starts the real built entrypoint with controlled settings and captured output. */
function launch(
  env: NodeJS.ProcessEnv = {},
  cwd = root,
  entrypoint = join(app, 'dist/main.js'),
) {
  const controlled = { ...process.env };
  for (const key of [
    'PORT',
    'HOST',
    'NODE_ENV',
    'LOG_LEVEL',
    'BODY_LIMIT',
    'CORS_ORIGINS',
  ]) {
    delete controlled[key];
  }
  const stdout = join(root, `stdout-${children.length}`);
  const stderr = join(root, `stderr-${children.length}`);
  const descriptors: number[] = [];
  let child: ChildProcess;
  try {
    descriptors.push(openSync(stdout, 'w'));
    descriptors.push(openSync(stderr, 'w'));
    child = spawn(process.execPath, [entrypoint], {
      cwd,
      env: { ...controlled, ...env },
      stdio: ['ignore', ...descriptors],
    });
  } finally {
    descriptors.forEach((descriptor) => closeSync(descriptor));
  }
  children.push(child);
  const closed = childClosed(child, 10000);
  closures.set(child, closed);
  // Cleanup still awaits the original promise; avoid unhandled rejection on a failed test.
  void closed.catch(() => undefined);
  return {
    child,
    output: () => readFileSync(stdout, 'utf8') + readFileSync(stderr, 'utf8'),
    stdout: () => readFileSync(stdout, 'utf8'),
  };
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
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      return await response(port, host);
    } catch {
      await delay(25);
    }
  }
  throw new Error('No HTTP listener opened on the expected binding');
}

/** Waits for close (including both output streams), not merely exit/exitCode. */
async function exited(child: ChildProcess) {
  const closed = closures.get(child);
  if (!closed) throw new Error('Child close was not tracked at spawn');
  return closed;
}

describe('built runtime startup', () => {
  it('rejects invalid LOG_LEVEL before listening without exposing the value', async () => {
    const sentinel = 'SENTINEL_LOG_LEVEL_9f3k';
    const run = launch({ NODE_ENV: 'test', LOG_LEVEL: sentinel });
    const timeout = new AbortController();
    try {
      const result = await Promise.race([
        exited(run.child),
        delay(3000, 'still running', { ref: false, signal: timeout.signal }),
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
});
