import { ConfigService } from '@nestjs/config';
import { ConsoleLogger, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import postgres from '@prisma/orm-postgres/runtime';
import { Client, Pool, type ClientConfig } from 'pg';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest';
import { DatabaseConnectionError } from './database-connection.error.js';
import { DatabaseService } from './database.service.js';

vi.mock('@prisma/orm-postgres/runtime', () => ({ default: vi.fn() }));

const DATABASE_URL =
  'postgresql://SENTINEL_USER:SENTINEL_PASSWORD@127.0.0.1:5432/library';

const PING = { text: 'SELECT 1', query_timeout: 5000 };

let client: { close: MockInstance };

/** Builds the service from the same ConfigService interface Nest injects. */
function service() {
  return new DatabaseService(new ConfigService({ DATABASE_URL }));
}

/** The pool the service created and handed to the mocked client. */
function pool(): Pool {
  return (vi.mocked(postgres).mock.calls[0][0] as unknown as { pg: Pool }).pg;
}

/** Replaces the pool's query, so no test opens a connection. */
function poolQuery() {
  return vi.spyOn(pool(), 'query').mockImplementation(async () => undefined);
}

beforeEach(() => {
  client = { close: vi.fn().mockResolvedValue(undefined) };
  vi.mocked(postgres).mockReset();
  vi.mocked(postgres).mockReturnValue(client as never);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('DatabaseService client', () => {
  it('builds one shared client over one limited pool', () => {
    const database = service();

    expect(database.client).toBe(client);
    expect(postgres).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        pg: expect.any(Pool),
        verifyContractSignature: false,
        contract: expect.objectContaining({ target: 'postgres' }),
      }),
    );
    expect(pool().options).toMatchObject({
      connectionString: DATABASE_URL,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000,
    });
  });

  it('states the port the URL omits, so PGPORT is never read', () => {
    new DatabaseService(
      new ConfigService({
        DATABASE_URL: 'postgresql://user@localhost/library',
      }),
    );

    expect(pool().options.connectionString).toBe(
      'postgresql://user@localhost:5432/library',
    );
  });

  it('logs client warnings and errors with fixed messages and drops info', () => {
    const logger = {
      log: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
    };
    Logger.overrideLogger(logger);
    try {
      service();
      const { log } = vi.mocked(postgres).mock.calls[0][0] as {
        log: Record<'info' | 'warn' | 'error', (event: unknown) => void>;
      };
      log.info({ detail: 'SENTINEL_INFO' });
      log.warn({ detail: 'SENTINEL_WARN' });
      log.error({ detail: 'SENTINEL_ERROR' });

      expect(logger.log).not.toHaveBeenCalled();
      expect(logger.warn).toHaveBeenCalledExactlyOnceWith(
        'The database client reported a warning.',
        'DatabaseService',
      );
      expect(logger.error).toHaveBeenCalledExactlyOnceWith(
        'The database client reported an error.',
        undefined,
        'DatabaseService',
      );
    } finally {
      Logger.overrideLogger(new ConsoleLogger());
    }
  });
});

describe('DatabaseService passwords', () => {
  const WITHOUT_PASSWORD = 'postgresql://user@localhost/library';

  /** The password of a connection the pool would open; nothing connects. */
  function pooledPassword(url: string) {
    new DatabaseService(new ConfigService({ DATABASE_URL: url }));
    const PooledClient = (pool().options.Client ?? Client) as unknown as new (
      config: ClientConfig,
    ) => Client;
    return new PooledClient(pool().options).password;
  }

  beforeEach(() => {
    vi.stubEnv('PGPASSWORD', undefined);
  });

  it('leaves no null password, which would make pg read a password file', () => {
    expect(pooledPassword(WITHOUT_PASSWORD)).toBe('');
  });

  it('keeps the password of the URL', () => {
    expect(pooledPassword(DATABASE_URL)).toBe('SENTINEL_PASSWORD');
  });

  it('keeps PGPASSWORD for a URL without a password', () => {
    vi.stubEnv('PGPASSWORD', 'SENTINEL_ENVIRONMENT');

    expect(pooledPassword(WITHOUT_PASSWORD)).toBe('SENTINEL_ENVIRONMENT');
  });
});

