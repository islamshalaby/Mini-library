# T005 — Add correlated and redacted operational logging

Created: 2026-12-01
Status: Completed
Delivery: Merged
Base branch: main
Branch: feat/T005-operational-logging
Target branch: main
PR: #1 (https://github.com/islamshalaby/Mini-library/pull/1)
Merged commit: e378810557ce6097ccb509fc8cbc9085f82dc227
Merged at: 2026-12-05T14:47:06Z

## What

### Problem

Planning baseline (before T005 delivery): the [bootstrap](../../../../apps/backend/src/main.ts) restored ConsoleLogger after listening and there was no nestjs-pino integration in the [manifest](../../../../apps/backend/package.json). Requests lacked the approved correlation/redaction foundation.

### Current and desired behavior

Current (planning baseline before T005 delivery): Nest console startup logging, no LoggingModule or approved request-ID contract. Desired: nestjs-pino LoggingModule, pino-pretty in development and JSON otherwise, validated LOG_LEVEL default info, UUID request correlation and secret redaction. T004 completed initial bootstrap extraction and T010 first establishes stage-composed bootstrap in `main.ts`.

### Example

Illustrative request with a valid UUID in `X-Request-Id`: after implementation the same ID appears in its log and response header. Invalid or absent IDs produce a new UUID. An authorization/cookie/password/token sentinel is replaced by `[Redacted]`, not printed. With NODE_ENV=test the output is JSON; development uses pino-pretty. These are owner-approved outcomes under TD-067; at planning baseline they were not current behavior (delivered by T005, see Implementation Record).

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
| [Logging](../../../tdrs/003-logging-and-audit.md), [technical register](../../../tdrs/decisions.md) | TD-011/TD-067 | Updated: approved modes, level, UUID correlation and redaction; audit remains separate. Implementation status synchronized on 2026-12-04. |
| [Foundation](../../../tdrs/020-backend-foundation-setup.md), [architecture](../../architecture/002-backend-architecture.md), [TDR index](../../../tdrs/README.md), [Engineering](../../README.md) | TD-072/TD-067 (TD-066 superseded) | Updated: approved-planned setting/module/phase, official attachment through stage-composed bootstrap and unchanged safety. |
| [PRD index](../../../prds/README.md), [product register](../../../prds/decisions.md), PRD-001–005 | Product scope | No updates required: operational diagnostics do not alter product rules or replace durable business history. |
| [Testing](../../../tdrs/010-testing-strategy.md), [versions](../../../tdrs/019-dependency-version-policy.md), [setup record](../../setup/backend-scaffold.md) | TD-061/TD-058 | No updates required now: actual installation/runtime evidence and environment example are implementation work. |

### Verification

Planned TD-061: Red before each authored default/rejection, output-mode, correlation and redaction behavior; minimum Green, refactor/repeat. Use unit tests for normalization/redaction rules, real LoggingModule DI, HTTP/log capture for valid/absent/invalid UUIDs, and built-process startup success/failures. Confirm emitted IDs match headers and future error context; ensure logger integration never leaks invalid setting sentinels or bind values. Capture streams through close and dispose logger transports/listeners. Bounded generation/test enablement ends at executable assertions and real DI/smoke; already-correct behavior may begin Green.

Run `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test`, `pnpm backend:test:e2e`. Not run during planning; actual results are in the Implementation Record.

## Acceptance Criteria

- LoggingModule owns named registration and official Nest logger integration via `platform/bootstrap/` stage helpers; `main.ts` stays concise stage-composed `bootstrap()` with no manual logger juggling.
- LOG_LEVEL defaults to info, validates safely and is documented; development is pretty and all other environments JSON.
- Valid UUID request IDs are reused, invalid/absent ones generated and echoed consistently without unsafe values.
- Authorization/cookie/password/token sentinels cannot escape in request/error logs; configured fields use `[Redacted]`.
- TD-060 startup safety and required check suites remain passing; no business audit implementation is implied.

## Sources and Related Tasks

- [Task index](../README.md); dependency: [T010](T010-bootstrap-stage-composition.md), Completed and Merged on `main` (follows Completed [T004](T004-bootstrap-cleanup.md)). [T006](T006-http-foundation.md) consumes request correlation.
- Previous-task review: [T002](T002-backend-runtime-configuration.md) restored runtime ConsoleLogger, not Pino or request correlation; preserve its Completed history.
- [Code standards](../../../tdrs/005-clean-architecture-and-code-standards.md), [lifecycle](../../../tdrs/021-task-lifecycle-and-completion.md).

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Logger | nestjs-pino, pino-pretty in development, JSON otherwise; LOG_LEVEL default info | owner answer, 2026-12-01 conversation; TD-067 |
| Correlation/redaction | UUID X-Request-Id accepted/generated/echoed; redact named secret fields as [Redacted] | owner answer, 2026-12-01 conversation; TD-067 |
| Bootstrap/order | Official logger attachment via stage helpers, unchanged TD-060, after T010 and before T006 | owner answers, 2026-12-01 and 2026-12-03 conversations; TD-072/TD-062 |

