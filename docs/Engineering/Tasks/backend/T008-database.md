# T008 — Establish fail-fast local PostgreSQL connectivity

Created: 2026-12-01
Status: Completed
Delivery: Merged
Base branch: main
Branch: feat/T008-database
Target branch: main
PR: #4 (https://github.com/islamshalaby/Mini-library/pull/4)
Merged commit: 131ac429b0dacd52df428b5a7459f0f6e4775c56
Merged at: 2026-12-26T18:41:00Z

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

`DatabaseModule` exports one injectable, `DatabaseService`. It exposes the shared client to infrastructure code and a `ping()` that T009 reuses. It creates one `pg` pool from `ConfigService` and the client over it, and implements two Nest hooks:

- `OnModuleInit` runs one real `SELECT 1` through the pool. Creating the pool and the client opens no connection, so only a query proves that the database is reachable.
- `OnApplicationShutdown` closes the client and then ends the pool. Nest runs `onModuleDestroy` before it closes the HTTP server and waits for in-flight requests, and a closed Prisma client rejects every new query. Closing there would break requests that are still finishing.

`bootstrap()` keeps its TD-072 stages. `startHttpServer` awaits `app.init()` before it calls `bind(() => app.listen(...))`. Today `listen()` runs initialization inside the bind phase, so a database failure would be reported as a `HOST/PORT` problem.

### Database impact

Classification: Required.

Infrastructure and connectivity only. Before: no database. After: two local PostgreSQL databases in separate Compose services, and one shared client. There are no entity fields, keys, relationships, indexes, backfills, retention rules, business transactions or concurrency changes. Existing data is not assumed disposable; never reset a developer database or use its URL in tests. TD-055 remains the approved ERD and is implemented only with features.

Prisma 8 records which contract a database matches in the table `prisma.signatures`. No table is allowed here, so set `verifyContractSignature: false` and run none of `db init`, `db sign`, `db update` or `db migrate`. The first feature migration must turn the check back on; it then runs on the first Prisma query, not on `ping()`, which uses the pool.

### Technical steps

Construction-order rationale under TD-062: reuse the owner-approved T003 → T004 → T010 → T005 → T006 → T007 → T008 → T009. Safety, logging and HTTP boundaries exist before an external startup dependency is added, and connectivity then supplies the readiness probe. Inside this task, prove the uncertain Prisma step first, then configuration, connectivity and the test retrofit.

