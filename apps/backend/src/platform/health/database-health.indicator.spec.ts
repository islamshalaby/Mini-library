import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { DatabaseService } from '../database/database.service.js';
import { DatabaseHealthIndicator } from './database-health.indicator.js';
import { terminusRegistration } from './terminus.registration.js';

/** The indicator with the real Terminus services and a controlled ping. */
async function indicator(ping: () => Promise<void>) {
  const context = await Test.createTestingModule({
    imports: [terminusRegistration],
    providers: [
      DatabaseHealthIndicator,
      { provide: DatabaseService, useValue: { ping } },
    ],
  }).compile();
  return context.get(DatabaseHealthIndicator);
}

describe('DatabaseHealthIndicator', () => {
  it('is up when the ping answers', async () => {
    const ping = vi.fn().mockResolvedValue(undefined);

    const result = await (await indicator(ping)).check();

    expect(result).toEqual({
      database: { status: 'up', responseTime: expect.any(Number) },
    });
    expect(ping).toHaveBeenCalledOnce();
  });

  it('is down with only the fixed text when the ping fails', async () => {
    const driver = Object.assign(
      new Error(
        'connect SENTINEL_HOST:SENTINEL_PORT as SENTINEL_USER/SENTINEL_PASSWORD',
      ),
      { address: 'SENTINEL_HOST', port: 'SENTINEL_PORT' },
    );
    const ping = vi.fn().mockRejectedValue(driver);

    const result = await (await indicator(ping)).check();

    expect(result).toEqual({
      database: {
        status: 'down',
        message: 'The database ping failed.',
        responseTime: expect.any(Number),
      },
    });
    expect(JSON.stringify(result)).not.toContain('SENTINEL');
  });
});
