# T005 — Add correlated and redacted operational logging

Created: 2026-12-01
Status: Blocked
Delivery: —

## What

### Problem

The [current bootstrap](../../../../apps/backend/src/main.ts) restores ConsoleLogger after listening but there is no nestjs-pino integration in the [manifest](../../../../apps/backend/package.json). Requests lack the approved correlation/redaction foundation.

### Current and desired behavior

Current: Nest console startup logging, no LoggingModule or approved request-ID contract. Desired: nestjs-pino LoggingModule, pino-pretty in development and JSON otherwise, validated LOG_LEVEL default info, UUID request correlation and secret redaction. T004 completed initial bootstrap extraction and T010 first establishes stage-composed bootstrap in `main.ts`.

### Example

Illustrative request with a valid UUID in `X-Request-Id`: after implementation the same ID appears in its log and response header. Invalid or absent IDs produce a new UUID. An authorization/cookie/password/token sentinel is replaced by `[Redacted]`, not printed. With NODE_ENV=test the output is JSON; development uses pino-pretty. These are owner-approved outcomes under TD-067, not current behavior.

### Scope

- Included: logging registration, configuration, request correlation/echo, redaction, official Nest logger attachment and safety regression tests.
- Excluded: business audit tables, tracing backend, collection/retention/hosting, sessions and Problem Details serialization (T006).

## Why

The owner approved operational logging before HTTP foundation so errors and later integrations share one request identity without leaking secrets.

## How

### Architecture consultation

Owner answer, 2026-12-01 conversation approves TD-011's operational configuration in TD-067; owner answer, 2026-12-03 conversation approves TD-072 (superseding TD-066's entry/bootstrap structure). Planned `apps/backend/src/platform/logging/` owns LoggingModule and named registration; any unavoidable platform request bridge stays in `platform/http/` under TD-064. Consumers use the Nest logger interface. T010's bootstrap stage helpers use official `bufferLogs` and `app.useLogger(app.get(Logger))` through the startup logger stage; never restore manual logger juggling in `main.ts`. ConfigService, not raw process.env, supplies settings. TD-048 applies even within integration modules.

### Database impact

Classification: None.

Operational logs/correlation do not introduce database queries, persisted business history, schema, migrations, transactions or backfills. Audit requirements remain for their features.

### Technical steps

Construction-order rationale under TD-062: reuse owner-approved T003 → T004 → T010 → T005 → T006 → T007 → T008 → T009. Establish logging after stage-composed bootstrap (T010) and before error serialization, so T006 can reuse requestId rather than create a second correlation system.

