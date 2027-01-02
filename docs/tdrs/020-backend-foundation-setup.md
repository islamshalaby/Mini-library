# Backend Foundation Setup

Document: TDR-020.

Approved: 2026-11-29.

Related decisions: TD-059 and TD-060; existing TD-004, TD-012, TD-033, TD-038, TD-041 through TD-043, TD-048 through TD-051, and TD-058 remain binding.

## Approved First Phase

Establish a runnable backend: pnpm workspace configuration, an officially generated NestJS application in `apps/backend/`, strict TypeScript, development/build/start commands, unit and HTTP end-to-end tests, and validated runtime configuration.

Use the Express HTTP adapter and ESM. The owner approved these choices on 2026-11-29 after the alternatives were explained. Verify the selected releases' build/test compatibility before generating/installing the application.

The workspace/contract-package architecture remains approved. Defer creating `packages/contracts/` until the first actual public transport contract requires it. Do not create a placeholder package or frontend application for this phase.

Database connectivity/schema/migrations, Pino integration, security integrations/policies, caching, mail, authentication, and library operations belong to subsequent work. Their existing requirements and approved tools remain in force. This foundation is a local development baseline, not evidence of deployment readiness.

## Runtime Configuration

Use `@nestjs/config` with Zod in a backend-owned `RuntimeConfigModule`, under `apps/backend/src/platform/config/`. Environment schemas stay private to the backend; they are not public transport contracts.

| Setting | Missing value | Accepted explicit values |
| --- | --- | --- |
| `PORT` | `3000` | Canonical decimal form `^[1-9][0-9]*$`, fully matched, from 1 through 65535; leading zeros rejected (clarified by owner 2026-12-01) |
| `HOST` | `127.0.0.1` | A nonempty host binding value; actual binding must succeed |
| `NODE_ENV` | `development` | `development`, `test`, or `production` |
| `LOG_LEVEL` — implemented by T005 (2026-12-04) | `info` | Supported Pino levels, validated by Zod; explicit invalid/empty rejected safely (TD-067) |
| `CORS_ORIGINS` — implemented by T007 (2026-12-21), removed by TD-085 in T026 (2027-01-02); kept as history | Empty allowlist (`[]`) | Comma-separated exact `http`/`https` origins (`scheme://host[:port]`); explicit empty `CORS_ORIGINS=` rejected (TD-060); trim spaces around commas, normalize to `URL.origin`, deduplicate; no wildcards/paths/trailing slashes/query/fragment/userinfo/empty segments; fixed safe value-free diagnostic; credentials later with sessions (TD-069, refined 2026-12-21) |
| `BODY_LIMIT` — implemented by T006 (2026-12-07) | `100kb` | Fully matched canonical positive integer + lowercase `kb` or `mb`, without leading zeros/signs/fractions/spaces/uppercase; inclusive upper ceiling of 5 MiB (1 kb = 1024 bytes; 1 mb = 1024 kb, body-parser/`bytes` semantics). Accept `5mb`/`5120kb`; reject `5121kb`/`6mb` and anything larger. Invalid/empty/above-limit settings fail before listening with a fixed safe diagnostic naming `BODY_LIMIT`, never its supplied value (TD-060/TD-069) |
| `DATABASE_URL` — implemented by T008 (2026-12-26) | None; required secret | PostgreSQL connection URL with a host and database name ([T008](../Engineering/Tasks/backend/T008-database.md) lists the exact form); never print URL/credentials; unreachable DB fails startup before listening (TD-070) |

Load the optional `.env` in `apps/backend/`. Process environment variables take priority over file values. Resolve the file location consistently from documented workspace and application commands. Do not require an `.env` file when process variables/defaults suffice.

Apply defaults only when a setting is absent. Reject an explicitly empty/invalid value instead of silently replacing it. Validate the declared application settings without rejecting unrelated operating-system environment variables. Do not use broad coercion that accepts malformed port strings, fractions, or out-of-range values.

Reject invalid configuration before opening the HTTP listener. Report failing setting names and safe validation reasons without dumping input values, the environment, or file contents. A binding failure must also fail startup; schema validation does not guarantee a host/port is available.

