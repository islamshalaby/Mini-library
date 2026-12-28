# T009 — Expose safe liveness and database readiness probes

Created: 2026-12-01
Status: Ready
Delivery: —

## What

### Problem

The [application](../../../../apps/backend/src/app.module.ts) has no health controller and the [manifest](../../../../apps/backend/package.json) has no Terminus dependency. Since T008 the server refuses to start without PostgreSQL, but nothing reports a database that becomes unreachable later. Operations need two separate signals: the process is up, and the database answers.

### Current and desired behavior

Current: `/health/live` and `/health/ready` return the shared 404 Problem Details. [configureHttp](../../../../apps/backend/src/platform/http/configure-http.ts) already excludes both paths from the `api` prefix, and [DatabaseService](../../../../apps/backend/src/platform/database/database.service.ts) already offers `ping()`.

Desired: a `HealthModule` built on `@nestjs/terminus`. `/health/live` says that the process is up and never touches the database. `/health/ready` makes a real database ping and returns 503 when the database does not answer. Neither reveals internal details, and both stay outside `/api/v1`.

### Example

Illustrative sequence; planned, not observed runtime behavior:

1. The server starts with PostgreSQL reachable, as T008 requires. Both routes return 200 with `{"status":"ok"}`.
2. The database becomes unreachable. `/health/live` still returns 200. `/health/ready` returns 503 Problem Details with the title `Service Unavailable`, the fixed detail `The service is temporarily unavailable. Please try again later.` and a `requestId`, and no host, port, user or driver message.
3. The database comes back. `/health/ready` returns 200 again without a restart.

`/api/v1/health/ready` returns 404 throughout. Sources: TD-068/TD-070/TD-071 and owner answers, 2026-12-01 and 2026-12-28 conversations.

### Scope

- Included: Terminus HealthModule, unprefixed/version-neutral liveness and readiness, safe responses, the fixed 503 text for the whole API and real database readiness tests.
- Excluded: business health checks, metrics/monitoring deployment, new database client/schema/migrations, auth/session policy, rate limiting, new settings, and generalized resilience/retry architecture.

## Why

The owner approved health as the last scaffolding slice so business logic starts on a foundation that can distinguish a running process from an available database without exposing infrastructure details. T008, the last prerequisite, was merged on 2026-12-26.

## How

### Architecture consultation

Owner answer, 2026-12-01 conversation approves TD-071. Planned `apps/backend/src/platform/health/` has four files:

| File | Responsibility |
| --- | --- |
| `health.module.ts` | Imports the Terminus registration and `DatabaseModule` by name (TD-048) |
| `terminus.registration.ts` | `TerminusModule.forRoot({ logger: false })`, defined outside `imports` arrays (TD-048) |
| `health.controller.ts` | Both routes, with `path: 'health'` and `VERSION_NEUTRAL` |
| `database-health.indicator.ts` | One Terminus check around the existing `DatabaseService.ping()` |

