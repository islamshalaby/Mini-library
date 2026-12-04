# T008 — Establish fail-fast local PostgreSQL connectivity

Created: 2026-12-01
Status: Blocked
Delivery: —

## What

### Problem

The [backend manifest](../../../../apps/backend/package.json) has no Prisma dependency and [AppModule](../../../../apps/backend/src/app.module.ts) imports only runtime configuration. Business work needs shared PostgreSQL access with predictable startup failure and isolated test infrastructure, not premature business schemas.

### Current and desired behavior

Current: backend starts without a database. Desired: repo-local Docker Compose PostgreSQL with separate development and isolated test databases, Prisma DatabaseModule/shared client/lifecycle hooks, model-free multi-file schema location, and required secret DATABASE_URL with no default. Database unavailability must fail startup before listening. From T008 onward startup/E2E require Compose PostgreSQL.

### Example

Illustrative unreachable database URL containing sentinel credentials: today it is not an application setting and startup does not check connectivity. After T008, missing/invalid DATABASE_URL or unreachable PostgreSQL prevents HTTP listening and exits unsuccessfully with safe setting/connection diagnostics, never the URL or credentials. With the isolated test database reachable, real AppModule starts and the shared client can ping; no business table or migration is created. Sources: TD-070 and owner answer, 2026-12-01 conversation.

### Scope

- Included: local Compose infrastructure, separate dev/test databases, Prisma setup/client ownership, connect/disconnect lifecycle, secret config and fail-fast tests.
- Excluded: all business models/tables/migrations/seeds, deployment/backups, ERD implementation and feature persistence repositories.

## Why

The owner approved database connectivity as a foundation prerequisite before health and business logic, explicitly choosing fail-fast rather than allowing a listening but initially disconnected server.

## How

### Architecture consultation

Owner answer, 2026-12-01 conversation approves TD-070. Planned `apps/backend/src/platform/database/` owns DatabaseModule and one shared Prisma client provider per backend process. Consumers import the module by name; all registration definitions stay outside imports arrays (TD-048). Inject ConfigService; use Nest lifecycle hooks and `enableShutdownHooks` via platform/bootstrap. Prisma types do not leak into domain/application rules. TD-064 still governs HTTP APIs; database integration is not an Express exception.

### Database impact

Classification: Required.

Infrastructure/connectivity only: create separate local development and isolated test databases through repo Compose setup and connect a shared client. Planned multi-file schema root is `apps/backend/prisma/` under TD-010; no business schema content, tables or migrations. No entity fields/keys/relationships/indexes, backfill, persisted semantics, retention, business transaction or concurrency rule changes. Existing data is not assumed disposable; never reset a developer database or use its URL in tests. TD-055 remains the approved future ERD, implemented only with features. The owner approved this design and fail-fast tradeoff; real startup/E2E now require available PostgreSQL rather than silently mocking away the dependency.

### Technical steps

Construction-order rationale under TD-062: reuse owner-approved T003 → T004 → T010 → T005 → T006 → T007 → T008 → T009. Earlier safety/logging/HTTP boundaries are ready before adding an external startup dependency; database connectivity then supplies the health readiness probe.