1. Verify latest stable compatible nestjs-pino/Pino/pino-pretty and exact pins at implementation under TD-058. Generate only the owning module with the official Nest CLI (TD-004), recording the command; bounded generation exits with DI/build/smoke checks, not a waiver for authored logging behavior.
2. Add LOG_LEVEL validation to [runtime config](../../../../apps/backend/src/platform/config/runtime-config.validation.ts): default `info` when absent, valid supported Pino level values, explicit invalid/empty rejected with fixed safe reasons. Cover file/process precedence and provider consumption; do not duplicate defaults in logger setup.
3. Plan `logging.module.ts` and `logging.registration.ts` under platform/logging. Configure pino-pretty only in development and JSON otherwise through injected ConfigService. Add official logger attachment in planned platform/bootstrap, keeping early configuration/init/bind failure diagnostics value-free under TD-060; do not flush unsafe framework errors into logs on failed startup.
4. Plan request-ID validation/generation and the HTTP bridge under platform/http, exported through a Nest-facing contract. Accept only valid UUID input; otherwise generate a UUID, echo `X-Request-Id`, and use one ID for request logs and future Problem Details. Verify malformed/multiple values cannot be echoed unsafely. Use Nest context/decorator/adapter mechanisms where available, not Express types in logging or features.
5. Redact authorization, cookie, password and token fields with `[Redacted]`, including applicable nested serializer paths; avoid whole-body logging. Test both configured redaction and actual HTTP logs with sentinels, including error paths.
6. Extend [environment example](../../../../apps/backend/.env.example), [setup record](../../setup/backend-scaffold.md) and backend instructions at implementation with LOG_LEVEL, output modes, redaction and correlation. Keep meaningful operation JSDoc, named-only module imports and files at most 500 lines.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Logging](../../../tdrs/003-logging-and-audit.md), [technical register](../../../tdrs/decisions.md) | TD-011/TD-067 | Updated: approved modes, level, UUID correlation and redaction; audit remains separate. |
| [Foundation](../../../tdrs/020-backend-foundation-setup.md), [architecture](../../architecture/002-backend-architecture.md), [TDR index](../../../tdrs/README.md), [Engineering](../../README.md) | TD-072/TD-067 (TD-066 superseded) | Updated: approved-planned setting/module/phase, official attachment through stage-composed bootstrap and unchanged safety. |
| [PRD index](../../../prds/README.md), [product register](../../../prds/decisions.md), PRD-001–005 | Product scope | No updates required: operational diagnostics do not alter product rules or replace durable business history. |
| [Testing](../../../tdrs/010-testing-strategy.md), [versions](../../../tdrs/019-dependency-version-policy.md), [setup record](../../setup/backend-scaffold.md) | TD-061/TD-058 | No updates required now: actual installation/runtime evidence and environment example are implementation work. |

### Verification

Planned TD-061: Red before each authored default/rejection, output-mode, correlation and redaction behavior; minimum Green, refactor/repeat. Use unit tests for normalization/redaction rules, real LoggingModule DI, HTTP/log capture for valid/absent/invalid UUIDs, and built-process startup success/failures. Confirm emitted IDs match headers and future error context; ensure logger integration never leaks invalid setting sentinels or bind values. Capture streams through close and dispose logger transports/listeners. Bounded generation/test enablement ends at executable assertions and real DI/smoke; already-correct behavior may begin Green.

Run `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test`, `pnpm backend:test:e2e`. Not run during planning.

## Acceptance Criteria

- LoggingModule owns named registration and official Nest logger integration via `platform/bootstrap/` stage helpers; `main.ts` stays concise stage-composed `bootstrap()` with no manual logger juggling.
- LOG_LEVEL defaults to info, validates safely and is documented; development is pretty and all other environments JSON.
- Valid UUID request IDs are reused, invalid/absent ones generated and echoed consistently without unsafe values.
- Authorization/cookie/password/token sentinels cannot escape in request/error logs; configured fields use `[Redacted]`.
- TD-060 startup safety and required check suites remain passing; no business audit implementation is implied.

## Sources and Related Tasks

- [Task index](../README.md); dependency: [T010](T010-bootstrap-stage-composition.md), undelivered (follows Completed [T004](T004-bootstrap-cleanup.md)). [T006](T006-http-foundation.md) consumes request correlation.
- Previous-task review: [T002](T002-backend-runtime-configuration.md) restored runtime ConsoleLogger, not Pino or request correlation; preserve its Completed history.
- [Code standards](../../../tdrs/005-clean-architecture-and-code-standards.md), [lifecycle](../../../tdrs/021-task-lifecycle-and-completion.md).

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Logger | nestjs-pino, pino-pretty in development, JSON otherwise; LOG_LEVEL default info | owner answer, 2026-12-01 conversation; TD-067 |
| Correlation/redaction | UUID X-Request-Id accepted/generated/echoed; redact named secret fields as [Redacted] | owner answer, 2026-12-01 conversation; TD-067 |
| Bootstrap/order | Official logger attachment via stage helpers, unchanged TD-060, after T010 and before T006 | owner answers, 2026-12-01 and 2026-12-03 conversations; TD-072/TD-062 |

## Open Questions

None — all planning decisions resolved. Sole blocker: delivery of T010; revalidate before Ready. Deployment retention and business audit are explicitly out of scope, not blockers.
