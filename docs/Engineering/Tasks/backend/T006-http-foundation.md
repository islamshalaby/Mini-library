# T006 — Establish versioned HTTP validation and safe errors

Created: 2026-12-01
Status: Completed
Delivery: Merged
Base branch: main
Branch: feat/T006-http-foundation
Target branch: main
PR: #2 (https://github.com/islamshalaby/Mini-library/pull/2)
Merged commit: b8e7abb9c7358410844290b0384709a0c68e34c5
Merged at: 2026-12-08T10:42:50Z

## What

### Problem

The [current bootstrap](../../../../apps/backend/src/platform/bootstrap/application-stages.ts) creates the application, enables shutdown hooks, binds the listener and activates the T005 logger. There is no global API prefix/versioning, public validation pipe, RFC 9457 filter or approved configurable body-size boundary. Default Nest body parsers run before T005's pino-http middleware, and unmatched paths outside a future prefix would fall through to Express's default HTML 404 that reflects the URL.

### Current and desired behavior

Current (revalidated 2026-12-07 after T004/T010/T005 delivery): `createApplication` → `configureApplication` (shutdown hooks only) → `startHttpServer` → `activateStartupLogger`; T005 supplies UUID `x-request-id` correlation and redacted Pino access logs through nestjs-pino's default middleware; Nest's built-in `ExceptionsHandler` answers errors in its default JSON shape. Desired: `/api/v1/...` through Nest global prefix and URI versioning with `defaultVersion: '1'`; Zod via Nest StandardSchemaValidationPipe as APP_PIPE; safe Problem Details as a singleton APP_FILTER for every error, including parser failures and unmatched routes anywhere; pino-http correlation/access logging running before the body parsers; and BODY_LIMIT applied to JSON and urlencoded parsers. Health is excluded from prefix/versioning when delivered by T009.

### Example

Illustrative test-only version-1 handler with `@Body({ schema })`: today no global schema pipe validates its input. After T006, an invalid body at `/api/v1/...` returns 400 `application/problem+json` with `type: "urn:mini-library:problem:validation-error"`, `title: "Validation Failed"`, `detail: "Request validation failed."`, `instance: "urn:uuid:<requestId>"`, the T005 `requestId` (equal to the `x-request-id` header) and `errors: [{ "path": "items.0.title", "code": "too_small", "message": "Value is below the minimum allowed size or range." }]`. A JSON or urlencoded body above default `100kb` returns 413 with `type: "about:blank"`, `title: "Payload Too Large"` and fixed detail, still correlated and access-logged. `GET /` and `POST /?token=SECRET` return 404 Problem Details whose detail never echoes the URL. A thrown internal error yields 500 with fixed detail and never exposes its stack or message. For configuration, `5mb` and `5120kb` are accepted at the inclusive 5 MiB ceiling; `5121kb` or `6mb` fails startup before listening with a fixed safe diagnostic naming `BODY_LIMIT` without printing the supplied value. No fixture route is shipped as a product endpoint. Sources: TD-067/TD-068/TD-069; owner answers, 2026-12-01 and 2026-12-07 conversations.

### Scope

- Included: HTTP owning module, prefix/versioning, global schema pipe, Problem Details filter and `ProblemDetailsException`, root 404 fallback, parser limits, the LoggingModule change that lets pino-http run before parsers, and boundary tests (including necessary updates to existing T005/T010 tests).
- Excluded: business contracts/routes, shared contracts package, sessions, headers/CORS implementation (T007), and health handlers (T009).

## Why

The owner wants stable transport and safe failure semantics before business logic, including SEC-01 request-size enforcement rather than relying on incidental adapter defaults. The API carries small JSON/urlencoded payloads; the inclusive 5 MiB ceiling prevents a mis-set value from silently accepting huge payloads. Multipart file uploads (for example cover images) are outside BODY_LIMIT and receive their own design later. Fixed, allowlisted error text prevents reflection of attacker-controlled URLs, keys, regexes or parser fragments (OWASP error handling), while URN types and stable codes let the bilingual frontend localize errors.

## How

### Architecture consultation

