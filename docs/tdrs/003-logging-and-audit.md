# Operational Logging and Library Business Traceability

Document: TDR-003.

Last updated: 2026-12-29.

## Status

Logging and Pino through nestjs-pino are approved through shortlist question 2 in TDR-018. Log collection, monitoring operations, and business-audit details are designed in their relevant phases.

## Tracking Categories

| Category | Question answered | Recommendation |
| --- | --- | --- |
| Operational/request logs | What failed, which request caused it, and how long did it take? | Pino through nestjs-pino with request correlation ID |
| Business operation history | Who handed over/received a copy, recorded payment, or waived a fine, and when? | Durable database records linked to operation and actor |
| Cross-component performance tracing | Where was time spent across an operation? | Discuss distributed tracing when an actual need appears |

Business traceability serves approved [fine requirements](../prds/004-overdue-fines.md), especially waiver actor/time/reason. An operational log message alone does not satisfy this requirement.

## Operational Logger Comparison

| Option | Fit |
| --- | --- |
| Built-in NestJS logger | Few dependencies; supports structured JSON output |
| Pino through nestjs-pino | Integrates request logs/context with NestJS |
| Winston | Alternative for customized multi-destination transports; no present requirement favors it |

Approved: Pino through nestjs-pino. Historically, JSON deployment output and readable development formatting were setup proposals. TD-067 resolves operational configuration on 2026-12-01: pino-pretty in development, JSON otherwise. nestjs-pino is a community integration, not the built-in NestJS logger. This configuration is implemented by [T005](../Engineering/Tasks/backend/T005-logging.md) on 2026-12-04.

## Proposed Logging Requirements

- Record timestamp, level, component, request ID/path/status/duration, and diagnostic error details.
- Correlate logs belonging to one request; correlation IDs are not complete distributed tracing.
- Never log passwords, access tokens, activation/reset links, cookies, or secrets. Avoid dumping whole request bodies.
- Send operational logs to standard output. Decide storage, rotation, and retention with deployment design.
- Where needed, persist business history in the same transaction as the sensitive action so a successful waiver/payment cannot lack reviewable history.
- A logger alone provides neither a search dashboard nor alerts. A collection/monitoring service is a separate, unapproved choice.

## Approved Operational Configuration — TD-067

Owner answer, 2026-12-01 conversation approves [T005](../Engineering/Tasks/backend/T005-logging.md): a nestjs-pino `LoggingModule` with separate named registration under TD-048. Use pino-pretty only in development, JSON otherwise. RuntimeConfigModule/Zod validates `LOG_LEVEL`, default `info` only when absent; invalid/empty settings fail with TD-060-safe reasons. Consume ConfigService, not raw environment reads.

Accept incoming `X-Request-Id` only if it is a valid UUID; otherwise generate a UUID. Echo it in the response and use the same ID in logs and TD-068 Problem Details. Redact authorization, cookie, password and token fields as `[Redacted]`; cover applicable nested serializer paths and avoid whole-body logging. Never expose secrets through error logging. No audit-storage choice follows from this approval.

Platform/bootstrap uses the official `bufferLogs` + `app.useLogger(app.get(Logger))` pattern (wired through the startup logger stage under TD-072). Preserve TD-060 failure-before-listening and safe init/bind diagnostics, including failures before the logger provider exists; raw framework startup failures must not be flushed with secrets. `main.ts` stays a concise stage-composing `bootstrap()` with no manual logger juggling or raw process handling. Nest-first applies; unavoidable platform request bridges live only in platform/http, not logging or features. This is implemented by [T005](../Engineering/Tasks/backend/T005-logging.md) on 2026-12-04 (nestjs-pino 5.3.2, pino 10.4.0, pino-http 11.0.0, pino-pretty 13.2.0).

## Remaining Design

The frontend server has no access log yet. TD-074 (2026-12-29) allows it to report only startup and unexpected errors with fixed text, never request URLs, because they can carry activation or recovery tokens. Frontend request logging is designed with operations. See [TDR-022](022-frontend-foundation-setup.md#server-and-runtime-settings--td-074).

The logger is settled. Product traceability requirements remain binding; design business-history storage and transaction linkage with each operation. Log destinations/retention follow deployment design. Logger approval does not implicitly approve audit implementation details.

## References

Reviewed on 2026-11-24:

- [NestJS logging](https://docs.nestjs.com/techniques/logger).
- [nestjs-pino upstream documentation](https://github.com/iamolegga/nestjs-pino).
- [Winston upstream documentation](https://github.com/winstonjs/winston).
