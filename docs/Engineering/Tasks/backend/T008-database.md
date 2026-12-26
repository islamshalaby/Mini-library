# T008 — Establish fail-fast local PostgreSQL connectivity

Created: 2026-12-01
Status: Ready
Delivery: —

## What

### Problem

The [backend manifest](../../../../apps/backend/package.json) has no Prisma dependency, and [AppModule](../../../../apps/backend/src/app.module.ts) imports only `RuntimeConfigModule`, `LoggingModule` and `HttpModule`. Business work needs shared PostgreSQL access with predictable startup failure and isolated test infrastructure, not premature business schemas.

### Current and desired behavior

Current: the backend starts without a database, and `DATABASE_URL` is not a setting. [configureApplication](../../../../apps/backend/src/platform/bootstrap/application-stages.ts) already calls `enableShutdownHooks()`, but no project provider implements a shutdown hook.

Desired: repo-local Docker Compose PostgreSQL with separate development and isolated test databases; a Prisma 8 `DatabaseModule` that owns one shared client and its lifecycle; multi-file contract sources without models; and a required secret `DATABASE_URL` with no default. Startup makes a real round trip to the database before listening and fails safely when it cannot. From T008 onward, real startup and E2E tests require Compose PostgreSQL.

### Example

Illustrative `DATABASE_URL` that contains sentinel credentials and points at a stopped database:

- Today the setting is ignored and the server listens.
- After T008 the process exits with code 1 and never listens. It prints one fixed line that names `DATABASE_URL`, and no host, user, password or driver message.
- A missing, empty or malformed `DATABASE_URL` fails earlier, with the usual `Invalid runtime configuration: DATABASE_URL: …` line and no supplied value.
- With the test database running, the real `AppModule` starts, the shared client answers a ping, and the database contains no table created by the project.

Sources: TD-060, TD-070, and owner answers in the 2026-12-01 and 2026-12-26 conversations.

### Scope

- Included: local Compose infrastructure, separate dev/test databases, Prisma 8 setup and client ownership, connect/close lifecycle, secret config, fail-fast tests, and the approved lint/format exemption for the generated Prisma directory.
- Excluded: all business models/tables/migrations/seeds, database signing, deployment/backups, ERD implementation, feature persistence repositories, and health routes (T009).

## Why

The owner approved database connectivity as a foundation prerequisite before health and business logic, explicitly choosing fail-fast rather than allowing a listening but initially disconnected server. T007, the last prerequisite, was merged on 2026-12-26.

## How

### Architecture consultation

Owner answers in the 2026-12-01 and 2026-12-26 conversations approve TD-070 and Prisma 8. Planned `apps/backend/src/platform/database/` owns `DatabaseModule` and one Prisma client per backend process. Consumers import the module by name, and registration definitions stay outside `imports` arrays (TD-048). Prisma types do not leak into domain/application rules. TD-064 still governs HTTP APIs; database integration is not an Express exception.

`DatabaseModule` exports one injectable, `DatabaseService`. It exposes the shared client to infrastructure code and a `ping()` that T009 reuses. It creates the client from `ConfigService` and implements two Nest hooks:

- `OnModuleInit` runs one real `SELECT 1`. In Prisma 8.0.1, `connect()` with a URL opens no connection, so it cannot prove that the database is reachable.
- `OnApplicationShutdown` closes the client. Nest runs `onModuleDestroy` before it closes the HTTP server and waits for in-flight requests, and a closed Prisma client rejects every new query. Closing there would break requests that are still finishing.

`bootstrap()` keeps its TD-072 stages. `startHttpServer` awaits `app.init()` before it calls `bind(() => app.listen(...))`. Today `listen()` runs initialization inside the bind phase, so a database failure would be reported as a `HOST/PORT` problem.

### Database impact

Classification: Required.

Infrastructure and connectivity only. Before: no database. After: two local PostgreSQL databases in separate Compose services, and one shared client. There are no entity fields, keys, relationships, indexes, backfills, retention rules, business transactions or concurrency changes. Existing data is not assumed disposable; never reset a developer database or use its URL in tests. TD-055 remains the approved ERD and is implemented only with features.