TD-068/TD-069 are approved (owner answer, 2026-12-01 conversation) and refined with the wire contract and mechanisms below (owner answers, 2026-12-07 conversation, informed by two read-only Neon advisory passes that verified installed Nest 12.6.3/nestjs-pino 5.3.2/body-parser 2.4.0/Zod 4.6.7 source and disposable `/tmp` probes). Planned `apps/backend/src/platform/http/http.module.ts` owns APP_PIPE/APP_FILTER providers and supporting HTTP contracts. Register StandardSchemaValidationPipe from installed `@nestjs/common` with a custom `exceptionFactory` (no replacement pipe or class-validator) and use Zod object schemas via `@Body({ schema })`, `@Query({ schema })`, `@Param({ schema: z.object(...) })`. Use ArgumentsHost/HttpAdapterHost/HttpException family and the T005 correlation context under TD-064. Bootstrap calls named HTTP setup, not `app.useGlobal*`; TD-048 named-only imports remain binding. LoggingModule (TD-067) stays the sole owner of pino-http; T006 only changes where its single middleware is mounted.

### Database impact

Classification: None.

Transport validation/errors/parsing introduce no database connections, queries, schema, migrations, backfills or persisted semantics. No ERD implementation is authorized.

### Error wire contract (approved 2026-12-07)

