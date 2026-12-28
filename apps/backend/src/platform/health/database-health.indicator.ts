import { Injectable } from '@nestjs/common';
import { HealthIndicatorService } from '@nestjs/terminus';
import { DatabaseService } from '../database/database.service.js';

/**
 * Limits the check, not `ping()`, which startup depends on and which can take
 * about ten seconds. An abandoned ping ends at its own limit.
 */
const CHECK_TIMEOUT_MILLIS = 3000;

/** The one Terminus check around the shared database ping. */
@Injectable()
export class DatabaseHealthIndicator {
  constructor(
    private readonly indicators: HealthIndicatorService,
    private readonly database: DatabaseService,
  ) {}

  /** Describes one ping; Terminus runs it when the check is awaited. */
  check() {
    return this.indicators
      .check('database')
      .attempt(() => this.ping())
      .withTimeout(CHECK_TIMEOUT_MILLIS);
  }

  /**
   * Terminus copies the message of a failure into its result, which the error
   * filter logs, so the driver error stops here.
   * @throws Error with a fixed text and no `cause`.
   */
  private async ping(): Promise<void> {
    try {
      await this.database.ping();
    } catch {
      throw new Error('The database ping failed.');
    }
  }
}
