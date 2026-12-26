import {
  Injectable,
  Logger,
  type OnApplicationShutdown,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import postgres, { type PostgresClient } from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import { Client, Pool, type ClientConfig, type QueryConfig } from 'pg';
import type { RuntimeConfig } from '../config/runtime-config.validation.js';
import { clientDatabaseUrl } from './client-database-url.js';
import { DatabaseConnectionError } from './database-connection.error.js';
import type { Contract } from './generated/contract.js';
import contractJson from './generated/contract.json' with { type: 'json' };

/** Bounds opening a connection or waiting for a free one. */
const CONNECTION_TIMEOUT_MILLIS = 5000;

/** What Prisma gives its own pool; `pg-pool` alone would use 10 seconds. */
const IDLE_TIMEOUT_MILLIS = 30000;

/**
 * The startup query. Its limit is separate from the connection's, and no other
 * query has one. `@types/pg` leaves `query_timeout` out of `QueryConfig`.
 */
const PING: QueryConfig & Pick<ClientConfig, 'query_timeout'> = {
  text: 'SELECT 1',
  query_timeout: 5000,
};

/**
 * A client that never reads a password file. `pg` looks one up while the
 * password is null and prints warnings of its own around the lookup. The pool's
 * `password` option cannot help, because the parsed URL overwrites it.
 * `PGPASSWORD` still applies.
 */
class ClientWithoutPasswordFile extends Client {
  constructor(config?: ClientConfig) {
    super(config);
    this.password ??= '';
  }
}

/** Owns the one Prisma client of this process. For infrastructure code only. */
@Injectable()
export class DatabaseService implements OnModuleInit, OnApplicationShutdown {
  readonly client: PostgresClient<Contract>;
  private readonly logger = new Logger(DatabaseService.name);
  private readonly pool: Pool;
  private closing?: Promise<void>;

  /**
   * Creates the pool and the client from the validated configuration without
   * connecting. The pool is made here because Prisma's own takes no query limit.
   * @param config Supplies the secret `DATABASE_URL`.
   */
  constructor(config: ConfigService<RuntimeConfig, true>) {
    this.pool = new Pool({
      connectionString: clientDatabaseUrl(
        config.get('DATABASE_URL', { infer: true }),
      ),
      connectionTimeoutMillis: CONNECTION_TIMEOUT_MILLIS,
      idleTimeoutMillis: IDLE_TIMEOUT_MILLIS,
      Client: ClientWithoutPasswordFile,
    });
    // Prisma listens only once it first uses the pool, and an idle connection
    // that fails with no listener ends the process.
    this.pool.on('error', () =>
      this.logger.error('An idle database connection failed.'),
    );
    this.client = postgres<Contract>({
      contract: contractFromJson<Contract>(contractJson),
      pg: this.pool,
      // No `prisma.signatures` table may exist yet; the first feature
      // migration must turn this check back on. It then runs on the first
      // query made through this client, not on `ping()`, which uses the pool.
      verifyContractSignature: false,
      // Without this the client prints to the console. Events may carry
      // connection details, so only fixed messages are passed on.
      log: {
        info: () => undefined,
        warn: () => this.logger.warn('The database client reported a warning.'),
        error: () =>
          this.logger.error('The database client reported an error.'),
      },
    });
  }

  /**
   * Makes one round trip over the pool, bounded by the startup query's limit.
   * @throws The driver's error when the database does not answer in time.
   */
  async ping(): Promise<void> {
    await this.pool.query(PING);
  }

  /**
   * Fails startup before HTTP listens when the database does not answer.
   * @throws DatabaseConnectionError without the driver error or cause.
   */
  async onModuleInit(): Promise<void> {
    try {
      await this.ping();
    } catch {
      throw new DatabaseConnectionError();
    }
  }

  /**
   * Closes the client and then the pool. This runs after Nest has closed the
   * HTTP server, so requests still in flight can finish their queries;
   * `onModuleDestroy` would run too early because a closed client rejects every
   * new query.
   * @returns The same close for every call, because a pool ends only once.
   */
  onApplicationShutdown(): Promise<void> {
    this.closing ??= this.close();
    return this.closing;
  }

  /** Ends the pool even when the client fails: Prisma leaves a given pool open. */
  private async close(): Promise<void> {
    try {
      await this.client.close();
    } finally {
      await this.pool.end();
    }
  }
}
