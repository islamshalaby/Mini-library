# T009 — Expose safe liveness and database readiness probes

Created: 2026-12-01
Status: Blocked
Delivery: —

## What

### Problem

No health controller or Terminus dependency exists in the [current application](../../../../apps/backend/src/app.module.ts) or [manifest](../../../../apps/backend/package.json). Once T008 makes the database a startup dependency, operations need separate process-liveness and ongoing database-readiness signals.

### Current and desired behavior

Current: generator greeting only, removed by T004; no health probes. Desired: `@nestjs/terminus` under an owning HealthModule, `/health/live` for process up and `/health/ready` for a real database ping, 503 when not ready, without internal details. Both routes are outside `/api/v1`.

### Example

Illustrative sequence: start with PostgreSQL reachable (T008 requires this). `/health/live` and `/health/ready` succeed. Then make only the isolated test database unavailable: liveness still succeeds while readiness returns 503 without host/URL/credentials/raw driver details. Restoring connectivity allows readiness to succeed again. The prefixed `/api/v1/health/ready` must not become an alias. Sources: TD-070/TD-071 and owner answer, 2026-12-01 conversation; this is planned, not observed runtime behavior.

### Scope

- Included: Terminus HealthModule, unprefixed/version-neutral liveness/readiness, safe responses and real DB readiness tests.
- Excluded: business health checks, metrics/monitoring deployment, new database client/schema/migrations, auth/session policy and generalized resilience/retry architecture.

## Why

The owner approved health as the last scaffolding slice so business logic starts on a foundation that can distinguish a running process from an available database without exposing infrastructure details.

## How

### Architecture consultation

Owner answer, 2026-12-01 conversation approves TD-071. Planned `apps/backend/src/platform/health/` owns HealthModule, controller and database indicator, importing T008's DatabaseModule by name. Reuse its shared provider, not a separate client. Terminus registration follows TD-048; use Nest controller/decorator/exception tools under TD-064. T006's HTTP setup excludes health from prefix and routes use Nest version-neutral metadata. Errors retain T006's safe Problem Details contract; raw Terminus/database indicator internals must not leak.

### Database impact

Classification: Required.

Read-only connectivity probe through T008's shared client; no schema content, tables, migrations, business rows, backfills, retention, transactions or concurrency-rule changes. A harmless ping is database access, not None merely because the schema is unchanged. Owner approved DB-backed readiness; no developer data may be mutated for tests. TD-055 remains untouched.

### Technical steps

Construction-order rationale under TD-062: reuse owner-approved T003 → T004 → T010 → T005 → T006 → T007 → T008 → T009. Database lifecycle must be delivered before readiness can measure it; HTTP/error/security/logging boundaries must already be available so health does not bypass them.

