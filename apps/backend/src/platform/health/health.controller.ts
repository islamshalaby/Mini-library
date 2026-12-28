import { Controller, Get, VERSION_NEUTRAL } from '@nestjs/common';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';
import { DatabaseHealthIndicator } from './database-health.indicator.js';

/** Probes outside the `api` prefix and versioning (TD-071). */
@Controller({ path: 'health', version: VERSION_NEUTRAL })
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly databaseHealth: DatabaseHealthIndicator,
  ) {}

  /**
   * Says that the process is up. It skips `HealthCheckService`, which fails
   * every check once shutdown begins and would ask for a restart.
   */
  @Get('live')
  @HealthCheck()
  live() {
    return { status: 'ok' };
  }

  /**
   * Says that the database answers. The Terminus result is discarded, because
   * it names the component and its response time.
   */
  @Get('ready')
  @HealthCheck()
  async ready() {
    await this.health.check([this.databaseHealth.check()]);
    return { status: 'ok' };
  }
}