1. **Prove a contract without models.** Reverify the current stable Prisma 8 release, `pg`, and their peers under TD-058, and pin every direct dependency exactly. Install by hand from the official package list: `@prisma/orm-postgres`, `@prisma/orm-framework`, `@prisma/orm-family-sql`, `@prisma/orm-target-postgres`, `@prisma/orm-toolchain`, `pg`, `@types/pg`, `temporal-polyfill`, and `prisma` as a dev dependency. Do not run `prisma orm init`; it rewrites `tsconfig.json`, adds starter models and files outside this scope. Then emit a contract that has only the `// use prisma-8` line and a `capabilities` block. Prisma does not document this case. If it fails, stop and consult the owner; do not add a dummy model or switch to Prisma 7.
2. **Place the Prisma files.** Keep contract sources in `apps/backend/prisma/`, read through a glob so that features can add files. Add `apps/backend/prisma.config.ts` with `parent: false` and no database connection, because `contract emit` does not need one. Emit into `apps/backend/src/platform/database/generated/` and add a `contract:emit` package script. Enable `resolveJsonModule` so that `nest build` copies `contract.json` to `dist/`, and prove the JSON import in Vitest and in the built process.
3. **Apply the approved exemption.** Exclude only that generated directory in [eslint.config.mjs](../../../../eslint.config.mjs) and [.prettierignore](../../../../.prettierignore). Extend [lint-rules.e2e-spec.ts](../../../../apps/backend/test/lint-rules.e2e-spec.ts) to prove that this directory is ignored and that other files or directories named `generated` are still checked. Commit both generated files.
4. **Add Compose.** Root `compose.yaml` has two services, `postgres-dev` and `postgres-test`, on one exactly pinned PostgreSQL 18 image. Each has a `pg_isready` health check and its own port on `127.0.0.1`. Development uses a named volume; the test service uses `tmpfs`. The PostgreSQL 18 image keeps its data under `/var/lib/postgresql`, so mount there. The development password comes from an untracked root `.env`, with a tracked root `.env.example`. Use the optional form `${POSTGRES_DEV_PASSWORD:-}`: the required form stops every Compose command, including starting only the test service, and the image itself refuses an empty password. The test service uses fixed test-only values. Document start, stop and readiness, with no destructive reset instructions.
5. **Validate `DATABASE_URL`** in [runtime configuration](../../../../apps/backend/src/platform/config/runtime-config.validation.ts). It is required and has no default. Accept `postgres:` or `postgresql:` with a host and one database name, and, when present, a port from 1 to 65535 without leading zeros. The only query parameters are `sslmode`, `sslrootcert`, `sslcert`, `sslkey` and `application_name`, each at most once; everything else is refused. Check the raw path, which must be exactly one segment, before `URL` normalizes it. Refuse control characters (C0, DEL and C1), raw or decoded, and a `%` escape that cannot be decoded anywhere in the URL. Valid IPv6 literals are accepted and connect. Before the client gets the URL, state port 5432 when it is omitted, and write the `sslmode` values `prefer`, `require` and `verify-ca` as `verify-full`. Reject whitespace, an empty port (`host:/db`) and a `#` fragment; an unencoded `#` in a password silently cuts the URL short. Absent, empty and malformed values share the reason `must be a PostgreSQL connection URL`. Preserve app-local optional file loading and process priority.
6. **Build the module.** Under TD-004, create `database.module.ts` and `database.service.ts` with `nest generate module` and `nest generate service`, not by hand. Inspect the options first and record the exact commands. Write `database-connection.error.ts` by hand; it is a plain error class, not a Nest building block. Create one `pg` pool and pass it to Prisma as `pg`, because Prisma's `poolOptions` take no query limit. Fix its connection timeout at 5000 ms and its idle timeout at 30000 ms, with no new setting; the connection timeout applies to every new connection, not only startup. Log idle connection errors with a fixed message, since Prisma listens only once it uses the pool. Never read a password file: a small local `Client` subclass turns an absent password into an empty one, and `PGPASSWORD` still applies. Send the client's `warn` and `error` log events to the Nest logger with fixed messages, and drop `info`; without a `log` option Prisma prints to the console.
7. **Fail before listening.** `ping()` runs `SELECT 1` through the pool with a 5000 ms `query_timeout`, separate from the connection timeout; business queries have no limit. Shutdown closes the client and then ends the pool, once for any number of calls. A `ping()` failure during initialization throws `DatabaseConnectionError`, which carries no driver error or cause. [startupFailureMessage](../../../../apps/backend/src/platform/bootstrap/startup-failure-message.ts) recognizes it in either phase and prints `Startup failed: unable to connect to the database (DATABASE_URL).` Add the `app.init()` step to `startHttpServer`. The existing `app.close()` cleanup in [runStartupSafely](../../../../apps/backend/src/platform/bootstrap/run-startup-safely.ts) then closes the client. A failed startup must also end promptly: `pg` can leave a socket open, for example when the server asks for a password the URL lacks, so [runIfMainModule](../../../../apps/backend/src/platform/bootstrap/run-if-main-module.ts) ends a failed run that is still alive after about one second. Importing `bootstrap()` stays free of side effects.
8. **Retrofit the tests** listed in [Current codebase impact](#current-codebase-impact) with one shared module. `test/test-database.ts` exports the fixed `postgres-test` URL, and every suite and `launch()` set it as `DATABASE_URL` explicitly, so an inherited value is never used. There is no override.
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
| Test isolation | Two Compose services; fixed test-only credentials; `TEST_DATABASE_URL` override with a loopback and `_test` guard. **The override and guard are superseded in round 2 by the row "No test database override"**; the services and credentials stand | Debater-agreed with Neon, 2026-12-26; within TD-070, not an owner approval |
| Lifecycle and failure path | Ping in `OnModuleInit`; close in `OnApplicationShutdown`; typed error; `app.init()` before bind; 5000 ms connection timeout | Debater-agreed with Neon, 2026-12-26; within TD-060/TD-070/TD-072, not an owner approval |
| `DATABASE_URL` form and messages | Rules in step 5 and the fixed lines in steps 5 and 7. `host` and `port` query parameters and control characters in the decoded user, password, host and database name are refused (item 10 below adds query names and values). **The separate `host` and `port` refusal is superseded in round 2 by the row "Query parameter allowlist"** | Debater-agreed with Neon, 2026-12-26; within TD-060/TD-070, not an owner approval. The refusals: review finding by Astra, reproduced by the coordinator, 2026-12-26 |
| `esbuild` install script (Q3) | `allowBuilds` records `esbuild: false`; the script stays blocked | Coordinator decision, 2026-12-26: the install script stays blocked, so nothing new is allowed to run. Reported to the owner; not an owner approval. |
| Omitted port (review item 8) | The client gets port 5432 when the URL omits it, so `PGPORT` is never read; `runStartupSafely` needs no cleanup timeout | Review by Neon and Astra, reproduced by the coordinator where noted, 2026-12-26; not an owner approval |
| SSL aliases (review item 9) | `prefer`, `require` and `verify-ca` are passed as `verify-full`; other values are untouched and warnings are not suppressed globally. `uselibpqcompat` is refused since round 2 | Review by Neon and Astra, reproduced by the coordinator where noted, 2026-12-26; not an owner approval |
| Control characters and bad escapes in query (review item 10) | Control characters are refused in decoded query names and values, and a `%` escape that cannot be decoded is refused anywhere in the URL | Review by Neon and Astra, reproduced by the coordinator where noted, 2026-12-26; not an owner approval. The escape refusal: coordinator decision, 2026-12-26, which both reviewers called reasonable; it replaces the implementer's rewriting of a stray `%` |
| Test guard (review item 11) | Refuses any query string and `#`; keeps the single-segment `*_test` name checks. **Superseded in round 2 by the row "No test database override"**: the guard was removed with the override it checked | Review by Neon and Astra, reproduced by the coordinator where noted, 2026-12-26; not an owner approval |
| IPv6 literals (review item 12) | Still accepted by validation; documented as not connecting with Prisma 8.0.1; removed from the test guard; Prisma's parser pin is not overridden. **Superseded in round 3 by the row "Pool owned by `DatabaseService`"**: the pool's parser connects to IPv6 literals | Review by Neon and Astra, reproduced by the coordinator where noted, 2026-12-26; not an owner approval |
| Query parameter allowlist (round 2) | Only `sslmode`, `sslrootcert`, `sslcert`, `sslkey` and `application_name`, each at most once; replaces the separate `host` and `port` refusal | Astra's ruling, review round 2, 2026-12-26, with the coordinator's choice to remove options instead of adding checks; not an owner approval |
| Raw path and control characters (round 2) | The raw path must be one segment; one control character definition covers C0, DEL and C1 | Review round 2 finding relayed by the coordinator, 2026-12-26; not an owner approval |
| No test database override (round 2) | `TEST_DATABASE_URL`, its guard and the guard spec are removed | Astra's ruling, review round 2, 2026-12-26, with the coordinator's choice to remove options instead of adding checks; not an owner approval |
| Prompt exit after a failed startup (round 2) | `runIfMainModule` ends a failed run after about one second; passwordless URLs stay valid; `runStartupSafely`, `reportStartupFailure` and `main.ts` are unchanged | Astra's ruling, review round 2, 2026-12-26, with the coordinator's choice to remove options instead of adding checks; not an owner approval |
| Pool owned by `DatabaseService` (round 3) | One `pg` pool given to Prisma; 5000 ms connection timeout and 30000 ms idle timeout; a 5000 ms `query_timeout` on the startup query only; fixed idle-error message; client closed and then pool ended, once | Proposed by the coordinator and agreed by Neon and Astra, 2026-12-26; not an owner approval |
| No password file (round 3) | A local `Client` subclass sets an absent password to an empty one, so `pg` never reads `PGPASSFILE` or `~/.pgpass` and prints neither of its warnings; `PGPASSWORD` still applies; `pg.defaults` and stderr are untouched | Coordinator's choice, 2026-12-26: Astra refused documenting the warning, `pg` drops the lookup in 9.0 and no approved decision promises it. Neon reviewed the implemented choice and agreed. Not an owner approval |

## Open Questions

None — all planning decisions resolved. Q1 and Q2 were answered on 2026-12-26; Q3 (pnpm blocking the `esbuild` install script, raised at implementation) was settled the same day. All three are recorded in [Decisions](#decisions). Step 1 confirmed that Prisma 8 emits a contract without models.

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

- **Production:** `package.json`, `tsconfig.json`, `app.module.ts`, `runtime-config.validation.ts`, `application-stages.ts` (`startHttpServer` only), `run-if-main-module.ts` (review round 2), `startup-failure-message.ts`, new `platform/database/`, new `prisma/` and `prisma.config.ts`. `main.ts`, `platform/http/` and `platform/logging/` need no change.
- **Unit tests:** every `validateRuntimeConfig(...)` case in `runtime-config.validation.spec.ts` needs a valid `DATABASE_URL`, because the anchored diagnostics would otherwise gain a second reason. `run-startup-safely.spec.ts` needs the same. `application-stages.spec.ts` and `main.spec.ts` mock an app without `init`.
- **E2E tests:** seven suites clear the declared settings and need the shared test database URL: `app`, `bootstrap`, `http`, `http-parsers`, `http-security-cors`, `runtime-config` and `startup`. In `startup`, that includes `launch()`, the port-3000 default case and the `pino-pretty` probe.
- **Repository:** `eslint.config.mjs`, `.prettierignore`, `lint-rules.e2e-spec.ts`, new `compose.yaml` and root `.env.example`, and the guides in step 9.
- **Frontend, contracts, product data:** not applicable; no transport contract, route or business record changes.
- **Related plan:** T009 needs its own grooming after T008 is delivered. Prisma 8 already ignores idle-connection errors, so an outage after startup should not crash the process; T009 must prove that.

### Readiness

`Status: Ready`, `Delivery: —`. The prerequisite is delivered, both owner questions are answered and the affected documents agree. Implementation, real database evidence and independent review remain future work.

## Implementation Record

- Updated: 2026-12-26.
- Entry readiness: task file and index showed `Status: Ready`, `Delivery: —` at entry; T007 is Completed and Merged on `main` (`dd9dec1`).
- Git / Delivery: `Base branch`: `main` (`cffab7d`, one unpushed grooming commit ahead of `origin/main`, known to the owner); `Branch`: `feat/T008-database`; `Delivery`: `—`. TD-073 guardrails passed before branching: `git status --porcelain` empty, `git fetch origin --prune` succeeded, `git branch -a --no-merged HEAD` empty. Submitted on 2026-12-26 at the owner's request: work commit `c0c9986` was pushed with the grooming commit `cffab7d`, and [PR #4](https://github.com/islamshalaby/Mini-library/pull/4) targets `main`. `Delivery` is now `PR Open`; the `—` above is the value during implementation.
- Progress: all nine steps delivered, the review round 1 and 2 findings fixed and the two findings left open after round 2 resolved in round 3. Neon and Astra both passed the final state. History: the task was `Blocked` on Q3 during step 1 and resumed on the same branch after the coordinator decision of 2026-12-26. Exact pins, warnings, image digest and generator commands are in the [setup record](../../setup/backend-scaffold.md#database-connectivity--t008). `pnpm add` and `pnpm install` were run with `--store-dir node_modules/.pnpm-store`, the store the existing `node_modules` is linked from; `pnpm add` without it stopped with `ERR_PNPM_UNEXPECTED_STORE`.
- Changed paths:
  - Database: [module](../../../../apps/backend/src/platform/database/database.module.ts), [`DatabaseService`](../../../../apps/backend/src/platform/database/database.service.ts), [`DatabaseConnectionError`](../../../../apps/backend/src/platform/database/database-connection.error.ts), [`clientDatabaseUrl`](../../../../apps/backend/src/platform/database/client-database-url.ts) with [its spec](../../../../apps/backend/src/platform/database/client-database-url.spec.ts), [generated contract](../../../../apps/backend/src/platform/database/generated/contract.json) and types, [contract source](../../../../apps/backend/prisma/contract.prisma), [Prisma config](../../../../apps/backend/prisma.config.ts).
  - Wiring: [`AppModule`](../../../../apps/backend/src/app.module.ts), [`startHttpServer`](../../../../apps/backend/src/platform/bootstrap/application-stages.ts), [`startupFailureMessage`](../../../../apps/backend/src/platform/bootstrap/startup-failure-message.ts), [`runIfMainModule`](../../../../apps/backend/src/platform/bootstrap/run-if-main-module.ts), [`DATABASE_URL` validation](../../../../apps/backend/src/platform/config/runtime-config.validation.ts).
  - Project: [backend manifest](../../../../apps/backend/package.json), [lockfile](../../../../pnpm-lock.yaml), [`pnpm-workspace.yaml`](../../../../pnpm-workspace.yaml) (only the Q3 entry), [`tsconfig.json`](../../../../apps/backend/tsconfig.json), [`nest-cli.json`](../../../../apps/backend/nest-cli.json), [ESLint](../../../../eslint.config.mjs), [Prettier ignore](../../../../.prettierignore), [`compose.yaml`](../../../../compose.yaml), [root `.env.example`](../../../../.env.example).
  - Tests: new [service spec](../../../../apps/backend/src/platform/database/database.service.spec.ts), [database E2E](../../../../apps/backend/test/database.e2e-spec.ts), [test database URL](../../../../apps/backend/test/test-database.ts), [built database startup E2E](../../../../apps/backend/test/database-startup.e2e-spec.ts) and the [built-app launcher](../../../../apps/backend/test/built-app.ts) it shares with the startup spec (round 3; the launcher moved out of that spec, which would have passed 500 lines, and its test names and assertions are unchanged); additions in the validation, entrypoint guard, bootstrap stage, failure message, lint-rules, startup, bootstrap and runtime-config specs; `DATABASE_URL` or `init` fixtures in the other existing suites. Every case that existed before T008 keeps its assertions and expected results. Two waiting limits in the startup spec are longer: the `listening` helper waits up to 4 seconds (it was 100 attempts, 25 ms apart), and the `LOG_LEVEL` case allows 4 seconds to exit instead of 3. Round 3 replaced assertions of the T008 service spec that described the old design: the `url` and `poolOptions` arguments are now the `pg` argument and the pool's options, the ping through `client.raw.sql` is now a pool query with its limit, and "close on shutdown" is now "close, then end the pool".
- Acceptance evidence:
  - Separate loopback services and isolation: `compose.yaml`; `docker compose config --quiet` and `up -d --wait postgres-test` passed without a root `.env`; `test/test-database.ts` holds the one fixed `postgres-test` URL with no override, and every suite and `launch()` set it as `DATABASE_URL` explicitly, so an inherited value is never used. `postgres-dev` checked under `-p minilib-devcheck` with a throwaway password (healthy, server 18.7, data under `/var/lib/postgresql`, refused without a password, then removed with its volume).
  - One service and client, closed late: service spec (one pool and one client over it; client closed then pool ended, once, also after a failed ping or a failed close); database E2E (same instance for a consumer of `DatabaseModule`; a request in flight at shutdown still queries and returns 200, later queries reject).
  - Required URL and fail before listen: validation spec; startup E2E (missing, empty, malformed and `#`-truncated values; unreachable in test and development mode; refused password; unusable `PGPORT`; an `sslmode` alias; a missing password, ending within four seconds; exact whole output, exit 1); built database startup E2E (a server silent after login ends startup after the 5-second query limit; a password file that others can read, or with a wrong or right password, is not read); entrypoint guard spec (only a failed run schedules the unreferenced exit); bootstrap E2E (`listen` not called).
  - `HOST/PORT` only for bind failures: existing occupied-port and invalid-host cases pass unchanged; failure message spec covers the database error in both phases.
  - No models or tables: `contract.prisma` holds only capabilities; database E2E and `psql` after the suites report 0 user tables and no `prisma` schema.
  - Contract committed-ready, reproducible, shipped, narrowly exempt: second `contract:emit` leaves both checksums unchanged; database E2E compares `dist/` with the sources; lint-rules spec ignores only that directory.
  - Suites and guides: results below; guides updated.
- Development method: TD-062 order, steps 1 to 9. TD-061 Red then Green:
  - Exemption: lint-rules spec 3 failed, 59 passed (and `pnpm lint`, `pnpm format:check` failed on the generated files) then 62 passed.
  - `DATABASE_URL`: validation spec 36 failed, 108 passed then 144 passed.
  - Service construction and logging: 2 failed then 2 passed. Ping and init failure: 3 failed, 2 passed then 5 passed. Shutdown close: 2 failed, 5 passed then 7 passed.
  - Failure message: 2 failed, 3 passed then 5 passed. `init` before bind: 2 failed, 3 passed then 292 unit tests passed. Undecodable escape in the host, found by a built-process probe (startup printed the generic initialization line): 3 failed, 144 passed then 147 passed.
  - Review round 1. Item 1: validation 13 failed, 147 passed then 160 passed; built process exit 13 instead of 1, then 30 passed. Items 4 and 6: guard 16 failed, 15 passed then 31 passed. Items 8 to 10: units 14 failed, 177 passed then 332 passed; built process 2 failed (exit 13; two driver warnings) then 32 passed. Items 11 and 12: guard 6 failed, 30 passed then 36 passed. Stray `%`: unit 1 failed and built process 1 failed, then 333 units and 33 startup tests passed. Refusing bad escapes instead of rewriting them: validation 3 failed, 167 passed and built process 1 failed, then 196 config and database units and 33 startup tests passed; 337 units in total. Items 3, 5, 7 and 13 change no application behaviour.
  - Review round 2. Items 1, 2 and 4: 19 failed, 179 passed in the config and entrypoint units, then 351 units passed; the built passwordless case was still running after 4 seconds, then 34 startup tests passed. Item 3 removes code and its 36 guard tests.
  - Review round 3, built process first: 4 of 4 failed (the silent server left startup running; each password file added a driver warning, or, with the right password, was read and the app listened). Then per item in the service spec. Pool: 3 failed, 6 passed then 9 passed (the idle test failed here only for lack of a pool). Idle errors, pool without a listener: 1 failed with the unhandled `SENTINEL_IDLE`, then 9 passed. Ping limit: 2 failed, 7 passed then 9 passed. Shutdown: 4 failed, 7 passed then 11 passed. Password lookup: 1 failed (password `null`), 13 passed then 14 passed. The first two unit Red commands ran nothing (a shell quoting mistake), so the pool and idle-error Reds were taken afterwards by putting the earlier service versions back. The `database.e2e-spec.ts` move to `database.client.query` started Green.
  - Test database guard (removed in review round 2): 11 failed, 4 passed then 15 passed. Shipped declaration: database E2E 1 failed, 5 passed then 6 passed.
  - Coverage that started Green: real-database specs, built-process failure cases, the never-listens case and `DATABASE_URL` file/process precedence. Two temporary mutations confirmed they detect the faults: closing in `onModuleDestroy` turned the in-flight request into 500, and removing `app.init()` let `listen` be called. Both were reverted.
  - Bounded enablement: package installation, the step 1 throwaway probe (question: can Prisma 8 emit without models; exit: one reproducible emit), contract emission and Nest generation.
  - Two expectations in newly written tests were corrected before Green: Nest's logger passes `(message, stack, context)` for errors, and `tsc` re-indents `contract.json`, so its data is compared.
- Validation/reviews: from the repository root on 2026-12-26 after review round 3, all exit 0: `docker compose config --quiet`, `docker compose up -d --wait postgres-test`, `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test` (16 files, 357 tests), `pnpm backend:test:e2e` (11 files, 197 tests), `pnpm --filter backend contract:emit` (no change) and `pnpm install --frozen-lockfile`. In round 1 one gate run showed `contract:emit` changing both generated files: `prettier --write src/platform` had been run from `apps/backend`, which does not read the root `.prettierignore` and had reformatted them; the emit restored its own output and all gates were rerun. In round 3 the first `pnpm install --frozen-lockfile` was run without `--store-dir`: pnpm warned of an unexpected store location, exited 0 and rebuilt `node_modules` from its default user store, downloading 615 packages into it. It was rebuilt offline from `node_modules/.pnpm-store` with `--store-dir`, nothing downloaded, and the other gates were rerun on it; the lockfile and `pnpm-workspace.yaml` did not change. Final review of that state: Neon PASS and Astra PASS, below. Not verified: behaviour after a database outage is left to T009; the `.env` copy steps in the guides were not executed with real files, because no `.env` was to be created in the repository.
  - Review round 1, relayed by the coordinator, all fixed:
    1. Astra: `host`/`port` query parameters and `%00` hosts ended startup with exit 13 (reproduced by the coordinator).
    2. PostgreSQL image not the latest under TD-058: now `18.7-alpine3.25` by digest; `postgres-test` recreated, `postgres-dev` rechecked, the 18.6 image left in place.
    3. TD-048: registrations are named before the `imports` arrays in the runtime-config spec.
    4. A `password` query parameter could keep the right password in the wrong-password test.
    5. TDR index sentence.
    6. Neon: `%00` in the database name passed the test guard and reached another database (reproduced by the coordinator). The same held for `%00` in query values, found while fixing it.
    7. Neon: the backend guide overstated `%` checking.
    8. to 12. Neon and Astra: inherited `PGPORT`, `sslmode` alias warnings, control characters in query values, the simpler test guard and IPv6 literals; recorded in [Decisions](#decisions).
    13. Neon and Astra: four-second deadlines for the `listening` helper and the `LOG_LEVEL` exit check.
  - Found by probing 130 hostile inputs on the built process: a stray `%` in the query beside an IPv6 host printed the generic initialization line and Nest log lines. The implementer first rewrote such a `%` as `%25` in `clientDatabaseUrl`; the coordinator replaced that decision with refusal at validation, so the whole URL follows one rule and the client URL function only states the port and maps the SSL aliases.
  - Review round 2: Neon passed; Astra required changes, relayed by the coordinator and all fixed:
    1. `ssl=false` and `ssl=<text>` crashed inside `pg` against a TLS server (reproduced by the coordinator): query parameters are now an allowlist.
    2. `URL` normalized `/%zz/../library_test` before the path was checked: the raw path is checked and control characters include C1.
    3. `TEST_DATABASE_URL` allowed another bypass through PostgreSQL's 63-byte name truncation: the override and its guard are removed.
    4. A missing password kept the process alive for about 60 seconds (reproduced by the coordinator): `runIfMainModule` ends it.
  - Not changed, by the coordinator's decision: the `PGPORT` test keeps `127.0.0.2`.
  - Replay on the built process after round 2, 209 inputs including a TLS-accepting fake server: 19 listen, 118 print the connection line, 71 the configuration line; no stack trace, and at most 1031 ms from the line to exit. A silent server ends after the 5-second connection timeout. One exception, from a local file rather than the URL: with no password and a group-readable `.pgpass`, the driver warns about that file before the line.
  - Re-review of the four round 2 changes: Neon PASS and Astra PASS, no new findings, relayed by the coordinator, 2026-12-26.
  - Review round 3, the two findings left open, ruled on by the coordinator and fixed: a server silent after login left startup waiting, and a password file made the driver print a warning. See the two round 3 rows in [Decisions](#decisions). An IPv6 literal now connects: the built app listened through a server bound only to `::1` in front of `postgres-test` (checked once, no permanent test).
  - Replay on the built process after round 3, 216 inputs: the 209 of round 2, four with a server silent after login and three more password files. 19 listen, 126 print the connection line, 71 the configuration line; no stack trace, no driver warning, at most 1028 ms from the line to exit and 5707 ms for a whole failed run. Compared input by input with round 2, the only changed verdict is the group-readable `.pgpass` case, which now prints only the fixed line.
  - Final review of the state after round 3, 2026-12-26: Neon PASS, no findings, and agrees with not reading a password file. The coordinator reran every gate with the results above and ran 33 cases on the built process, all as expected. Astra's first run stopped at its usage limit after its probes and before a judgment. It was resumed the same day on an identical copy (only this record differed) and gave its judgment from those probes: PASS for T008 as a whole, no required changes. Astra did not rerun the full suites or use a real database; the coordinator did.
  - Astra's three non-blocking observations:
    1. The unusable-`PGPORT` startup case expects nothing to listen on `127.0.0.2:5432`; a local PostgreSQL bound to every address would receive that connection. Kept, as decided after round 2.
    2. This record did not mention the two longer waiting limits. Corrected above.
    3. The pool and idle-error unit Reds were taken after the code by restoring earlier versions, so they show that the tests detect the fault, not that they came first. Already disclosed above; no change.
- Documentation: backend and root READMEs, both `.env.example` files and the setup record; factual status updates in the task index, Engineering README, backend architecture, TDR-005, TDR-020 and the TDR index. The TD-070 register row and TDR-002 now say that T008 implemented the decision. PRDs and the ERD need no change: no product rule or business schema changed.
- Blockers: none.
- Result: task and index moved automatically to `Status: Completed` (`Delivery: —`) under TD-063 on 2026-12-26, after the acceptance criteria, required checks, documentation and independent review passed. Nothing was committed, pushed or opened as a PR; `submit-task` is a separate, explicit request.
