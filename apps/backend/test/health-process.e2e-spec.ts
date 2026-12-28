import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBuiltApp, freePort } from './built-app.js';
import { createDatabaseProxy } from './database-proxy.js';

let built: Awaited<ReturnType<typeof createBuiltApp>>;
let proxy: Awaited<ReturnType<typeof createDatabaseProxy>>;

beforeEach(async () => {
  built = await createBuiltApp();
  proxy = await createDatabaseProxy();
});

afterEach(async () => {
  try {
    await built.dispose();
  } finally {
    await proxy.close();
  }
});

describe('built runtime database outage', () => {
  // The whole case, exit included, must fit the launcher's 10-second limit.
  it('survives a dropped idle connection and recovers', async () => {
    const port = await freePort();
    const run = built.launch({
      PORT: String(port),
      NODE_ENV: 'test',
      DATABASE_URL: proxy.url,
    });
    const status = async (probe: 'live' | 'ready') =>
      (
        await fetch(`http://127.0.0.1:${port}/health/${probe}`, {
          signal: AbortSignal.timeout(2000),
        })
      ).status;
    await vi.waitFor(async () => expect(await status('ready')).toBe(200), {
      timeout: 4000,
    });

    // No request is running, so the pool itself reports the lost connection.
    proxy.use('drop');
    await vi.waitFor(() =>
      expect(run.stdout()).toContain('An idle database connection failed.'),
    );

    expect(await status('live')).toBe(200);
    expect(await status('ready')).toBe(503);
    proxy.use('forward');
    expect(await status('ready')).toBe(200);
    expect(run.child.exitCode).toBeNull();
    expect(run.child.signalCode).toBeNull();

    run.child.kill('SIGTERM');
    await built.exited(run.child);
  }, 15000);
});
