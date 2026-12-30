import { spawn, type ChildProcess } from 'node:child_process';
import { closeSync, openSync, readFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer, type AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export const frontendDir = resolve(import.meta.dirname, '..');

/** Obtains a free candidate port on loopback; a competing bind still fails startup. */
export async function freePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((done, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', done);
  });
  const { port } = server.address() as AddressInfo;
  await new Promise<void>((done) => server.close(() => done()));
  return port;
}

/** Waits for a child process to close (including stdio flush) or times out. */
function childClosed(
  child: ChildProcess,
  timeoutMs: number,
): Promise<number | null> {
  return new Promise((done, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Child process did not close within ${timeoutMs}ms`));
    }, timeoutMs);
    child.once('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.once('close', (code) => {
      clearTimeout(timer);
      done(code);
    });
  });
}

/** Polls until the HTTP server accepts a connection on the given URL. */
export async function waitForServer(
  url: string,
  child: ChildProcess,
  timeoutMs = 10000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null) {
      throw new Error(
        `Server exited early (code=${String(child.exitCode)}, signal=${String(child.signalCode)})`,
      );
    }
    try {
      await fetch(url);
      return;
    } catch {
      await new Promise((done) => setTimeout(done, 50));
    }
  }
  throw new Error(`Timed out waiting for server at ${url}`);
}

export interface LaunchedServer {
  child: ChildProcess;
  output: () => string;
  stdout: () => string;
  stderr: () => string;
}

/**
 * Launches the frontend server entrypoint as a child process with a controlled
 * environment (stripping Vitest's NODE_ENV=test and inherited HOST/PORT).
 */
export async function createServerHarness() {
  const logDir = await mkdtemp(join(tmpdir(), 'minilib-frontend-e2e-'));
  const children: ChildProcess[] = [];
  const closures = new WeakMap<ChildProcess, Promise<number | null>>();

  function launch(
    env: NodeJS.ProcessEnv = {},
    args: string[] = ['server/main.ts', '--mode', 'production'],
  ): LaunchedServer {
    const controlled = { ...process.env };
    for (const key of ['PORT', 'HOST', 'NODE_ENV']) {
      delete controlled[key];
    }
    const index = children.length;
    const stdoutPath = join(logDir, `stdout-${index}`);
    const stderrPath = join(logDir, `stderr-${index}`);
    const descriptors: number[] = [];
    let child: ChildProcess;
    try {
      descriptors.push(openSync(stdoutPath, 'w'));
      descriptors.push(openSync(stderrPath, 'w'));
      child = spawn(process.execPath, args, {
        cwd: frontendDir,
        env: { ...controlled, ...env },
        stdio: ['ignore', ...descriptors],
      });
    } finally {
      for (const fd of descriptors) {
        closeSync(fd);
      }
    }
    children.push(child);
    const closed = childClosed(child, 30000);
    closures.set(child, closed);
    void closed.catch(() => undefined);
    return {
      child,
      output: () =>
        readFileSync(stdoutPath, 'utf8') + readFileSync(stderrPath, 'utf8'),
      stdout: () => readFileSync(stdoutPath, 'utf8'),
      stderr: () => readFileSync(stderrPath, 'utf8'),
    };
  }

  function exited(child: ChildProcess): Promise<number | null> {
    const closed = closures.get(child);
    if (!closed) {
      throw new Error('Child close was not tracked at spawn');
    }
    return closed;
  }

  async function dispose(): Promise<void> {
    try {
      for (const child of children.splice(0)) {
        if (child.exitCode === null && child.signalCode === null) {
          child.kill('SIGTERM');
          try {
            await Promise.race([
              closures.get(child),
              new Promise((_, reject) =>
                setTimeout(() => reject(new Error('SIGTERM timeout')), 3000),
              ),
            ]);
          } catch {
            child.kill('SIGKILL');
            await closures.get(child)?.catch(() => undefined);
          }
        } else {
          await closures.get(child)?.catch(() => undefined);
        }
      }
    } finally {
      await rm(logDir, { recursive: true, force: true });
    }
  }

  return { launch, exited, dispose };
}