The loopback default supports local development. A different binding can be configured explicitly; deployment/network policy remains outside this phase. Historical first-phase scope excluded database/mail credentials. TD-070 now approves only DATABASE_URL for T008; mail/deployment settings remain excluded. Each owning continuation task updated the environment example and setup guide when it was implemented; every row above is a current setting, except `CORS_ORIGINS`, which T026 removed.

## Module and Bootstrap Boundaries

- Generate application/modules with the official Nest CLI under TD-004.
- AppModule imports `RuntimeConfigModule` by name. The integration module also imports named references only, under TD-048.
- Define library registration outside imports arrays, in a separate named registration file. Keep validation schema/function separate from composition when useful.
- Historical T002 design put imperative startup/lifecycle wiring in main; historical TD-066 (delivered by Completed T004) moved that imperative `bootstrap()` into `apps/backend/src/platform/bootstrap/bootstrap.ts` leaving `main.ts` as an import/invocation. Current rule **TD-072** (owner answer, 2026-12-03 conversation, superseding TD-066's entry/bootstrap structure; delivered by T010): `apps/backend/src/main.ts` defines and exports the concise `bootstrap()` composing named startup-stage functions inside an isolated safe startup boundary (`runStartupSafely`), guarded for direct execution so tests can import `bootstrap` without side effects. Tested `apps/backend/src/platform/bootstrap/` owns cohesive stage functions (`createApplication`, reusable `configureApplication` for runtime and E2E tests, `startHttpServer`, `activateStartupLogger`), safe failure/boundary plumbing, direct-entrypoint detection, and meaningful JSDoc; configuration still comes through the provider, not duplicated defaults/raw environment reads.
- Global enhancers are registered as APP_PIPE/APP_FILTER/APP_INTERCEPTOR/APP_GUARD providers in owning modules, not app.useGlobal* in main. Once LoggingModule exists, use the official nestjs-pino bufferLogs + app.useLogger(app.get(Logger)) pattern. TD-060 safety remains unchanged: no values in diagnostics, invalid settings fail before listen, bind failure fails startup. Preserve safe handling of module evaluation, initialization and cleanup failures.
- TD-064 mandates Nest-first tools and types; no-equivalent platform APIs/types may appear only in platform/http, never feature modules. Use Nest lifecycle hooks and enableShutdownHooks for resource shutdown.
- Do not create empty identity/catalog/circulation layer trees. TD-050/TD-051 continue to define where real feature work will belong.

## Tooling and Verification

Follow [TD-061](010-testing-strategy.md#approved-development-method--td-061), approved on 2026-11-30. T001 permits approved-scope official generation and minimum test enablement followed by actual build/start/DI/smoke checks. T002's authored defaults, validation, precedence, and failure-before-listening are test-first. [TD-062](005-clean-architecture-and-code-standards.md#task-specific-construction-order--td-062) reuses the already-approved task-specific sequences; no new universal build direction or runtime value is selected.

Use the selected Vitest, `@nestjs/testing`, and Supertest tools. Verify NestJS dependency injection/decorator metadata and ESM resolution in actual tests and in the built application. A successful TypeScript compile alone is insufficient.

At implementation, verify latest stable compatible releases from official sources, pin direct dependencies/runtime/package manager, retain one workspace lockfile, and record versions, engines/peers, generator command/options, and check results under TDR-019. This planning approval selects no unverified release number.

Use the generator's standard application layout with tests. Inspect version-specific flags before execution. Skip nested Git initialization and automatic installation until workspace dependencies/pins are reviewed. Decline optional monitoring setup and automatic agent-skill installation; preserve existing project instructions. Historical T001 policy: do not add an unapproved linter/formatter merely because a generator offers it. TD-065 now supersedes that exclusion for the explicitly approved T003 ESLint flat config/typescript-eslint/Prettier scope; it does not authorize other optional tools. Required compiler/test integration dependencies must be recorded with their purpose.

Meaningful verification covers reproducible installation, strict type checking, build, isolated unit tests, HTTP boot/DI tests, built-process startup, default/custom runtime settings, precedence, invalid settings, and safe failure output. No database is needed for the delivered T001/T002 checks. From T008 onward, development startup requires Compose PostgreSQL with the development DATABASE_URL; startup tests/E2E use only the isolated test DATABASE_URL because database startup is fail-fast.

## Planning Versus Implementation

The owner requested a basic foundation and approved the technical choices in this conversation on 2026-11-29. This document synchronizes those decisions during planning. No application, package installation, runtime upgrade, or executable configuration was created by writing it.

The two focused plans are [T001](../Engineering/Tasks/backend/T001-backend-workspace-scaffold.md) and [T002](../Engineering/Tasks/backend/T002-backend-runtime-configuration.md). Both were recorded Ready when their planning was approved on 2026-11-29; that historical label is not delivery evidence. Historically, grooming on 2026-11-30 (Africa/Cairo) retained T001 as Ready and recorded T002 as Blocked solely because T001 had to be implemented first and no project backend existed yet. All approved scope/settings/order choices remain settled. Under [TD-063](021-task-lifecycle-and-completion.md), current Ready requires resolved planning and delivered prerequisites permitting initial implementation, not completed implementation. Skill evaluation manifests/source were fixtures, not the project application; release verification was then deferred to implementation.

Current delivery (2026-12-01): T001 is Completed and delivered; the [setup record](../Engineering/setup/backend-scaffold.md) records actual generation, installation, versions and verification. T002's configuration is implemented; its lifecycle status and review evidence are recorded in [the task](../Engineering/Tasks/backend/T002-backend-runtime-configuration.md). This does not claim T002 is Completed or that later integrations are delivered.

## Approved Foundation Continuation — 2026-12-01

Source for TD-064–TD-071 and resolution of TD-029: owner answer, 2026-12-01 conversation. The owner requested completion of scaffolding before business logic. This is planning only; no source, test, dependency, database or setting implementation is created here. T001/T002 are Completed; T004 is the new linked task for the subsequently reported bootstrap-structure problem under TD-063, not a reopening of T002.

Under TD-062 the current approved construction order (updated by owner answer, 2026-12-03 conversation) is [T003 lint/format](../Engineering/Tasks/backend/T003-lint-format.md) (Completed) → [T004 bootstrap cleanup](../Engineering/Tasks/backend/T004-bootstrap-cleanup.md) (Completed) → [T010 bootstrap stage composition](../Engineering/Tasks/backend/T010-bootstrap-stage-composition.md) (Completed) → [T005 logging](../Engineering/Tasks/backend/T005-logging.md) (Completed) → [T006 HTTP](../Engineering/Tasks/backend/T006-http-foundation.md) (Completed) → [T007 headers/CORS](../Engineering/Tasks/backend/T007-security-cors.md) (Completed) → [T008 database](../Engineering/Tasks/backend/T008-database.md) (Completed) → [T009 health](../Engineering/Tasks/backend/T009-health.md). Enforce conventions before new platform work, establish clean stage-composed bootstrap and reusable `configureApplication(app)` before logger/HTTP/security wiring, establish correlation/errors before security and database failure paths, then probe delivered connectivity. T003, T004, T010, T005 (Merged, PR #1), and T006 (Merged, PR #2, 2026-12-08) are Completed; T007 (Merged, PR #3, 2026-12-26) is also Completed; T008 was groomed on 2026-12-26 with owner-approved Prisma 8, implemented the same day and is Completed (Merged, PR #4); T009 was groomed and implemented on 2026-12-28 and is Completed (Merged, PR #5).

- TD-065 (delivered by T003): ESLint flat config/typescript-eslint/Prettier, workspace lint/format scripts, max-lines 500 and restricted Express imports; no unapproved exemptions. The owner approved one on 2026-12-26 for the generated Prisma directory, implemented by T008.
- TD-066 (historical — delivered by T004; entry/bootstrap structure superseded by TD-072 on 2026-12-03): removed AppController/AppService/Hello World and greeting-only tests while retaining real startup/config/DI coverage, and initially moved `bootstrap()` out of `main.ts`.
- TD-072 (delivered by T010): return a concise exported `bootstrap()` to `apps/backend/src/main.ts` composed strictly of cohesive named stage functions from tested `apps/backend/src/platform/bootstrap/` inside an isolated safe startup boundary (`runStartupSafely`), guarded for direct execution so tests import `bootstrap` without side effects, with reusable `configureApplication(app)` for runtime and E2E tests. Preserves APP_* enhancer ownership, official nestjs-pino attachment for T005, and unchanged TD-060 safety.
- TD-067: nestjs-pino LoggingModule, pino-pretty development/JSON otherwise, LOG_LEVEL default info, valid UUID X-Request-Id reused or generated and echoed, redaction of authorization/cookie/password/token fields as [Redacted].
- TD-068: global api prefix + Nest URI v1 (`/api/v1/...`), Zod through built-in StandardSchemaValidationPipe as APP_PIPE, and RFC 9457 APP_FILTER. Errors use application/problem+json with type/title/status/detail/instance and requestId/errors extensions; never expose internal 5xx details/stacks. Schemas attach via Nest Body/Query/Param decorators. No public business/demo routes or contracts package are introduced. Refined 2026-12-07 (owner answers): `defaultVersion: '1'`, hybrid `type`, `instance` = `urn:uuid:<requestId>`, capped fixed-message `errors`, fixed per-status detail with `ProblemDetailsException` opt-in, and correlated 404 Problem Details for every unmatched route via an HttpModule root fallback (see [TDR-012](012-input-validation.md)). Refined 2026-12-28 (owner answer, T009 grooming): every 503 has the fixed `detail` "The service is temporarily unavailable. Please try again later."; every other 5xx keeps "An unexpected internal error occurred." Implemented by T009 on 2026-12-28.
- TD-029/TD-069 (the CORS part is superseded by TD-085 and was removed from the code by [T026](../Engineering/Tasks/backend/T026-remove-cors-setting.md)): Nest `useSecurityHeaders()` (full Helmet-8-compatible defaults, no Helmet), `enableCors(...)` with validated `CORS_ORIGINS` (2026-12-21 refinement: comma-separated exact `http`/`https` origins, explicit-empty rejection, absent-only `[]` default; `origin: false` when empty and exact-match `Set` callback with `credentials: false`, explicit `allowedHeaders`, and `exposedHeaders: ['x-request-id']` when non-empty; wired after `HTTP_LOGGING_MIDDLEWARE` and `useSecurityHeaders()` and before body parsers), and `useBodyParser` for json/urlencoded `BODY_LIMIT` (urlencoded `extended: true`, registered after LoggingModule's single pino-http middleware per the 2026-12-07 TD-067/TD-069 refinement); oversize maps to correlated 413 Problem Details. Frontend HTML headers and session credentials remain separate.
- TD-070: repo Docker Compose PostgreSQL, separate dev and isolated test databases, Prisma DatabaseModule/shared client with lifecycle hooks, multi-file location apps/backend/prisma but no business models/tables/migrations. DATABASE_URL is required secret/no default; unreachable database fails startup before listen with safe diagnostics. No dev-data reset. Refined 2026-12-26 (owner answer): build on Prisma 8 as recorded in [TDR-002](002-database-and-schema.md#selected-prisma-release--2026-12-26); reverify exact releases at implementation under TD-058.
- TD-071: @nestjs/terminus HealthModule exposes `/health/live` (process up) and `/health/ready` (shared database ping, 503 when unready). Exclude both from global prefix and use version-neutral routes; suppress internal details, retaining safe Problem Details for failures. A post-start DB outage affects readiness, not process liveness; initial outage still prevents startup. Refined 2026-12-28 (owner answer, T009 grooming): both routes return exactly `{"status":"ok"}` with 200, and the readiness check gives up after a constant 3000 ms. Implemented by T009 on 2026-12-28.

PRDs and their register were checked: no updates required because these infrastructure/transport changes do not alter product rules or the approved TD-055 ERD. Runtime examples/setup evidence will be updated by each implementation task, not misrepresented as delivered here.

## Official References

Reviewed on 2026-11-29; recheck against the actual selected releases at implementation:

- [Nest CLI usage](https://docs.nestjs.com/cli/usages): standard layout, ESM/test selection, destination, skip/install/Git/optional setup flags.
- [NestJS Vitest/SWC guidance](https://docs.nestjs.com/recipes/swc#vitest): supported testing integration and compilation considerations.
- [NestJS configuration](https://docs.nestjs.com/techniques/configuration): configuration loading, process precedence, schema/custom validation, and provider access.

Framework documentation examples with inline registration do not override the project's named-only imports rule.