Prisma 8 records which contract a database matches in the table `prisma.signatures`. No table is allowed here, so set `verifyContractSignature: false` and run none of `db init`, `db sign`, `db update` or `db migrate`. The first feature migration must turn the check back on.

### Technical steps

Construction-order rationale under TD-062: reuse the owner-approved T003 → T004 → T010 → T005 → T006 → T007 → T008 → T009. Safety, logging and HTTP boundaries exist before an external startup dependency is added, and connectivity then supplies the readiness probe. Inside this task, prove the uncertain Prisma step first, then configuration, connectivity and the test retrofit.

1. **Prove a contract without models.** Reverify the current stable Prisma 8 release, `pg`, and their peers under TD-058, and pin every direct dependency exactly. Install by hand from the official package list: `@prisma/orm-postgres`, `@prisma/orm-framework`, `@prisma/orm-family-sql`, `@prisma/orm-target-postgres`, `@prisma/orm-toolchain`, `pg`, `@types/pg`, `temporal-polyfill`, and `prisma` as a dev dependency. Do not run `prisma orm init`; it rewrites `tsconfig.json`, adds starter models and files outside this scope. Then emit a contract that has only the `// use prisma-8` line and a `capabilities` block. Prisma does not document this case. If it fails, stop and consult the owner; do not add a dummy model or switch to Prisma 7.
2. **Place the Prisma files.** Keep contract sources in `apps/backend/prisma/`, read through a glob so that features can add files. Add `apps/backend/prisma.config.ts` with `parent: false` and no database connection, because `contract emit` does not need one. Emit into `apps/backend/src/platform/database/generated/` and add a `contract:emit` package script. Enable `resolveJsonModule` so that `nest build` copies `contract.json` to `dist/`, and prove the JSON import in Vitest and in the built process.
3. **Apply the approved exemption.** Exclude only that generated directory in [eslint.config.mjs](../../../../eslint.config.mjs) and [.prettierignore](../../../../.prettierignore). Extend [lint-rules.e2e-spec.ts](../../../../apps/backend/test/lint-rules.e2e-spec.ts) to prove that this directory is ignored and that other files or directories named `generated` are still checked. Commit both generated files.
4. **Add Compose.** Root `compose.yaml` has two services, `postgres-dev` and `postgres-test`, on one exactly pinned PostgreSQL 18 image. Each has a `pg_isready` health check and its own port on `127.0.0.1`. Development uses a named volume; the test service uses `tmpfs`. The PostgreSQL 18 image keeps its data under `/var/lib/postgresql`, so mount there. The development password comes from an untracked root `.env`, with a tracked root `.env.example`. Use the optional form `${POSTGRES_DEV_PASSWORD:-}`: the required form stops every Compose command, including starting only the test service, and the image itself refuses an empty password. The test service uses fixed test-only values. Document start, stop and readiness, with no destructive reset instructions.
5. **Validate `DATABASE_URL`** in [runtime configuration](../../../../apps/backend/src/platform/config/runtime-config.validation.ts). It is required and has no default. Accept `postgres:` or `postgresql:` with a host and one database name, and, when present, a port from 1 to 65535 without leading zeros. Allow query parameters such as `sslmode`. Reject whitespace, control characters, an empty port (`host:/db`) and a `#` fragment; an unencoded `#` in a password silently cuts the URL short. Absent, empty and malformed values share the reason `must be a PostgreSQL connection URL`. Preserve app-local optional file loading and process priority.
6. **Build the module.** Under TD-004, create `database.module.ts` and `database.service.ts` with `nest generate module` and `nest generate service`, not by hand. Inspect the options first and record the exact commands. Write `database-connection.error.ts` by hand; it is a plain error class, not a Nest building block. Set the pool's connection timeout to a fixed 5000 ms with no new setting; it applies to every new connection, not only startup, and replaces Prisma's 20-second default. Send the client's `warn` and `error` log events to the Nest logger with fixed messages, and drop `info`; without a `log` option Prisma prints to the console.
7. **Fail before listening.** `ping()` failure during initialization throws `DatabaseConnectionError`, which carries no driver error or cause. [startupFailureMessage](../../../../apps/backend/src/platform/bootstrap/startup-failure-message.ts) recognizes it in either phase and prints `Startup failed: unable to connect to the database (DATABASE_URL).` Add the `app.init()` step to `startHttpServer`. The existing `app.close()` cleanup in [runStartupSafely](../../../../apps/backend/src/platform/bootstrap/run-startup-safely.ts) then closes the client.
8. **Retrofit the tests** listed in [Current codebase impact](#current-codebase-impact) with one shared helper. The helper supplies the test database as `DATABASE_URL` to the application under test. It uses the fixed `postgres-test` URL, or `TEST_DATABASE_URL` when that is set, and never reads an inherited `DATABASE_URL`. Both sources pass the same guard: it refuses to run unless the host is `127.0.0.1`, `localhost` or `[::1]`, the database name ends in `_test`, and no query parameter replaces the host.
9. **Update the guides** at implementation: [.env.example](../../../../apps/backend/.env.example) with a placeholder that is not a usable credential, the [backend guide](../../../../apps/backend/README.md), the [setup record](../../setup/backend-scaffold.md), and the root [README](../../../../README.md) "Run it" steps and roadmap. Record the verified commands. Keep JSDoc and authored source files within 500 lines.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Database TDR](../../../tdrs/002-database-and-schema.md) | TD-009/TD-010/TD-070 | Updated 2026-12-26: Prisma 8 selected, Prisma 7 vocabulary replaced, signature check off, model-free check first. |
| [Technical register](../../../tdrs/decisions.md) | TD-009/TD-017/TD-065/TD-069/TD-070 | Updated 2026-12-26: owner answers recorded; T007 delivery corrected. |
| [Code standards](../../../tdrs/005-clean-architecture-and-code-standards.md) | TD-017/TD-065 | Updated 2026-12-26: one generated-output exemption, limited to the Prisma directory. |
| [Data selection](../../../tdrs/013-data-selection-and-query-bounds.md) | TD-009 | Updated 2026-12-26: the illustration uses Prisma 8 syntax; the selection rule is unchanged. |
| [Foundation](../../../tdrs/020-backend-foundation-setup.md), [Security](../../../tdrs/008-security-and-rate-limiting.md), [TDR index](../../../tdrs/README.md), [Architecture](../../architecture/002-backend-architecture.md), [Engineering](../../README.md) | TD-065/TD-069/TD-070 | Updated 2026-12-26: T008 Ready, Prisma 8 paths, T007 recorded as merged. |
| [ERD](../../database/database.md), [PRD index](../../../prds/README.md), [product register](../../../prds/decisions.md), PRD-001–005 | TD-055/product scope | No updates required: connectivity adds no business table, constraint, financial or product rule, and the ERD pins no Prisma version. |
| [Testing](../../../tdrs/010-testing-strategy.md), [versions](../../../tdrs/019-dependency-version-policy.md), [setup record](../../setup/backend-scaffold.md) | TD-061/TD-058 | No updates required now: Prisma 8 follows the version policy without an exception, and the setup record receives actual results at implementation. |

