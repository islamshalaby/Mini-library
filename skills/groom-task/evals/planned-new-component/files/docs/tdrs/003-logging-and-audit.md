# Operational Logging and Library Business Traceability

Document: TDR-003.

Last updated: 2026-11-25.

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

Approved: Pino through nestjs-pino. JSON in deployment and readable formatting in development are setup proposals. nestjs-pino is a community integration, not the built-in NestJS logger.

## Proposed Logging Requirements

- Record timestamp, level, component, request ID/path/status/duration, and diagnostic error details.
- Correlate logs belonging to one request; correlation IDs are not complete distributed tracing.
- Never log passwords, access tokens, activation/reset links, cookies, or secrets. Avoid dumping whole request bodies.
- Send operational logs to standard output. Decide storage, rotation, and retention with deployment design.
- Where needed, persist business history in the same transaction as the sensitive action so a successful waiver/payment cannot lack reviewable history.
- A logger alone provides neither a search dashboard nor alerts. A collection/monitoring service is a separate, unapproved choice.

## Remaining Design

The logger is settled. Product traceability requirements remain binding; design business-history storage and transaction linkage with each operation. Log destinations/retention follow deployment design. Logger approval does not implicitly approve audit implementation details.

## References

Reviewed on 2026-11-24:

- [NestJS logging](https://docs.nestjs.com/techniques/logger).
- [nestjs-pino upstream documentation](https://github.com/iamolegga/nestjs-pino).
- [Winston upstream documentation](https://github.com/winstonjs/winston).