1. Verify latest stable Prisma/client/PostgreSQL adapter releases and compatibility with the current Node/Nest/ESM/TypeScript set under TD-058. Inspect selected Prisma's model-free client generation and multi-file configuration support. Select no versions in planning; record actual official sources/pins/peers at implementation and consult on conflicts rather than adding a dummy model or downgrading silently.
2. Plan root `compose.yaml` and narrowly scoped database initialization assets as needed for separate dev/test databases. Document start/stop/readiness commands and test-only ownership; do not introduce destructive reset instructions or shared dev/test credentials by accident. Infrastructure generation/test enablement is bounded to a reachable isolated PostgreSQL test service, not permission for business schema generation.
3. Add DATABASE_URL validation to [runtime configuration](../../../../apps/backend/src/platform/config/runtime-config.validation.ts): required secret, no default, reject absent/empty/invalid input with fixed safe reasons. Accept the selected PostgreSQL connection format, never echo the input. Preserve app-local optional file loading and process priority.
4. Use the official Nest generator for DatabaseModule, recording the command. Plan `database.module.ts` and `database.provider.ts` in platform/database, plus version-appropriate Prisma configuration and generator/datasource setup under `apps/backend/prisma/`. No business model, migration or fabricated placeholder table. Keep separate named registration references under TD-048.
5. Connect the shared provider during Nest initialization before listen; reject initialization if PostgreSQL cannot be reached. Route errors through T004's safe startup boundary, avoiding raw Prisma messages/URLs/credentials in logs. Disconnect through lifecycle hooks and enable shutdown hooks; close partial resources on failed startup. Do not construct one client per consumer/request.
6. Adapt startup/E2E fixtures to supply only the isolated Compose test URL. Keep real AppModule/DatabaseModule checks and existing TD-060 tests; isolate unit config tests without requiring database I/O. Prove unavailable DB never invokes listen, rather than merely finding a closed port after failure.
7. Update [environment example](../../../../apps/backend/.env.example), [setup record](../../setup/backend-scaffold.md) and backend guide at implementation: required secret placeholder without usable default/real credentials, dev/test setup, lifecycle, fail-fast and Compose prerequisite for startup/E2E. Record version-specific generation/check commands once verified. Keep JSDoc and all source files within 500 lines.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Database TDR](../../../tdrs/002-database-and-schema.md), [foundation](../../../tdrs/020-backend-foundation-setup.md), [technical register](../../../tdrs/decisions.md) | TD-070/TD-009/TD-010 | Updated: local separate dev/test DBs, shared Prisma lifecycle, required secret/fail-fast and explicitly no models/migrations. |
| [Architecture](../../architecture/002-backend-architecture.md), [TDR index](../../../tdrs/README.md), [Engineering](../../README.md) | Planned connectivity | Updated: module/startup ownership and new future test prerequisite; nothing marked implemented. |
| [ERD](../../database/database.md), [PRD index](../../../prds/README.md), [product register](../../../prds/decisions.md), PRD-001–005 | TD-055/product scope | No updates required: connectivity introduces no business table, constraint, financial or product-rule change. |
| [Testing](../../../tdrs/010-testing-strategy.md), [versions](../../../tdrs/019-dependency-version-policy.md), [setup record](../../setup/backend-scaffold.md) | TD-061/TD-058 | No updates required now: real PostgreSQL strategy applies, no migrations exist to apply in this infrastructure-only slice; setup records actual delivery later. |

### Verification

Planned TD-061: meaningful Red before each required-secret, shared-provider, lifecycle and fail-before-listen behavior; minimum Green/refactor/repeat. Bounded official module/client generation and fixture enablement must exit with build/DI/real connectivity evidence, never dummy models. Unit tests cover safe config/provider cleanup; real PostgreSQL integration covers ping, shared provider and shutdown. Built startup checks cover reachable DB success, missing/empty/invalid URL, controlled unreachable test DB, safe complete logs and never-listen evidence. Keep dev database untouched; isolate test outages and restore owned infrastructure without resetting external data.

Run the planned Compose check `docker compose config --quiet`, then documented `docker compose up -d --wait` for the local PostgreSQL services, followed by `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test`, `pnpm backend:test:e2e` with the isolated test DATABASE_URL supplied. Final exact Prisma generation/validation commands depend on setup-time verified release and must be recorded, not guessed here. No commands or database actions run during planning.

## Acceptance Criteria

- Repo Compose supports separate development and isolated test PostgreSQL databases; tests never target developer data.
- DatabaseModule exports one shared Prisma client, uses ConfigService and lifecycle hooks, and closes resources on shutdown/failure.
- DATABASE_URL is required without default; invalid or unreachable database fails startup before listen without revealing URL/credentials.
- Multi-file Prisma location exists without business models, tables, migrations or seeds; TD-055 remains future feature work.
- Real DB integration/startup checks pass and setup explains the new E2E prerequisite; code quality and named-module rules hold.

## Sources and Related Tasks

- [Task index](../README.md); dependency: [T007](T007-security-cors.md), undelivered. [T009](T009-health.md) consumes this provider.
- Previous-task review: [T001](T001-backend-workspace-scaffold.md)/[T002](T002-backend-runtime-configuration.md) explicitly provided a database-free first phase. This task changes future startup requirements, not their Completed evidence.
- [Lifecycle](../../../tdrs/021-task-lifecycle-and-completion.md), [code standards](../../../tdrs/005-clean-architecture-and-code-standards.md).

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Local database | Compose PostgreSQL, separate dev/test databases, shared Prisma DatabaseModule with hooks | owner answer, 2026-12-01 conversation; TD-070 |
| Schema scope | Multi-file apps/backend/prisma; no business models/tables/migrations; ERD later with features | owner answer, 2026-12-01 conversation; TD-010/TD-055/TD-070 |
| Startup | Required secret DATABASE_URL, no default; unreachable DB fails before listen safely; Compose needed for startup/E2E | owner answer, 2026-12-01 conversation; TD-070 |
| Releases/order | Verify latest stable Prisma/adapter at implementation; after T007, before T009 | owner answer, 2026-12-01 conversation; TD-058/TD-062 |

## Open Questions

None — all planning decisions resolved. Sole blocker: delivery of T007; revalidate before Ready. Version verification is implementation work; any discovered incompatibility requires consultation rather than scope expansion.