### Verification

Planned TD-061: meaningful Red before each authored behavior, minimum Green, refactor, repeat. Package installation, contract emission and module generation are bounded enablement, and end with build, DI and real connectivity evidence.

- **Unit:** `DATABASE_URL` accepted and rejected forms with a value-free reason; the database failure message in both phases; `init` before `bind` in `startHttpServer`; client close on shutdown and after a failed ping.
- **Real PostgreSQL:** ping through the real `AppModule`; one shared client; a request still in flight at shutdown can finish its query before the client closes; no table exists in the test database after the suites.
- **Built process:** starts with the test database; a missing, empty or malformed URL fails before listening; an unreachable database exits with code 1 and the exact fixed line, and output contains no host, user, password or driver text.
- **Never listens:** with an unreachable database, prove that `listen` is not called, not just that the port is closed.

For the unreachable cases use a closed loopback port. Do not stop `postgres-test`, because Vitest runs suites in parallel. Never touch the development database.

Run `docker compose config --quiet`, then `docker compose up -d --wait postgres-test`, then `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test` and `pnpm backend:test:e2e`. Also run `contract:emit` and confirm that the committed files do not change. No command or database action was run on this project during planning.

## Acceptance Criteria

- `compose.yaml` runs development and test PostgreSQL as separate loopback-only services; the test service starts without a root `.env`, and tests cannot target the development database.
- `DatabaseModule` exports one `DatabaseService` around a single Prisma 8 client, built from `ConfigService`. The client closes after in-flight requests finish, and also after a failed startup.
- `DATABASE_URL` is required without a default. An invalid or unreachable database fails startup before `listen` is called, with a fixed line that names `DATABASE_URL` and never its value.
- `HOST/PORT` is reported only for real bind failures.
- Contract sources in `apps/backend/prisma/` contain no models. No business or Prisma table, migration or seed is created; TD-055 remains future feature work.
- `contract.json` and `contract.d.ts` are committed, reproducible and shipped in `dist/`. Only their directory is exempt from ESLint/Prettier.
- Real database, startup and existing suites pass against the test database. The guides explain the new prerequisite; code quality and named-module rules hold.