- `type`: `"about:blank"` with `title` = standard HTTP reason phrase for generic errors; `"urn:mini-library:problem:validation-error"` with `title: "Validation Failed"` for schema validation.
- `instance`: `"urn:uuid:<requestId>"`; never URL- or path-derived.
- `requestId`: the T005 identity, equal to the `x-request-id` response header.
- `errors` (validation only): `[{ path, code, message }]`; `path` dot-separated (`""` at root); closed `code` allowlist with fixed messages (never raw Zod `issue.message`, `issue.keys` or patterns): `invalid_type` "Value is missing or has an invalid type."; `too_small` "Value is below the minimum allowed size or range."; `too_big` "Value exceeds the maximum allowed size or range."; `invalid_format` "Value has an invalid format."; `not_multiple_of` "Value must be a valid multiple of the required step."; `unrecognized_field` (Zod `unrecognized_keys`) "Unrecognized field is not allowed."; `invalid_value` "Value is not an allowed option."; `invalid_union` "Value does not match any allowed format or variant."; `invalid_key` "Object contains an invalid key." (drop the final client-supplied key segment); `invalid_element` "Collection contains an invalid element."; `custom_validation` (Zod `custom`) "Value failed validation."; fallback `invalid_input` "Value is invalid.". No `location` member.
- Caps: at most 25 `errors` items, 16 path segments and 128 path characters; `errorsTruncated: true` appears only when issues were dropped.
- Fixed `detail` per status: validation "Request validation failed."; 400 "The request is invalid or malformed."; malformed JSON 400 "The request body is not valid JSON." (no `errors`); 401 "Authentication is required."; 403 "You do not have permission to perform this action."; 404 "The requested resource was not found."; 405 "The HTTP method is not allowed for this resource."; 409 "The request conflicts with the current state of the resource."; 413 "The request payload exceeds the maximum allowed size."; 415 "The request media type, charset, or content encoding is not supported."; 429 "Too many requests. Please try again later."; other 4xx "The request could not be completed."; every 5xx/unknown error "An unexpected internal error occurred.". Plain `HttpException` messages (including Nest's `Cannot GET <url>` and parser messages) are never echoed.
- Opt-in custom detail: project `ProblemDetailsException extends HttpException` with `{ status (4xx only), detail, title?, type?, cause? }`; `cause` is for internal logging only and never serialized.

### Technical steps

Construction-order rationale under TD-062: reuse owner-approved T003 → T004 → T010 → T005 → T006 → T007 → T008 → T009. Logging supplies requestId first; establish the shared error/HTTP foundation before security/CORS and database/health failures need it. Within HTTP, establish the envelope and test harness before driving schema, routing and parser failure cases through that boundary.

1. Revalidate T005 delivery and installed Nest 12.6.3 interfaces (done 2026-12-07). Generate only the HTTP owning module with the official CLI; record the command and bounded DI/build/smoke exit evidence. No new public route is required to prove wiring.
2. Plan `problem-details.filter.ts`, `problem-details.exception.ts` and supporting types under platform/http. Register the filter as a singleton APP_FILTER in HttpModule. Map HTTP exceptions, parser errors and unexpected errors to the approved wire contract. Because the filter replaces Nest's `BaseExceptionFilter`, it must log 5xx/unexpected errors itself through the correlated Nest/Pino logger, sanitized, never logging raw parser `cause.body`.
3. Register StandardSchemaValidationPipe as APP_PIPE through DI with a custom `exceptionFactory` that throws a validation exception carrying mapped, capped issues. Drive body/query/param object schemas with test-only controllers, including valid values, invalid shapes, unrecognized keys, record keys, regexes and the caps; a global pipe without a route schema is not blanket validation. Keep schemas backend-private here.
4. Plan `configure-http.ts` in platform/http, invoked by platform/bootstrap's `configureApplication(app)` (TD-072) before listening and reusable in E2E tests; type the application as `NestExpressApplication`. Use `setGlobalPrefix('api', { exclude: ['health/live', 'health/ready'] })` and `enableVersioning({ type: URI, defaultVersion: '1' })`. T009 uses version-neutral health metadata; verify the exclusion through a test-only `VERSION_NEUTRAL` fixture. Prove old unprefixed/unversioned fixture paths do not alias the versioned API.
5. In HttpModule `onModuleInit`, mount a root fallback through `HttpAdapterHost` that forwards `NotFoundException` so every unmatched route anywhere (including `/`, `/?token=…`, `/unknown`, `/api/v1/unknown`, wrong methods) reaches the singleton APP_FILTER, while controllers and excluded health paths still win.
6. In LoggingModule, keep one shared Pino logger, set nestjs-pino `useExisting: true` and export a single pino-http middleware provider built from the same parameters (no second pino instance or pretty worker, no double access log). `configureHttp` mounts it with `app.use(...)` before the parsers so every request, including 413/400 parser failures and non-`/api` 404s, carries `req.id`, the `x-request-id` header and one access log.
7. Extend [runtime validation](../../../../apps/backend/src/platform/config/runtime-config.validation.ts) with BODY_LIMIT default `100kb`: fully matched canonical positive integer followed by lowercase `kb` or `mb`. The resolved size must be <= 5 MiB (inclusive upper ceiling), using 1 kb = 1024 bytes and 1 mb = 1024 kb (body-parser/`bytes` semantics). Accept `5mb` and `5120kb`; reject `5121kb`, `6mb` and anything larger. Reject explicit empty, zero, leading zeros, signs, fractions, spaces, uppercase units and trailing junk. All invalid or above-limit settings fail startup before listening with a fixed safe diagnostic naming `BODY_LIMIT`, never the supplied value (TD-060).
8. Use `NestExpressApplication.useBodyParser('json', { limit })` and `useBodyParser('urlencoded', { limit, extended: true })` with the validated setting, after the logging middleware; registering both by name prevents Nest's default parsers from preempting the configured limit. Prove parser-level failures (413, malformed JSON 400, 415) traverse the global Problem Details boundary and retain correlation.
9. Update necessarily affected existing tests (fixture paths to `/api/v1`, `BODY_LIMIT` in environment resets, 5xx log context moved from `ExceptionsHandler` to the filter, stage/bootstrap stubs and typed config helpers) without weakening their assertions. Extend [environment example](../../../../apps/backend/.env.example), [setup record](../../setup/backend-scaffold.md) and backend instructions for BODY_LIMIT, versioning, schema usage and the error contract. Maintain JSDoc, files at most 500 lines, and named-only Nest module imports.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Validation](../../../tdrs/012-input-validation.md), [foundation](../../../tdrs/020-backend-foundation-setup.md), [technical register](../../../tdrs/decisions.md) | TD-067/TD-068/TD-069 | Updated 2026-12-01: built-in pipe, API/errors contract and BODY_LIMIT with the inclusive 5 MiB ceiling. Updated 2026-12-07: approved wire contract, `defaultVersion: '1'`, root 404 fallback, urlencoded `extended: true`, pino-http before parsers via `useExisting`. |
| [Security](../../../tdrs/008-security-and-rate-limiting.md), [OWASP](../../../tdrs/014-owasp-security-coverage.md) | SEC-01 | Updated: JSON/urlencoded limit, `extended: true`, correlated 413 evidence mapping; not implemented control closure. |
| [Architecture](../../architecture/002-backend-architecture.md), [TDR index](../../../tdrs/README.md), [Engineering](../../README.md), [Task index](../README.md) | HTTP phase | Updated: owning module/enhancer/entry boundaries, logging middleware placement, T005 Merged and T006 In Progress status. |
| [PRD index](../../../prds/README.md), [product register](../../../prds/decisions.md), PRD-001–005 | Product scope | No updates required: transport conventions do not change business rules or bilingual interface requirements; localization strategy is not selected here. |
| [Testing](../../../tdrs/010-testing-strategy.md), [versions](../../../tdrs/019-dependency-version-policy.md), [setup record](../../setup/backend-scaffold.md) | Existing policy/history | No updates required now: no dependency is added; implementation records actual checks and updates delivered setup examples. |