## Open Questions

None — all planning decisions resolved. The former sole blocker (T010 delivery) was cleared by T010 Completed/Merged on `main` (commit 139cbe9) and revalidated on 2026-12-04. Deployment retention and business audit are explicitly out of scope, not blockers.

## Implementation Record

- Updated: 2026-12-04.
- Entry readiness: Blocked solely on T010 delivery. Revalidated 2026-12-04: T010 Completed/Merged on `main` (139cbe9, in `origin/main`); stage helpers in `apps/backend/src/platform/bootstrap/application-stages.ts` exist; all decisions (TD-067, TD-072, TD-062) settled. Under TD-063 the eligible unstarted plan returned to Ready in task and index, then entered In Progress.
- Git / Delivery: Base branch `main` (clean tree, `git fetch origin --prune` current, `main...origin/main` level, `git branch -a --no-merged HEAD` empty). Branch `feat/T005-operational-logging`. Delivery `—` (not committed or pushed; hand off to `submit-task`).
- Progress: Delivered all approved scope. Dependencies verified under TD-058 against registry `latest` on 2026-12-04 and installed exact: nestjs-pino 5.3.2 (peers pino ^10, pino-http ^11, @nestjs/common/core ^11.0.8 || ^12.0.2), pino 10.4.0, pino-http 11.0.0, pino-pretty 13.2.0 (runtime dependency, used in development). Module skeleton generated with `pnpm exec nest g module platform/logging --no-spec --skip-import` (from `apps/backend`), then wired by name.
- Changed paths: [logging module](../../../../apps/backend/src/platform/logging/logging.module.ts), [registration](../../../../apps/backend/src/platform/logging/logging.registration.ts) (`createLoggingParams`, `loggingRegistration`), [log sanitizer](../../../../apps/backend/src/platform/logging/sanitize-log-value.ts), [request ID](../../../../apps/backend/src/platform/http/request-id.ts) (`resolveRequestId`, `generateHttpRequestId`), [request/response log projection](../../../../apps/backend/src/platform/http/request-log.ts), [runtime config](../../../../apps/backend/src/platform/config/runtime-config.validation.ts) (`LOG_LEVEL`), [application stages](../../../../apps/backend/src/platform/bootstrap/application-stages.ts) (`activateStartupLogger` uses `app.useLogger(app.get(Logger))`), [safe runner](../../../../apps/backend/src/platform/bootstrap/run-startup-safely.ts) (ConsoleLogger kept only as startup-failure reporter), [main](../../../../apps/backend/src/main.ts), [AppModule](../../../../apps/backend/src/app.module.ts), unit specs beside each source, and E2E specs under `apps/backend/test/` (`app`, `bootstrap`, `runtime-config`, `startup`).
- Applied implementation decisions (within approved TD-067/TDR-003 rules; not new owner decisions; proposed by the orchestrator, challenged by an independent debater model, then applied): request logs keep only `host`, `user-agent`, `content-type`, `content-length`, `accept`, emitting `authorization`/`cookie`/`proxy-authorization` as `[Redacted]` when present (Referer/Origin/forwarded/raw request-ID headers omitted); response logs keep `statusCode`, `content-type`, `content-length`, `x-request-id`, with `set-cookie` as `[Redacted]`; a depth-independent, case-insensitive key sanitizer (password/password hash (`passwordHash`, `password_hash`, `password-hash`)/passwd/passphrase/token/secret/api key/private key/authorization/cookie/set-cookie/credential(s)/session id, exact or suffix) applies to all structured log data and bindings via Pino formatters plus `err`/`error` serializers, bounded at depth 8, 256 nodes per call and `[Binary]` for binary data; Pino `redact` paths kept as defense in depth; accepted `X-Request-Id` is an RFC 9562 UUID (version 1–8, variant 8/9/a/b) echoed in its original case, otherwise `randomUUID()`; logged URL omits query and fragment; `LOG_LEVEL` accepts exactly the six Pino levels and rejects `silent`.
- Acceptance evidence:
  - Named LoggingModule + official attachment via stage helper, concise `main.ts` → `logging.module.ts`, `application-stages.ts`, attachment-order unit tests → passing.
  - LOG_LEVEL default/validation/docs, pretty in development and JSON otherwise → validation unit tests, file/process precedence E2E, built-process JSON and pino-pretty E2E, README/.env.example → passing.
  - UUID reuse/generation/echo without unsafe values → `request-id.spec.ts` (version/variant, duplicates, whitespace, nil/max), real HTTP-parser E2E asserting same ID in header and logs → passing.
  - Secrets cannot escape request/error logs → HTTP E2E with Authorization/Cookie/Referer/Location/Set-Cookie/body/query sentinels, a test-only throwing route under production logger attachment (nested credential in error), structured message/binding sentinels, sanitizer bound tests → passing; no sentinel in captured output.
  - TD-060 safety and suites; no audit implementation → bootstrap/startup E2E (buffered output suppressed on failure, invalid `LOG_LEVEL` fixed diagnostic without the sentinel) → passing; no audit scope.
