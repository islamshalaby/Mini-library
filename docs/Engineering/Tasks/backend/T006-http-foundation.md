# T006 — Establish versioned HTTP validation and safe errors

Created: 2026-12-01
Status: Blocked
Delivery: —

## What

### Problem

The [current bootstrap](../../../../apps/backend/src/main.ts) only binds the listener. There is no global API prefix/versioning, public validation pipe, RFC 9457 filter or approved configurable body-size boundary.

### Current and desired behavior

Current: generated root route and private runtime validation only; T004 removes that route and T005 supplies correlation. Desired: `/api/v1/...` through Nest global prefix and URI versioning, Zod via Nest StandardSchemaValidationPipe as APP_PIPE, safe Problem Details as APP_FILTER, and BODY_LIMIT applied to JSON and urlencoded parsers. Health is excluded from prefix/versioning when delivered by T009.

### Example

Illustrative test-only version-1 handler with `@Body({ schema })`: today no global schema pipe validates its input. After T006, an invalid body at `/api/v1/...` returns `application/problem+json` with type/title/status/detail/instance, the T005 requestId and validation errors. A JSON or urlencoded body above default `100kb` returns 413 in the same envelope; a thrown internal error never exposes its stack or detail. For configuration, `5mb` and `5120kb` are accepted at the inclusive 5 MiB ceiling; `5121kb` or `6mb` fails startup before listening with a fixed safe diagnostic naming `BODY_LIMIT` without printing the supplied value. No fixture route is shipped as a product endpoint. Sources: TD-068/TD-069 and owner answer, 2026-12-01 conversation.

### Scope

- Included: HTTP owning module, prefix/versioning, global schema pipe, Problem Details filter, parser limits and boundary tests.
- Excluded: business contracts/routes, shared contracts package, sessions, headers/CORS implementation (T007), and health handlers (T009).

## Why

The owner wants stable transport and safe failure semantics before business logic, including SEC-01 request-size enforcement rather than relying on incidental adapter defaults. The API carries small JSON/urlencoded payloads; the inclusive 5 MiB ceiling prevents a mis-set value from silently accepting huge payloads. Multipart file uploads (for example cover images) are outside BODY_LIMIT and receive their own design later.

## How

### Architecture consultation

TD-068/TD-069 are approved (owner answer, 2026-12-01 conversation). Planned `apps/backend/src/platform/http/http.module.ts` owns APP_PIPE/APP_FILTER providers and supporting HTTP contracts. Register StandardSchemaValidationPipe from installed `@nestjs/common` and use Zod schemas via `@Body({ schema })`, `@Query({ schema })`, `@Param(..., { schema })`; no custom replacement validation pipe or class-validator. Use ArgumentsHost/HttpAdapterHost/HttpException family and the T005 correlation context under TD-064. Bootstrap calls named HTTP setup, not `app.useGlobal*`; TD-048 named-only imports remain binding.

### Database impact

Classification: None.

Transport validation/errors/parsing introduce no database connections, queries, schema, migrations, backfills or persisted semantics. No ERD implementation is authorized.

### Technical steps

Construction-order rationale under TD-062: reuse owner-approved T003 → T004 → T010 → T005 → T006 → T007 → T008 → T009. Logging supplies requestId first; establish the shared error/HTTP foundation before security/CORS and database/health failures need it. Within HTTP, establish the envelope and test harness before driving schema and parser failure cases through that boundary.

1. Revalidate T005 delivery and installed Nest 12.6.3 interfaces. Generate only the HTTP owning module with the official CLI; record the command and bounded DI/build/smoke exit evidence. No new public route is required to prove wiring.
2. Plan `problem-details.filter.ts` and supporting types under platform/http. Register it through APP_FILTER in HttpModule. Map HTTP exceptions and unexpected errors to RFC 9457 `application/problem+json` with type/title/status/detail/instance and extension members requestId and errors for validation issues. Reuse T005's identity; redact internal 5xx details/stacks and unsafe input values, including those in validation errors or URL-derived instance data.
3. Register StandardSchemaValidationPipe as APP_PIPE through DI. Drive body/query/param schemas with test-only controllers, including valid values, invalid shapes and safe issue paths/messages; a global pipe without a route schema is not blanket validation. Keep schemas backend-private here; actual public contracts follow features.
4. Plan `configure-http.ts` in platform/http, invoked by platform/bootstrap's `configureApplication(app)` (TD-072) before listening and reusable in E2E tests. Use `setGlobalPrefix('api')` and `enableVersioning` with URI versioning for v1. Reserve `/health/live` and `/health/ready` exclusions; T009 uses version-neutral health metadata. Prove old unprefixed/unversioned fixture paths do not alias the versioned API.
5. Extend [runtime validation](../../../../apps/backend/src/platform/config/runtime-config.validation.ts) with BODY_LIMIT default `100kb`: fully matched canonical positive integer followed by lowercase `kb` or `mb`. The resolved size must be <= 5 MiB (inclusive upper ceiling), using 1 kb = 1024 bytes and 1 mb = 1024 kb (body-parser/`bytes` semantics). Accept `5mb` and `5120kb`; reject `5121kb`, `6mb` and anything larger. Reject explicit empty, zero, leading zeros, signs, fractions, spaces, uppercase units and trailing junk. All invalid or above-limit settings fail startup before listening with a fixed safe diagnostic naming `BODY_LIMIT`, never the supplied value (TD-060).
6. Use `NestExpressApplication.useBodyParser(type, { limit })` for both json and urlencoded with the validated setting. Arrange registration so default parsers cannot preempt the configured limit. Prove parser-level failures, including oversize 413, traverse the global Problem Details boundary and retain correlation; do not assume controller exceptions alone cover them.
7. Extend [environment example](../../../../apps/backend/.env.example), [setup record](../../setup/backend-scaffold.md) and backend instructions during implementation for BODY_LIMIT, versioning, schema usage and error contract. Maintain JSDoc for operations, files at most 500 lines, and named-only Nest module imports.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Validation](../../../tdrs/012-input-validation.md), [foundation](../../../tdrs/020-backend-foundation-setup.md), [technical register](../../../tdrs/decisions.md) | TD-068/TD-069 | Updated: built-in pipe, API/errors contract and approved-planned BODY_LIMIT, including the inclusive 5 MiB ceiling added by owner answer, 2026-12-01 conversation. |
| [Security](../../../tdrs/008-security-and-rate-limiting.md), [OWASP](../../../tdrs/014-owasp-security-coverage.md) | SEC-01 | Updated: JSON/urlencoded limit and 413 evidence mapping, not implemented control closure. |
| [Architecture](../../architecture/002-backend-architecture.md), [TDR index](../../../tdrs/README.md), [Engineering](../../README.md) | HTTP phase | Updated: owning module/enhancer/entry boundaries and planned status. |
| [PRD index](../../../prds/README.md), [product register](../../../prds/decisions.md), PRD-001–005 | Product scope | No updates required: transport conventions do not change business rules or bilingual interface requirements; localization strategy is not selected here. |
| [Testing](../../../tdrs/010-testing-strategy.md), [versions](../../../tdrs/019-dependency-version-policy.md), [setup record](../../setup/backend-scaffold.md) | Existing policy/history | No updates required now: implementation records actual checks and updates delivered setup examples. |