### Verification

Planned TD-061: meaningful Red before each authored envelope, validation, path/version, routing, ordering or size-limit behavior; minimum Green/refactor/repeat. Bounded generation and test-controller enablement stop at executable assertions; no shipped demonstration routes. Unit tests cover safe mapping/config rules, the code allowlist and caps; real Nest HTTP tests cover body/query/param schemas, 400/404/413/415/500 contracts, media type, `type`/`title`/`instance`, requestId/header equality, single access log per request including parser failures and non-`/api` 404s, missing/internal-detail and reflection sentinels (URL, unrecognized keys, regexes, JSON fragments), and both parsers at/below/above a configured size. Test valid `100kb`/`1mb` and inclusive-ceiling values `5mb`/`5120kb`; reject `5121kb`/`6mb` and larger values, including very large canonical integers. Verify invalid syntax and above-limit settings fail startup before listening with fixed safe diagnostics naming `BODY_LIMIT` and never printing the supplied value. Retain process precedence coverage. Built startup tests retain fail-before-listen and safe bind failures. Check the reserved health exclusion through a test-only neutral fixture until T009 supplies real endpoints.

Run `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test`, `pnpm backend:test:e2e`.

## Acceptance Criteria

- API fixtures use `/api/v1/...` (`defaultVersion: '1'`); no product/demo endpoint is added and health exclusions are reserved.
- StandardSchemaValidationPipe and the Problem Details filter are DI-owned APP_PIPE/singleton APP_FILTER providers, not global instances in main.
- Errors follow the approved wire contract: RFC 9457 fields/media type, hybrid `type`, `instance: urn:uuid:<requestId>`, requestId equal to `x-request-id`, capped `errors` with the closed code allowlist and fixed messages, fixed per-status detail; no URL, input, key, pattern, parser fragment, internal 5xx detail or stack is disclosed; custom 4xx detail only through `ProblemDetailsException`.
- Every unmatched route, inside or outside `/api`, returns correlated, access-logged 404 Problem Details.
- pino-http runs before the parsers through LoggingModule's single middleware; parser failures keep requestId, header and one access log.
- BODY_LIMIT defaults to `100kb` with the approved strict syntax and inclusive 5 MiB ceiling (1 kb = 1024 bytes; 1 mb = 1024 kb): `5mb`/`5120kb` accepted, `5121kb`/`6mb` and larger rejected before listening with a fixed safe diagnostic naming `BODY_LIMIT`, never its supplied value. It applies to both parsers (urlencoded `extended: true`), and oversize payloads yield correlated 413 Problem Details.
- Documentation, tests and Nest-first/named-import/JSDoc/500-line constraints agree with delivered behavior.

## Sources and Related Tasks