- Development method: TD-061 per behavior with meaningful Red then Green recorded by the implementer for LOG_LEVEL, output modes, request-ID resolution/echo, request/response projection, structured/nested/binding redaction, sanitizer bounds and logger attachment. Items that started Green are disclosed: already-correct negative key cases, valid UUID version/variant cases, query+fragment stripping, and the `silent` rejection (documentation-only change). Bounded generation: the Nest CLI module skeleton only. TD-062 order followed (T010 → T005, before T006).
- Validation/reviews: Orchestrator re-ran on Node 26.13.1 after the final change: `pnpm lint` pass; `pnpm format:check` pass; `pnpm backend:typecheck` pass; `pnpm backend:build` pass; `pnpm backend:test` 151 passed (11 files); `pnpm backend:test:e2e` 86 passed (6 files). Independent review round 1 (separate read-only reviewer session) requested changes: nested error credentials escaped fixed-depth redaction; copied request headers leaked a Referer reset token; HTTP exception-path verification missing. Task returned to In Progress; all three fixed with failing tests first, followed by the debated hardening above. Independent review round 2 (fresh read-only reviewer session, covering the final state): APPROVE, no blocking findings; reviewer's sandbox could not write build/test caches, so full gate execution rests on the orchestrator's run above. A debater must-item missed in that round (password-hash keys) was then applied with failing tests first (4 Red cases, then Green); task returned to In Progress, gates re-run (counts above), then In Review. Independent review round 3 (fresh read-only reviewer session, covering the password-hash matcher delta, its spec/README and the documentation status sync): APPROVE, no blocking findings; it confirmed the four new cases fail on the previous matcher, existing negatives unchanged and no ReDoS structure, and verified doc claims against code and the four exact pins. Its non-blocking note on unlabeled planning-baseline wording in Problem/Example was applied (editorial only). Independent gate execution (2026-12-05, owner-requested): a separate verifier model ran all six gates itself on Node 26.13.1 in a disposable full copy of the delivered working tree (writable caches and loopback available): lint, format:check, typecheck and build pass; `backend:test` 151 passed (11 files); `backend:test:e2e` 86 passed (6 files), including the `X-Request-Id` and sentinel/redaction cases; 0 skipped/todo, no focused tests. Numbers match the orchestrator's run; the copy's status and diff fingerprint were unchanged afterward (no source modified).
- Non-blocking observations: free-text secrets inside error messages/stacks are not scrubbed (structured keys only; documented in README); `logger.child` is wrapped to keep binding sanitization because Pino resets the bindings formatter for children — keep those tests when upgrading Pino; some HTTP E2E cases drive the real Nest app through Node's HTTP parser in process (duplicate-header fidelity), while Supertest and real-process TCP checks remain.
- Documentation: Updated [backend README](../../../../apps/backend/README.md) (Operational logging — T005), [.env.example](../../../../apps/backend/.env.example) (`LOG_LEVEL`), and [setup record](../../setup/backend-scaffold.md) (T005 pins, peers, generation command). No decision substance changed; the applied details implement existing TD-067/TDR-003 rules. Implementation status synchronized to "implemented by T005 on 2026-12-04" / T005 Completed in [logging TDR](../../../tdrs/003-logging-and-audit.md) (TD-067 status and pins), [decision register](../../../tdrs/decisions.md) (TD-067 row), [foundation](../../../tdrs/020-backend-foundation-setup.md) (`LOG_LEVEL` row, order and status), [TDR index](../../../tdrs/README.md), [Engineering README](../../README.md), [architecture](../../architecture/002-backend-architecture.md) and the [task index](../README.md) delivery note. PRDs unaffected.
- Blockers: None.
- Result: Completed — all acceptance criteria, required checks, documentation and independent review passed (automatic TD-063 transition). Delivery remains `—` until `submit-task`.
- Delivery (2026-12-05, `submit-task`): work commit 6bd9ad9 pushed to `origin/feat/T005-operational-logging`; Draft PR #1 opened against target `main` (https://github.com/islamshalaby/Mini-library/pull/1); Delivery set to PR Open.
