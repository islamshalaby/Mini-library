import { once } from 'node:events';
import { createServer, type AddressInfo } from 'node:net';

/**
 * The `postgres-test` service in the root compose.yaml; test-only values. There
 * is deliberately no override: every suite sets `DATABASE_URL` to this, so an
 * inherited value is never used.
 */
export const COMPOSE_TEST_DATABASE_URL =
  'postgresql://minilib_test:minilib_test@127.0.0.1:5433/minilib_test';

/** A URL with sentinel credentials whose loopback port has no listener. */
export async function unreachableDatabaseUrl(): Promise<string> {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  await once(server.close(), 'close');
  return `postgresql://SENTINEL_USER:SENTINEL_PASSWORD@127.0.0.1:${port}/SENTINEL_database_test`;
}
