import { once } from 'node:events';
import { chmod, writeFile } from 'node:fs/promises';
import { createServer, type AddressInfo, type Socket } from 'node:net';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createBuiltApp, freePort } from './built-app.js';
import { COMPOSE_TEST_DATABASE_URL } from './test-database.js';

const CONNECTION_LINE =
  'Startup failed: unable to connect to the database (DATABASE_URL).\n';

let built: Awaited<ReturnType<typeof createBuiltApp>>;

beforeEach(async () => {
  built = await createBuiltApp();
});

afterEach(async () => {
  await built.dispose();
});

/** Accepts the login, then reads and ignores every query. */
async function silentDatabase() {
  const sockets: Socket[] = [];
  const server = createServer((socket) => {
    sockets.push(socket);
    socket.on('error', () => {});
    socket.once('data', () => {
      // AuthenticationOk, then ReadyForQuery (idle).
      socket.write(
        Buffer.from([0x52, 0, 0, 0, 8, 0, 0, 0, 0, 0x5a, 0, 0, 0, 5, 0x49]),
      );
    });
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  return {
    url: `postgresql://SENTINEL_USER:SENTINEL_PASSWORD@127.0.0.1:${port}/SENTINEL_test`,
    async close() {
      sockets.forEach((socket) => socket.destroy());
      await once(server.close(), 'close');
    },
  };
}

describe('built runtime database startup', () => {
  it('limits the startup query when the server stays silent', async () => {
    const database = await silentDatabase();
    try {
      const started = Date.now();
      const run = built.launch({
        PORT: String(await freePort()),
        NODE_ENV: 'test',
        DATABASE_URL: database.url,
      });

      expect(await built.exited(run.child)).toBe(1);
      const elapsed = Date.now() - started;
      expect(run.output()).toBe(CONNECTION_LINE);
      // Only the five-second query limit can end this run; nothing else does.
      expect(elapsed).toBeGreaterThanOrEqual(5000);
      expect(elapsed).toBeLessThan(9000);
    } finally {
      await database.close();
    }
  }, 15000);

  it.each([
    ['others can read', 0o644, 'SENTINEL_WRONG_PASSWORD'],
    ['holds a wrong password', 0o600, 'SENTINEL_WRONG_PASSWORD'],
    // The test password of compose.yaml: connecting would prove the file was read.
    ['holds the right password', 0o600, 'minilib_test'],
  ])('never reads a password file that %s', async (_case, mode, password) => {
    const PGPASSFILE = join(built.root, 'pgpass');
    await writeFile(
      PGPASSFILE,
      `127.0.0.1:5433:minilib_test:minilib_test:${password}\n`,
    );
    await chmod(PGPASSFILE, mode);
    const url = new URL(COMPOSE_TEST_DATABASE_URL);
    url.password = '';
    const run = built.launch({
      PORT: String(await freePort()),
      NODE_ENV: 'test',
      DATABASE_URL: url.href,
      PGPASSWORD: undefined,
      PGPASSFILE,
    });

    expect(await built.exited(run.child)).toBe(1);
    expect(run.output()).toBe(CONNECTION_LINE);
  });
});
