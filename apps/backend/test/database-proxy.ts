import { once } from 'node:events';
import { connect, createServer, type AddressInfo, type Socket } from 'node:net';
import { COMPOSE_TEST_DATABASE_URL } from './test-database.js';

/** `drop` destroys every connection; `silent` keeps them and relays nothing. */
export type ProxyMode = 'forward' | 'drop' | 'silent';

/**
 * A loopback TCP proxy in front of `postgres-test`, so that a test can take the
 * database away without stopping the service other suites share. The listener
 * stays open in every mode, so its port is never released. Call `close` before
 * closing the application: a pool waits for queries still unanswered.
 */
export async function createDatabaseProxy() {
  const target = new URL(COMPOSE_TEST_DATABASE_URL);
  const sockets = new Set<Socket>();
  let mode: ProxyMode = 'forward';

  /** Keeps the socket until it closes; a destroyed peer is not a test failure. */
  function track(socket: Socket) {
    sockets.add(socket);
    socket.on('error', () => {});
    socket.on('close', () => sockets.delete(socket));
  }

  /** Relays one direction, discarding what arrives while silent. */
  function relay(from: Socket, to: Socket) {
    from.on('data', (chunk) => {
      if (mode === 'forward') to.write(chunk);
    });
    from.on('close', () => to.destroy());
  }

  /** Destroys both ends of every open connection. */
  function destroyAll() {
    sockets.forEach((socket) => socket.destroy());
  }

  const server = createServer((client) => {
    if (mode === 'drop') {
      client.destroy();
      return;
    }
    track(client);
    if (mode === 'silent') {
      client.resume();
      return;
    }
    const upstream = connect(Number(target.port), target.hostname);
    track(upstream);
    relay(client, upstream);
    relay(upstream, client);
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = new URL(COMPOSE_TEST_DATABASE_URL);
  url.port = String((server.address() as AddressInfo).port);

  return {
    url: url.href,
    /** A silent connection lost bytes, so leaving that mode destroys it. */
    use(next: ProxyMode) {
      if (next === 'drop' || mode === 'silent') destroyAll();
      mode = next;
    },
    async close() {
      destroyAll();
      await once(server.close(), 'close');
    },
  };
}