## Sources and Related Tasks

- [Task index](../README.md); dependency: [T007](T007-security-cors.md), Completed and Merged into `main` (PR #3, `dd9dec1`, 2026-12-26). [T009](T009-health.md) consumes `DatabaseService.ping()`.
- Previous-task review: [T001](T001-backend-workspace-scaffold.md)/[T002](T002-backend-runtime-configuration.md) explicitly provided a database-free first phase, and [T010](T010-bootstrap-stage-composition.md) delivered the startup stages. This task changes future startup requirements, not their Completed evidence.
- [Lifecycle](../../../tdrs/021-task-lifecycle-and-completion.md), [code standards](../../../tdrs/005-clean-architecture-and-code-standards.md).
- Prisma 8, reviewed 2026-12-26: [release status](https://www.prisma.io/docs/orm/release-status), [supported versions](https://www.prisma.io/docs/orm/supported-versions), [package list](https://www.prisma.io/docs/orm/supported-databases#what-your-packagejson-lists), [client lifecycle](https://www.prisma.io/docs/orm/reference/transactions-and-runtime), [contract emit](https://www.prisma.io/docs/cli/contract-emit), [configuration](https://www.prisma.io/docs/cli/configuration), [v8.0.1 driver source](https://github.com/prisma/orm/blob/v8.0.1/packages/3-targets/postgres/3-driver/src/postgres-driver.ts).

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Local database | Compose PostgreSQL, separate dev/test databases, shared Prisma `DatabaseModule` with hooks | owner answer, 2026-12-01 conversation; TD-070 |
| Schema scope | Multi-file `apps/backend/prisma`; no business models/tables/migrations; ERD later with features | owner answer, 2026-12-01 conversation; TD-010/TD-055/TD-070 |
| Startup | Required secret `DATABASE_URL`, no default; unreachable DB fails before listen safely; Compose needed for startup/E2E | owner answer, 2026-12-01 conversation; TD-070 |
| Releases/order | Verify latest stable Prisma at implementation; after T007, before T009 | owner answer, 2026-12-01 conversation; TD-058/TD-062 |
| Prisma release (Q1) | Prisma 8, not Prisma 7.10.1. Signature check off until the first feature migration. Return to the owner if a contract without models cannot be emitted | owner answer, 2026-12-26 grooming consultation; TD-009/TD-070 |
| Generated files (Q2) | Commit both emitted files; exempt only their directory from ESLint/Prettier | owner answer, 2026-12-26 grooming consultation; TD-017/TD-065 |
| Test isolation | Two Compose services; fixed test-only credentials; `TEST_DATABASE_URL` override with a loopback and `_test` guard | Debater-agreed with Neon, 2026-12-26; within TD-070, not an owner approval |
| Lifecycle and failure path | Ping in `OnModuleInit`; close in `OnApplicationShutdown`; typed error; `app.init()` before bind; 5000 ms connection timeout | Debater-agreed with Neon, 2026-12-26; within TD-060/TD-070/TD-072, not an owner approval |
| `DATABASE_URL` form and messages | Rules in step 5 and the fixed lines in steps 5 and 7 | Debater-agreed with Neon, 2026-12-26; within TD-060/TD-070, not an owner approval |

## Open Questions

None — all planning decisions resolved. Q1 and Q2 were answered on 2026-12-26 and recorded in [Decisions](#decisions). Step 1 returns to the owner only if Prisma 8 cannot emit a contract without models.

## Grooming Review

Reviewed: 2026-12-26
Conclusion: Current, after approved corrections

### Evidence and baseline

Reviewed against TD-009/TD-010/TD-017/TD-048/TD-055/TD-058/TD-060 through TD-065/TD-070/TD-072, the current backend source and tests, and installed `@nestjs/core@12.6.3` (`nest-application.js`, `nest-application-context.js`). T007 is Merged on `main`. Prisma evidence comes from npm metadata, the official documentation and the v8.0.1 source, read on 2026-12-26. A throwaway Nest app outside the repository confirmed the shutdown hook order. A throwaway Compose file confirmed that required interpolation blocks every service. No package was installed, no contract emitted, no container started and no project test run.

### Product and technical differences

| Finding | Original plan | Current evidence | Impact | Decision or correction |
| --- | --- | --- | --- | --- |
| Prerequisite | T007 undelivered; sole blocker | T007 Merged (PR #3) | Blocker cleared | Status moved to Ready |
| Prisma release | Client generation, driver adapter, generator/datasource setup | `prisma` 8.0.1 is latest stable since 2026-12-22 and has none of these | Steps 1, 4 and 5 were not executable as written | Owner chose Prisma 8 (Q1) |
| Contract without models | Assumed supported by the selected release | Documented for Prisma 7 only | Unverified risk | Proved first in step 1; consult on failure |
| Database signature | Not addressed | The default check reads a table that TD-070 does not allow yet | A warning on first use | Check off until the first feature migration (Q1) |
| Reachability | "Connect" before listen | `connect()` with a URL is a no-op in the v8.0.1 driver, although the documentation says it fails early | Startup could succeed without a database | Real `SELECT 1` round trip |
| Failure message | Route through the safe boundary | `listen()` runs `init()` inside the bind phase | A database failure would be reported as `HOST/PORT` | Typed error, and `app.init()` before bind |
| Shutdown hook | Generic lifecycle hooks; enable shutdown hooks | Hooks are already enabled; `onModuleDestroy` runs before in-flight requests finish | Late queries would fail | Close in `OnApplicationShutdown` |
| Generated files | Not addressed | TDR-005 allowed no exemption | Lint/format could fail on files nobody edits | Owner approved a narrow exemption (Q2) |

### Current codebase impact

- **Production:** `package.json`, `tsconfig.json`, `app.module.ts`, `runtime-config.validation.ts`, `application-stages.ts` (`startHttpServer` only), `startup-failure-message.ts`, new `platform/database/`, new `prisma/` and `prisma.config.ts`. `main.ts`, `platform/http/` and `platform/logging/` need no change.
- **Unit tests:** every `validateRuntimeConfig(...)` case in `runtime-config.validation.spec.ts` needs a valid `DATABASE_URL`, because the anchored diagnostics would otherwise gain a second reason. `run-startup-safely.spec.ts` needs the same. `application-stages.spec.ts` and `main.spec.ts` mock an app without `init`.
- **E2E tests:** seven suites clear the declared settings and need the shared helper: `app`, `bootstrap`, `http`, `http-parsers`, `http-security-cors`, `runtime-config` and `startup`. In `startup`, that includes `launch()`, the port-3000 default case and the `pino-pretty` probe.
- **Repository:** `eslint.config.mjs`, `.prettierignore`, `lint-rules.e2e-spec.ts`, new `compose.yaml` and root `.env.example`, and the guides in step 9.
- **Frontend, contracts, product data:** not applicable; no transport contract, route or business record changes.
- **Related plan:** T009 needs its own grooming after T008 is delivered. Prisma 8 already ignores idle-connection errors, so an outage after startup should not crash the process; T009 must prove that.

### Readiness

`Status: Ready`, `Delivery: —`. The prerequisite is delivered, both owner questions are answered and the affected documents agree. Implementation, real database evidence and independent review remain future work.