1. Revalidate T008 delivery and verify latest stable compatible `@nestjs/terminus` under TD-058 at implementation. Record actual source/version/peer evidence; no version is selected now. Generate only HealthModule/controller as needed with the official Nest CLI, recording commands and bounded DI/smoke exit evidence.
2. Plan `health.module.ts`, `health.controller.ts` and `database-health.indicator.ts` under platform/health. Consume named Terminus registration and DatabaseModule imports. Keep a single shared database provider and meaningful operation JSDoc, within 500 lines per file.
3. Drive `/health/live` process-up behavior without a DB check; drive `/health/ready` through a real database ping. Use Terminus-supported indicators and Nest lifecycle/context abstractions; do not expose connection strings, engine messages, schemas or internal component details.
4. Apply version-neutral metadata and T006's global-prefix exclusions to both paths. Return 503 Problem Details for unready state through the existing APP_FILTER, with safe public detail and T005 requestId; do not let a raw Terminus error bypass the contract. Keep security headers and correlation on both routes.
5. Test startup with an available isolated DB, then a controlled post-start outage and recovery. Distinguish this from T008's refusal to start against an unreachable DB; do not weaken that policy to enable a readiness test.
6. Update [setup record](../../setup/backend-scaffold.md) and backend instructions at implementation with probe URLs/statuses, safe output and the existing Compose prerequisite. No new setting or environment-example entry; DATABASE_URL remains T008-owned.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Foundation](../../../tdrs/020-backend-foundation-setup.md), [technical register](../../../tdrs/decisions.md), [architecture](../../architecture/002-backend-architecture.md) | TD-071/TD-068/TD-070 | Updated: planned health ownership/routes/DB ping and safe readiness distinction. |
| [TDR index](../../../tdrs/README.md), [Engineering](../../README.md) | Continuation phase | Updated: health follows database; no implementation claimed. |
| [Database TDR](../../../tdrs/002-database-and-schema.md), [ERD](../../database/database.md) | Connectivity only | No updates required beyond T008's synchronized infrastructure approval: ping creates no business schema or data rule. |
| [PRD index](../../../prds/README.md), [product register](../../../prds/decisions.md), PRD-001–005 | Product scope | No updates required: operational probe semantics do not alter product features, authorization or public catalog behavior. |
| [Testing](../../../tdrs/010-testing-strategy.md), [versions](../../../tdrs/019-dependency-version-policy.md), [setup record](../../setup/backend-scaffold.md) | TD-061/TD-058 | No updates required now: implementation records actual integration/release/check evidence and probe usage. |

### Verification

Planned TD-061: meaningful Red before each authored route/status/ping/sanitization/exclusion behavior, minimum Green/refactor/repeat. Bounded official generation/test enablement ends at real DI/HTTP checks, not a whole-feature exemption. Unit tests cover indicator safe outcomes; real Nest HTTP tests check liveness/readiness paths, unprefixed/version-neutral behavior, requestId, headers and 503 Problem Details. Real isolated PostgreSQL integration verifies successful ping, controlled post-start outage, liveness independence and recovery; mock-only tests cannot establish this claim. Built startup still fails safely when DB is unavailable initially. Dispose applications, clients, listeners and owned test infrastructure; never alter development data.

With T008's Compose PostgreSQL available and isolated test DATABASE_URL supplied, run `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test`, `pnpm backend:test:e2e`. These are planned commands, not executed results.

## Acceptance Criteria

- Terminus HealthModule exposes `/health/live` and `/health/ready` outside global prefix/versioning; prefixed aliases do not work.
- Liveness reports process up without database dependence; readiness pings the shared client and returns 503 when unavailable.
- Readiness failure/recovery is proven against isolated PostgreSQL after successful startup, without weakening fail-fast startup.
- Responses disclose no internal database details; errors use safe Problem Details/requestId and retain security headers.
- No new client/schema/business model is introduced; setup documentation and Nest-first/import/JSDoc/file-limit requirements hold.

## Sources and Related Tasks

- [Task index](../README.md); dependency: [T008](T008-database.md), undelivered. [T006](T006-http-foundation.md) supplies errors/version exclusions; [T005](T005-logging.md) supplies correlation.
- Previous-task review: [T001](T001-backend-workspace-scaffold.md)/[T002](T002-backend-runtime-configuration.md) provide starter/configuration checks, not health or database readiness. Preserve Completed history.
- [Lifecycle](../../../tdrs/021-task-lifecycle-and-completion.md), [code standards](../../../tdrs/005-clean-architecture-and-code-standards.md).

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Health tool/routes | @nestjs/terminus, /health/live process up, /health/ready DB ping; outside /api/v1 | owner answer, 2026-12-01 conversation; TD-071 |
| Failure/privacy | Readiness 503 without internal details; reuse error/correlation foundation | owner answer, 2026-12-01 conversation; TD-068/TD-071 |
| Order/data | Follow T008; shared DB provider, no business schema; startup remains fail-fast | owner answer, 2026-12-01 conversation; TD-070/TD-062 |

## Open Questions

None — all planning decisions resolved. Sole blocker: delivery of T008; revalidate before Ready.