describe('DatabaseService pool errors', () => {
  it('logs an idle connection error with a fixed message', () => {
    const logger = { log: vi.fn(), warn: vi.fn(), error: vi.fn() };
    Logger.overrideLogger(logger);
    try {
      service();
      // Without a listener this emit throws, as it would end the process.
      pool().emit('error', new Error('SENTINEL_IDLE'), {} as never);

      expect(logger.error).toHaveBeenCalledExactlyOnceWith(
        'An idle database connection failed.',
        undefined,
        'DatabaseService',
      );
    } finally {
      Logger.overrideLogger(new ConsoleLogger());
    }
  });
});

describe('DatabaseService connectivity', () => {
  it('pings over the pool with a five-second query limit', async () => {
    const database = service();
    const query = poolQuery();

    await database.ping();

    expect(query).toHaveBeenCalledExactlyOnceWith(PING);
  });

  it('pings during module initialization', async () => {
    const database = service();
    const query = poolQuery();

    await database.onModuleInit();

    expect(query).toHaveBeenCalledExactlyOnceWith(PING);
  });

  it('fails initialization without the driver error or its cause', async () => {
    const database = service();
    poolQuery().mockRejectedValue(
      new Error('password authentication failed for SENTINEL_USER'),
    );

    const error: unknown = await database.onModuleInit().then(
      () => undefined,
      (reason: unknown) => reason,
    );

    expect(error).toBeInstanceOf(DatabaseConnectionError);
    expect(error).not.toHaveProperty('cause');
    expect(JSON.stringify(error)).not.toContain('SENTINEL');
    expect((error as Error).stack).not.toContain('SENTINEL');
  });
});

describe('DatabaseService shutdown', () => {
  it('closes the client and then ends the pool', async () => {
    const database = service();
    const order: string[] = [];
    client.close.mockImplementation(async () => void order.push('client'));
    vi.spyOn(pool(), 'end').mockImplementation(async () => {
      order.push('pool');
    });

    await database.onApplicationShutdown();

    expect(order).toEqual(['client', 'pool']);
  });

  it('ends the pool even when the client fails to close', async () => {
    const database = service();
    client.close.mockRejectedValue(new Error('SENTINEL_CLOSE'));
    const end = vi.spyOn(pool(), 'end');

    await expect(database.onApplicationShutdown()).rejects.toThrow(
      'SENTINEL_CLOSE',
    );

    expect(end).toHaveBeenCalledOnce();
  });

  it('makes a second shutdown call wait for the same close', async () => {
    const database = service();
    let release = () => {};
    client.close.mockReturnValue(new Promise<void>((done) => (release = done)));
    const first = database.onApplicationShutdown();
    let secondDone = false;
    const second = database
      .onApplicationShutdown()
      .then(() => (secondDone = true));

    await new Promise(setImmediate);
    expect(secondDone).toBe(false);
    release();
    await Promise.all([first, second]);

    // The real pool rejects a second `end`, so both calls resolving matters.
    expect(client.close).toHaveBeenCalledOnce();
    expect(pool().ended).toBe(true);
  });

  it('closes the client when a failed startup is torn down', async () => {
    const context = await Test.createTestingModule({
      providers: [
        DatabaseService,
        {
          provide: ConfigService,
          useValue: new ConfigService({ DATABASE_URL }),
        },
      ],
    }).compile();
    poolQuery().mockRejectedValue(new Error('SENTINEL_UNREACHABLE'));

    await expect(context.init()).rejects.toBeInstanceOf(
      DatabaseConnectionError,
    );
    expect(client.close).not.toHaveBeenCalled();
    await context.close();

    expect(client.close).toHaveBeenCalledOnce();
    expect(pool().ended).toBe(true);
  });
});