- [Task index](../README.md); dependency: [T005](T005-logging.md), Completed and Merged (PR #1, merge `e378810`, verified as ancestor of `main` on 2026-12-07). [T007](T007-security-cors.md) follows; [T009](T009-health.md) supplies health.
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
| Error `type` | Hybrid: about:blank + reason-phrase title; urn:mini-library:problem:validation-error / "Validation Failed" for validation | owner answer, 2026-12-07 conversation; TD-068 refinement |
| Error `instance` | urn:uuid:&lt;requestId&gt; | owner answer, 2026-12-07 conversation; TD-068 refinement |
| Validation `errors` | {path (dot), code (closed allowlist), message (fixed per code)}; fixed detail; no location; object param schemas; caps 25/16/128 with errorsTruncated | owner answers, 2026-12-07 conversation; TD-068 refinement |
| 4xx detail | Fixed per status; custom detail only via ProblemDetailsException (4xx) | owner answer, 2026-12-07 conversation; TD-068 refinement |
| Unmatched routes | 404 Problem Details + x-request-id + access log for all paths, via HttpModule onModuleInit root fallback | owner answers, 2026-12-07 conversation; TD-068 refinement |
| Default version | enableVersioning defaultVersion '1'; health VERSION_NEUTRAL | owner answer, 2026-12-07 conversation; TD-068 refinement |
| urlencoded | extended: true (owner choice over the advisor's extended: false recommendation) | owner answer, 2026-12-07 conversation; TD-069 refinement |
| Logging order | LoggingModule single pino-http middleware (nestjs-pino useExisting: true) mounted via app.use before useBodyParser | owner answer, 2026-12-07 conversation; TD-067/TD-069 refinement |
| Branch timing | Create task branch from clean main first, then carry readiness/doc-sync edits in it | owner answer, 2026-12-07 conversation; TD-073 |

## Open Questions

None — all planning and 2026-12-07 contract/mechanism decisions resolved.

## Implementation Record

- Updated: 2026-12-07.
- Entry readiness: Task and index were Blocked solely on T005 delivery. On 2026-12-07 T005 was verified Completed/Merged (`origin/feat/T005-operational-logging` is an ancestor of `main`; T005 artifacts present under `apps/backend/src/platform/logging` and `platform/http`). Revalidation found unsettled wire-contract and mechanism details; the owner resolved them (Decisions rows dated 2026-12-07) and the documents were synchronized, returning the plan to Ready under TD-063 before entry.
- Git / Delivery: Base branch `main` (clean tree, `git fetch origin --prune` done, up to date with `origin/main`, no unmerged task branches); Branch `feat/T006-http-foundation`; Delivery `—` (not committed or pushed; hand off to `submit-task`). By owner answer the branch was created before the readiness/doc-sync edits so they travel with the task.
- Progress: Delivered all approved scope. No dependencies added (`package.json`/`pnpm-lock.yaml` unchanged). Bounded generation from `apps/backend`: `pnpm exec nest generate module platform/http --flat --no-spec --no-interactive` (CLI exit 0: `CREATE src/platform/http.module.ts`, `UPDATE src/app.module.ts`), then relocated to `src/platform/http/http.module.ts`.
- Changed paths: [configure-http](../../../../apps/backend/src/platform/http/configure-http.ts) (`configureHttp`: logging middleware, json/urlencoded `useBodyParser` with `BODY_LIMIT`, `api` prefix excluding health, URI versioning `defaultVersion: '1'`), [HttpModule](../../../../apps/backend/src/platform/http/http.module.ts) (APP_PIPE `StandardSchemaValidationPipe` with `ValidationException` factory, APP_FILTER, root 404 fallback in `onModuleInit`), [filter](../../../../apps/backend/src/platform/http/problem-details.filter.ts), [mapping](../../../../apps/backend/src/platform/http/problem-details.mapping.ts), [ProblemDetailsException](../../../../apps/backend/src/platform/http/problem-details.exception.ts), [validation errors](../../../../apps/backend/src/platform/http/validation-errors.ts), [ValidationException](../../../../apps/backend/src/platform/http/validation.exception.ts), [logging module](../../../../apps/backend/src/platform/logging/logging.module.ts) and [token](../../../../apps/backend/src/platform/logging/logging.tokens.ts) (single exported pino-http middleware), [registration](../../../../apps/backend/src/platform/logging/logging.registration.ts) (`useExisting: true`), [runtime config](../../../../apps/backend/src/platform/config/runtime-config.validation.ts) (`BODY_LIMIT`), [application stages](../../../../apps/backend/src/platform/bootstrap/application-stages.ts) (`NestExpressApplication`, `configureApplication` calls `configureHttp`), [AppModule](../../../../apps/backend/src/app.module.ts); unit specs beside sources; E2E `test/http.e2e-spec.ts`, `test/http-parsers.e2e-spec.ts`, `test/http-request.ts` helper and updated `app`, `bootstrap`, `runtime-config`, `startup` E2E specs.
- Applied implementation decisions (Debater-agreed, within the approved contract; not new owner decisions): validation issues whose path exceeds 16 segments or 128 characters are dropped (no partial paths) and set `errorsTruncated: true`; `ProblemDetailsException` throws `RangeError` at construction for non-integer or non-4xx statuses, with `mapProblem` keeping a `< 500` defense-in-depth check; null path segments are tolerated.
- Acceptance evidence:
  - `/api/v1` fixtures, `defaultVersion: '1'`, health exclusion via a test-only VERSION_NEUTRAL fixture, unprefixed/unversioned paths not aliased; no product route in `src` → `http.e2e-spec.ts` → passing.
  - DI-owned APP_PIPE/singleton APP_FILTER; no `app.useGlobal*` → `http.module.ts`, `http.e2e-spec.ts` → passing.
  - Wire contract (problem+json, hybrid `type`/`title`, `instance` = `urn:uuid:<requestId>` = `x-request-id`, capped `errors` allowlist/fixed messages, `invalid_key` segment drop, fixed per-status detail, reflection sentinels absent, 5xx internals hidden, custom 4xx only via `ProblemDetailsException`) → `validation-errors.spec.ts`, `problem-details.*.spec.ts`, `http.e2e-spec.ts`, Supertest `GET /` in `app.e2e-spec.ts` → passing.
  - Every unmatched route inside/outside `/api` (including wrong methods and `/?token=`) returns correlated, access-logged 404 Problem Details → `http.e2e-spec.ts`, `app.e2e-spec.ts` → passing.
  - Logging before parsers; 413/malformed-JSON/415 keep requestId, header and exactly one access log → `http.e2e-spec.ts`, `http-parsers.e2e-spec.ts` → passing.
  - `BODY_LIMIT` default `100kb`, strict syntax, `5mb`/`5120kb` accepted, `5121kb`/`6mb`/huge integers rejected before listening with the fixed diagnostic and no supplied value; limits applied to json and urlencoded (`extended: true`) at/below/above the configured value, including a test app created without `bodyParser: false` → `runtime-config.validation.spec.ts`, `bootstrap`/`runtime-config`/`startup` E2E, `http-parsers.e2e-spec.ts` → passing.
- Development method: TD-061 per behavior by the implementer (Codex, gpt-6.1-sol), meaningful Red then Green: envelope/media type (received `application/json`), issue mapping/caps (received `errors: []`), body/query/param validation (`expected 201 to be 400`), prefix/versioning (unexpected 404s), root fallback (received `text/html`), logging before parsing (request ID `undefined`), BODY_LIMIT default/syntax/ceiling (`expected undefined to be '100kb'`), parser boundaries/malformed JSON (`expected 201 to be 413`), closed code allowlist, custom 4xx restriction (did not throw), parser-cause log suppression (logged `SENTINEL`), null path segment (`TypeError`). Already-satisfied additional coverage (HTTP caps, config/startup integration) started Green and is disclosed. TD-062 order followed (envelope/filter → validation → prefix/versioning/root 404 → logging before parsers → BODY_LIMIT/parsers → docs).
- Validation/reviews: Orchestrator ran on Node 26.13.1 after the final change: `pnpm lint` pass; `pnpm format:check` pass; `pnpm backend:typecheck` pass; `pnpm backend:build` pass; `pnpm backend:test` 203 passed (14 files); `pnpm backend:test:e2e` 135 passed (8 files). Independent review round 1 (separate read-only reviewer, Antigravity gemini-4-neon-high): REQUEST_CHANGES — the `GET /` test had been moved off Supertest (the repository's only Supertest test, TDR-010/TDR-020) with duplicate/tautological assertions; non-blocking: hardcoded port in a startup test, stale `configureApplication` JSDoc, null path segment guard, sandbox note in the setup record. Task stayed In Progress; all fixed (null guard with failing test first), gates re-run (counts above). Independent review round 2 (same reviewer, covering the fixes): APPROVE, AC 1–7 PASS, no blocking findings.
- Non-blocking observations: `PinoLogger.assign` is verified inside `runInContext` rather than from a live HTTP route (ALS request context under `useExisting: true` is verified by HTTP E2E and nestjs-pino 5.3.2 source); T007's plan text still refers to T006's "planned" platform/http setup and should be refreshed when T007 is groomed.
- Documentation: Updated [backend README](../../../../apps/backend/README.md), [.env.example](../../../../apps/backend/.env.example) (`BODY_LIMIT`) and [setup record](../../setup/backend-scaffold.md) (generation command, delivered behavior, final counts). Implementation status synchronized to T006 Completed / implemented on 2026-12-07 in [decision register](../../../tdrs/decisions.md) (TD-068, TD-069 rows), [input validation](../../../tdrs/012-input-validation.md), [foundation](../../../tdrs/020-backend-foundation-setup.md), [security](../../../tdrs/008-security-and-rate-limiting.md), [OWASP coverage](../../../tdrs/014-owasp-security-coverage.md), [TDR index](../../../tdrs/README.md), [Engineering README](../../README.md), [architecture](../../architecture/002-backend-architecture.md) and the [task index](../README.md). PRDs unaffected.
- Blockers: None.
- Result: Completed — all acceptance criteria, required checks, documentation and independent review passed (automatic TD-063 transition). Delivery remains `—` until `submit-task`.
- Delivery (2026-12-08, `submit-task`): work commit d6276ac pushed to `origin/feat/T006-http-foundation`; Draft PR #2 opened against target `main` (https://github.com/islamshalaby/Mini-library/pull/2); Delivery set to PR Open.