- **Liveness** is a plain handler that returns `{"status":"ok"}`. It does not call `HealthCheckService`: once shutdown begins, Terminus fails every check, even an empty list, and a failed liveness probe asks for a restart of a process that is already stopping.
- **Readiness** awaits `HealthCheckService.check([...])`, discards its result and returns `{"status":"ok"}`. The default Terminus body names the component and its response time.
- **Time limit:** the check uses `.withTimeout(3000)`, a constant and not a setting. It limits the check, not the whole HTTP exchange, so the 503 follows shortly after 3 seconds. `ping()` alone can take about 10 seconds: up to 5 for a connection and 5 for the query. `ping()` stays unchanged, because startup depends on its limits. The timeout does not cancel the ping; an abandoned one holds a pool connection until its own limit ends it.
- **Failure text:** Terminus copies the raw error message into the result, and [ProblemDetailsFilter](../../../../apps/backend/src/platform/http/problem-details.filter.ts) logs the exception that carries it. So the checked function catches a failed `ping()` and throws a new error with one fixed text and no `cause`. The driver error never reaches Terminus. On a timeout Terminus uses its own text, `timeout of 3000ms exceeded`, which holds no connection details. Do not rely on `.withFailureData()` for this: Terminus skips failure data that it cannot compute in the time left.
- **Response:** Terminus throws `ServiceUnavailableException`. The existing `APP_FILTER` turns it into the approved Problem Details contract ([T006](T006-http-foundation.md#error-wire-contract-approved-2026-12-07)). The owner approved one refinement on 2026-12-28: every 503, not only health, has the detail `The service is temporarily unavailable. Please try again later.` Every other 5xx keeps `An unexpected internal error occurred.` This changes only the 503 detail in [problem-details.mapping.ts](../../../../apps/backend/src/platform/http/problem-details.mapping.ts); exception messages are still never echoed.
- **Logging:** the Terminus logger is off, because the filter already logs each 503 once with its `requestId`. A failed probe gives one filter error and one access line. Successful probes keep their access line, because TD-067 logs every request once.
- **Caching:** `@HealthCheck()` on both handlers sends `Cache-Control: no-cache, no-store, must-revalidate`. Nest sets it before the handler runs, so a 503 carries it too.

For deployment: `/health/ready` is unauthenticated and runs one `SELECT 1` on the shared pool per request. `HOST` defaults to loopback, and rate limiting is a separate undecided topic ([TDR-008](../../../tdrs/008-security-and-rate-limiting.md)). Restrict access at the network or proxy. Whatever calls the probe must wait longer than 3 seconds, or it gives up before the 503 arrives: Kubernetes waits 1 second by default (`timeoutSeconds`), an AWS Application Load Balancer 5 seconds and Docker 30 seconds.

### Database impact

Classification: Required.

Read-only connectivity probe through T008's shared pool; no schema content, tables, migrations, business rows, backfills, retention, transactions or concurrency-rule changes. A harmless ping is database access, not None merely because the schema is unchanged. Owner approved DB-backed readiness; no developer data may be mutated for tests. TD-055 remains untouched.

### Technical steps

Construction-order rationale under TD-062: reuse owner-approved T003 → T004 → T010 → T005 → T006 → T007 → T008 → T009. The database lifecycle must exist before readiness can measure it, and the HTTP, error, security and logging boundaries must exist so that health does not bypass them. Inside this task, start with liveness, which needs no database, then readiness, then outage and recovery.

1. **Install and generate.** Verify the latest stable compatible `@nestjs/terminus` under TD-058, pin it exactly and record its version and peers. Under TD-004, create the module, controller and indicator with `nest generate` (`module`, `controller`, `provider`); inspect the options first and record the exact commands. Write `terminus.registration.ts` by hand; it is a constant, not a Nest building block. End with build and DI evidence.
2. **Free the reserved paths.** [http.e2e-spec.ts](../../../../apps/backend/test/http.e2e-spec.ts) imports the real `AppModule` and declares `HealthFixture` on the same two paths. Remove that fixture and its 200 test, which T006 meant to last only until this task. Keep the `/api/v1/health/live` 404 case.
3. **Drive liveness** through the real `AppModule`, with version-neutral metadata and no database access.
4. **Set the 503 text and drive readiness.** First change the 503 expectation in `http.e2e-spec.ts` to the new text, see it fail, then add the fixed text to `problem-details.mapping.ts`. Adding it to the `details` table is not enough: every status from 500 up skips that table today, so 503 needs its own condition. The 500 cases must not change. Then drive readiness through the indicator: a successful ping, a rejected ping, and a ping that exceeds the time limit.
5. **Prove outage and recovery** after a successful startup. Keep T008's refusal to start against an unreachable database; do not weaken it to enable a readiness test.
6. **Update the guides** at implementation: probe URLs, statuses, the 503 text and the deployment note in the [backend guide](../../../../apps/backend/README.md), whose text says that no health endpoint exists yet and gives one detail for every 5xx; the [setup record](../../setup/backend-scaffold.md), whose text describes test-only health handlers; and the root [README](../../../../README.md) roadmap. There is no new setting and no `.env.example` entry. Keep JSDoc and authored files within 500 lines.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Foundation](../../../tdrs/020-backend-foundation-setup.md), [architecture](../../architecture/002-backend-architecture.md), [TDR index](../../../tdrs/README.md), [Engineering](../../README.md), [Task index](../README.md) | TD-063/TD-071 | Updated 2026-12-28: T008 recorded as Merged (PR #4) and T009 as Ready. |
| [Technical register](../../../tdrs/decisions.md), [validation](../../../tdrs/012-input-validation.md), [foundation](../../../tdrs/020-backend-foundation-setup.md) | TD-068/TD-071 | Updated 2026-12-28: owner-approved 503 text, success body and 3000 ms check limit. Completed T006 keeps its historical contract. TD-048/TD-067/TD-070 need no change. |
| [Database TDR](../../../tdrs/002-database-and-schema.md), [ERD](../../database/database.md) | Connectivity only | No updates required: a ping creates no business schema or data rule. |
| [PRD index](../../../prds/README.md), [product register](../../../prds/decisions.md), PRD-001–005 | Product scope | No updates required: operational probes do not alter product features, authorization or public catalog behavior. |
| [Testing](../../../tdrs/010-testing-strategy.md), [versions](../../../tdrs/019-dependency-version-policy.md), [setup record](../../setup/backend-scaffold.md) | TD-061/TD-058 | No updates required now: implementation records actual release, check and probe evidence. |

### Verification

Planned TD-061: meaningful Red before each authored route, status, ping, sanitization or exclusion behavior, minimum Green, refactor, repeat. Installation and generation are bounded enablement and end at real DI and HTTP checks.

- **Unit, indicator, with the real Terminus services:** a ping that rejects with a sentinel error holding a host, port, user and password gives `down` with only the fixed text, and no sentinel anywhere in the result.
- **503 text:** the existing status table in `http.e2e-spec.ts` proves the new text for 503 and the unchanged text for 500.
- **HTTP, real `AppModule`:** 200 with the exact body on both routes; 404 Problem Details for the `/api/v1`, `/api` and `/v1` forms of both paths and for a wrong method; `x-request-id`, security headers and `Cache-Control` on 200 and on 503.
- **Database use:** after startup, a call-through spy on the shared `DatabaseService.ping` counts no call for liveness and exactly one per readiness request. A 200 during an outage does not prove that liveness makes no call.
- **Privacy over HTTP:** the shared `ping` rejects with distinct sentinels for host, port, user and password. Neither the 503 response nor any captured log line contains one. A real outage may not put those values in the driver message, so the proxy cases cannot prove this.
- **Logs at the default `info` level:** parse the JSON records and match them by request ID. Each probe has one access record, the one with `responseTime`; each 503 has one `ProblemDetailsFilter` record; Terminus writes none. The fixed idle-connection error from `DatabaseService` may appear as well.
- **Outage and recovery, real PostgreSQL:** ready 200, then 503 while the database is unreachable, then 200 again, with liveness 200 throughout. In the captured output check for driver text and the test user, not for `127.0.0.1` or the bare proxy port: every request-bound record, including the filter's, legitimately carries the `Host` header and the client address and port.
- **Time limit:** in silent mode, measure the request. It must take about 3 seconds and end clearly before 5, when `ping()` fails by itself. A 503 alone would also pass without the Terminus limit.
- **Built process:** proves that a dropped idle connection does not end the process, which T008 left to T009. Get a 200 from readiness, drop the connection while no request is running, and wait for the fixed idle-connection error in the child's output before the next probe. Otherwise the test may only cover a failed query, which `pg` reports in another way. Then check liveness 200, readiness 503, recovery to 200, and that the same child is still running.

`postgres-test` is shared by parallel suites, so never stop it. The test owns a loopback TCP proxy in front of it and builds `DATABASE_URL` from the fixed constant in [test-database.ts](../../../../apps/backend/test/test-database.ts), changing only the port. The proxy keeps its listener open, so its port is never released:

| Mode | Existing connections | New connections |
| --- | --- | --- |
| Forward | Relayed | Relayed |
| Drop | Destroyed | Destroyed on arrival |
| Silent | Stay open, relay nothing | Accepted, relay nothing |

Silent mode must also stop relaying the existing connections, because the pool reuses an idle one and would still get an answer. Destroy the silent sockets before returning to forward mode and before `app.close()`, or closing the pool waits for the abandoned pings. The silent case needs Supertest and a longer Vitest limit: [http-request.ts](../../../../apps/backend/test/http-request.ts) gives up after 2 seconds, before the 3-second limit under test. The built case must finish within the 10-second close limit in [built-app.ts](../../../../apps/backend/test/built-app.ts).

Run `docker compose up -d --wait postgres-test`, then `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test` and `pnpm backend:test:e2e`. These are planned commands, not executed results.

## Acceptance Criteria

- Terminus HealthModule exposes `/health/live` and `/health/ready` outside global prefix/versioning; prefixed aliases do not work.
- Both return 200 with exactly `{"status":"ok"}` when healthy. Liveness makes no database call.
- Readiness pings through the shared `DatabaseService` once per request and returns 503 when the database is unavailable. The check gives up after 3000 ms, so a database that accepts connections and stays silent gives a 503 before `ping()` reaches its own 5-second limit.
- Readiness failure and recovery are proven against isolated PostgreSQL after a successful startup, and the built process survives the outage. Fail-fast startup is not weakened.
- Every 503 has the detail `The service is temporarily unavailable. Please try again later.`; every other 5xx keeps the existing text.
- Responses and logs disclose no database host, port, user, password or driver message. Errors use the approved Problem Details with `requestId`; security headers and `Cache-Control` are present on 200 and 503.
- No new client, schema, business model or setting is introduced; setup documentation and Nest-first/import/JSDoc/file-limit requirements hold.

## Sources and Related Tasks

- [Task index](../README.md); dependency: [T008](T008-database.md), Completed and Merged into `main` (PR #4, `131ac42`, 2026-12-26). [T006](T006-http-foundation.md) supplies errors/version exclusions; [T005](T005-logging.md) supplies correlation.
- Previous-task review: [T001](T001-backend-workspace-scaffold.md)/[T002](T002-backend-runtime-configuration.md) provide starter/configuration checks, not health or database readiness. Preserve Completed history.
- [Lifecycle](../../../tdrs/021-task-lifecycle-and-completion.md), [code standards](../../../tdrs/005-clean-architecture-and-code-standards.md).
- Terminus 12.2.1 source, read 2026-12-28 and to be reverified at implementation: [check service](https://github.com/nestjs/terminus/blob/12.2.1/lib/health-check/health-check.service.ts), [executor](https://github.com/nestjs/terminus/blob/12.2.1/lib/health-check/health-check-executor.service.ts), [decorator](https://github.com/nestjs/terminus/blob/12.2.1/lib/health-check/health-check.decorator.ts), [attempt](https://github.com/nestjs/terminus/blob/12.2.1/lib/health-indicator/service/health-check-attempt.ts), [module options](https://github.com/nestjs/terminus/blob/12.2.1/lib/terminus-options.interface.ts).

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Health tool/routes | @nestjs/terminus, /health/live process up, /health/ready DB ping; outside /api/v1 | owner answer, 2026-12-01 conversation; TD-071 |
| Failure/privacy | Readiness 503 without internal details; reuse error/correlation foundation | owner answer, 2026-12-01 conversation; TD-068/TD-071 |
| Order/data | Follow T008; shared DB provider, no business schema; startup remains fail-fast | owner answer, 2026-12-01 conversation; TD-070/TD-062 |
| 503 text | `The service is temporarily unavailable. Please try again later.` for every 503; every other 5xx is unchanged. Supersedes, for 503 only, the single 5xx text approved on 2026-12-07 | owner answer, 2026-12-28 conversation; TD-068 refinement. Neon and the coordinator had first recommended keeping the old text |
| Success body | Exactly `{"status":"ok"}` on both routes, without component names or response time; the access log already records the response time | owner answer, 2026-12-28 conversation; TD-071 refinement. First agreed with Neon |
| Liveness | Plain handler without `HealthCheckService`; no `gracefulShutdownTimeoutMs` | Debater-agreed with Neon, 2026-12-28; within TD-071, not an owner approval |
| Time limit | Constant 3000 ms on the readiness check, not on the whole HTTP exchange, and not a setting; `ping()` unchanged; no result cache | The 3000 ms constant: owner answer, 2026-12-28 conversation; TD-071 refinement. `ping()` and the cache: Debater-agreed with Neon, 2026-12-28, not an owner approval |
| Failure text and logging | The checked function replaces a failed ping with a fixed-text error; Terminus logger off; one filter error and one access line per failed probe | Fixed text and logging: Debater-agreed with Neon, 2026-12-28. Replacing the error before Terminus sees it, instead of `.withFailureData()`: Astra's review finding, applied by the coordinator, 2026-12-28. Within TD-067/TD-068/TD-071, not an owner approval |
| Outage tests | Test-owned loopback proxy with three modes; `postgres-test` is never stopped. Measured silent case, observed idle-connection error and parsed log records | Proxy: Debater-agreed with Neon, 2026-12-28; silent-mode behavior corrected by Neon. The three checks: Astra's review findings, applied by the coordinator, 2026-12-28. Not an owner approval |
| Fixture and cache header | Remove `HealthFixture`; `@HealthCheck()` on both handlers | Debater-agreed with Neon, 2026-12-28; not an owner approval |
| Generated files | Generate the indicator as a Nest provider; only the registration file is written by hand | Proposed by the coordinator under TD-004 and T008's precedent, and agreed by Neon, 2026-12-28; not an owner approval |
| Shutdown behavior | Design rationale only: no acceptance criterion and no shutdown E2E test | Proposed by the coordinator and agreed by Neon, 2026-12-28; not an owner approval |

## Open Questions

None — all planning decisions resolved. The former sole blocker, delivery of T008, was cleared on 2026-12-26.

## Grooming Review

Reviewed: 2026-12-28
Conclusion: Current, after corrections and three owner-approved refinements

### Evidence and baseline

Reviewed against TD-004/TD-048/TD-058/TD-061 through TD-064/TD-067/TD-068/TD-070/TD-071, the T006 error contract, and the current backend source and tests on `main` (`2095aa0`). Library behavior comes from npm metadata and the 12.2.1 source of `@nestjs/terminus`, and from installed `@nestjs/core@12.6.3`, `pino-http`, `pg` and `pg-pool`. Neon (Antigravity, gemini-4-neon-high) challenged ten points on a disposable read-only clone, then checked the finished plan; its two corrections, on the log check and on the source of the success body, are applied. Astra (Codex, gpt-6.3-astra, medium effort) then reviewed the plan read-only and required changes. Its findings on the time limit, the failure text, the idle-connection case, the log checks and the database calls were confirmed in the source and are applied. It also asked for owner confirmation of the success body and the time limit before `Ready`. The coordinator kept `Ready`, because both are details within TD-071 as similar limits were in T008, and put them to the owner on 2026-12-28. Astra rechecked the corrected plan the same day: PASS, no new findings, and it accepted that reasoning. The owner then approved both the same day. No package was installed, no application or container started, and no project test run.

### Product and technical differences

| Finding | Original plan | Current evidence | Impact | Decision or correction |
| --- | --- | --- | --- | --- |
| Prerequisite | T008 undelivered; sole blocker | T008 Merged (PR #4) | Blocker cleared | Status moved to Ready |
| Current behavior | "Generator greeting only" | Greeting removed by T004; paths reserved by T006; `ping()` delivered by T008 | Stale description | Rewritten |
| Ping duration | Not addressed | 5-second connection limit plus 5-second query limit | A probe could wait about 10 seconds | Owner approved a 3000 ms limit on the check |
| Raw driver message | "Do not expose" in responses | Terminus stores and logs the raw message, and the filter logs the exception | Connection details could reach the log | Driver error replaced before Terminus sees it; Terminus logger off |
| Default success body | Not addressed | Terminus returns the component name and response time | Conflicts with "no internal component details" | Owner approved the fixed body |
| Liveness through Terminus | Implied | Every check fails once shutdown begins | A stopping process would look dead | Plain handler |
| Test fixture | Not addressed | `HealthFixture` uses the same two paths with the real `AppModule` | Duplicate routes | Remove it in step 2 |
| Outage method | "Controlled post-start outage" | Suites share `postgres-test` in parallel | Stopping it would break other suites | Test-owned proxy |
| 503 text | "Safe public detail" | TD-068 fixes one text for every 5xx, and an E2E case asserts it for 503 | A new text changes an approved contract | Owner approved a fixed 503 text |

### Current codebase impact

- **Production:** `package.json`, the lockfile, `app.module.ts` (one import) and new `platform/health/`, and the 503 text in `problem-details.mapping.ts`. The rest of `platform/http/`, `platform/logging/`, `platform/database/` and `main.ts` need no change.
- **Tests:** `http.e2e-spec.ts` loses its health fixture and expects the new 503 text; new indicator unit tests, health E2E and one built-process case with the proxy helper.
- **Documents at implementation:** the guides in step 6.
- **Frontend, contracts, product data:** not applicable; no business route, transport contract or record changes.

### Readiness

`Status: Ready`, `Delivery: —`. The prerequisite is delivered, no question is open and the affected documents agree. Implementation, real outage evidence and independent review remain future work.