### Verification

Planned TD-061: meaningful Red before each authored envelope, validation, path/version or size-limit behavior; minimum Green/refactor/repeat. Bounded generation and test-controller enablement stop at executable assertions; no shipped demonstration routes. Unit tests cover safe mapping/config rules; real Nest HTTP tests cover body/query/param schemas, 400/404/413/500 contracts, media type, requestId/header equality, missing/internal-detail sentinels, and both parsers at/below/above a configured size. Test valid `100kb`/`1mb` and inclusive-ceiling values `5mb`/`5120kb`; reject `5121kb`/`6mb` and larger values, including very large canonical integers. Verify invalid syntax and above-limit settings fail startup before listening with fixed safe diagnostics naming `BODY_LIMIT` and never printing the supplied value. Retain process precedence coverage. Built startup tests retain fail-before-listen and safe bind failures. Check the reserved health exclusion through a test-only neutral fixture until T009 supplies real endpoints.

Run `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test`, `pnpm backend:test:e2e`. Planned only; no runtime tests run during this documentation pass.

## Acceptance Criteria

- API fixtures use `/api/v1/...`; no product/demo endpoint is added and health exclusions are reserved.
- StandardSchemaValidationPipe and Problem Details filter are DI-owned APP_PIPE/APP_FILTER providers, not global instances in main.
- Errors have RFC 9457 fields/media type, requestId and safe validation errors; 5xx disclose no internal details/stacks.
- BODY_LIMIT defaults to `100kb` with the approved strict syntax and inclusive 5 MiB ceiling (1 kb = 1024 bytes; 1 mb = 1024 kb): `5mb`/`5120kb` accepted, `5121kb`/`6mb` and larger rejected before listening with a fixed safe diagnostic naming `BODY_LIMIT`, never its supplied value. It applies to both parsers, and oversize payloads yield correlated 413 Problem Details.
- Documentation, tests and Nest-first/named-import/JSDoc/500-line constraints agree with delivered behavior.

## Sources and Related Tasks

- [Task index](../README.md); dependency: [T005](T005-logging.md), undelivered. [T007](T007-security-cors.md) follows; [T009](T009-health.md) supplies health.
- Previous-task review: [T002](T002-backend-runtime-configuration.md) validates runtime settings only; no public pipe/API convention is implemented. Preserve Completed history.
- [Lifecycle](../../../tdrs/021-task-lifecycle-and-completion.md), [code standards](../../../tdrs/005-clean-architecture-and-code-standards.md).

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| API/validation | api prefix + URI v1; health excluded; Nest StandardSchemaValidationPipe as APP_PIPE | owner answer, 2026-12-01 conversation; TD-068 |
| Errors | RFC 9457 plus requestId/errors via APP_FILTER; no internal 5xx detail/stack | owner answer, 2026-12-01 conversation; TD-068 |
| Request size | BODY_LIMIT default 100kb, fully matched canonical positive integer + lowercase kb/mb, both parsers, 413 Problem Details; inclusive upper ceiling 5 MiB | owner answer, 2026-12-01 conversation; TD-069 |
| Request-size ceiling added later the same day | Resolved size <= 5 MiB using 1 kb = 1024 bytes and 1 mb = 1024 kb (body-parser/bytes semantics); accept 5mb/5120kb, reject 5121kb/6mb and larger before listening with a fixed safe diagnostic naming BODY_LIMIT, never its supplied value. Small JSON/urlencoded payloads only; multipart uploads get their own later design. Prevent mis-set huge limits (SEC-01). | owner answer, 2026-12-01 conversation; TD-069/TD-060 |
| Order | After logging, before headers/CORS | owner answer, 2026-12-01 conversation; TD-062 |

## Open Questions

None — all planning decisions resolved. Sole blocker: delivery of T005; revalidate before Ready.
