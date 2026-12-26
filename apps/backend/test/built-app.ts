import { spawn, type ChildProcess } from 'node:child_process';
import { closeSync, openSync, readFileSync } from 'node:fs';
import { cp, mkdtemp, mkdir, rm, symlink } from 'node:fs/promises';
import { createServer, type AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { childClosed } from './child-process-output.js';
import { COMPOSE_TEST_DATABASE_URL } from './test-database.js';

const backend = resolve(import.meta.dirname, '..');

/** Obtains a free candidate port; a competing bind still correctly fails startup. */
export async function freePort() {
  const server = createServer();
  await new Promise<void>((done, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', done);
  });
  const { port } = server.address() as AddressInfo;
  await new Promise<void>((done) => server.close(() => done()));
  return port;
}

/**
 * Copies the unchanged built artifacts into an isolated app layout, never the
 * real .env, and runs them as child processes. Call `dispose` after each test.
 */
export async function createBuiltApp() {
  const root = await mkdtemp(join(tmpdir(), 'minilib-startup-'));
  const app = join(root, 'apps/backend');
  await mkdir(app, { recursive: true });
  await cp(join(backend, 'dist'), join(app, 'dist'), { recursive: true });
  await cp(join(backend, 'package.json'), join(app, 'package.json'));
  await symlink(
    join(backend, 'node_modules'),
    join(app, 'node_modules'),
    'dir',
  );
  const children: ChildProcess[] = [];
  const closures = new WeakMap<ChildProcess, Promise<number | null>>();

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
      'DATABASE_URL',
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
        // The application under test always gets the isolated test database.
        env: { ...controlled, DATABASE_URL: COMPOSE_TEST_DATABASE_URL, ...env },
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

  /** Waits for close (including both output streams), not merely exit/exitCode. */
  function exited(child: ChildProcess) {
    const closed = closures.get(child);
    if (!closed) throw new Error('Child close was not tracked at spawn');
    return closed;
  }

  /** Kills what still runs and removes the copied layout. */
  async function dispose() {
    for (const child of children.splice(0)) {
      if (child.exitCode === null && child.signalCode === null) {
        child.kill('SIGKILL');
      }
      await closures.get(child);
    }
    await rm(root, { recursive: true, force: true });
  }

  return { root, app, launch, exited, dispose };
}
