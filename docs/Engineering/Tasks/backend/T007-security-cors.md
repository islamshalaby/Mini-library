# T007 — Enable Nest security headers and restricted CORS

Created: 2026-12-01
Status: Completed
Delivery: Merged
Base branch: main
Branch: feat/T007-security-cors
Target branch: main
PR: #3 (https://github.com/islamshalaby/Mini-library/pull/3)
Merged commit: dd9dec1e8a41e365e0fa9cfab50aad876b9f8731
Merged at: 2026-12-26T11:08:06Z

## What

### Problem

The [current HTTP setup](../../../../apps/backend/src/platform/http/configure-http.ts) (invoked by `configureApplication` in [application-stages.ts](../../../../apps/backend/src/platform/bootstrap/application-stages.ts)) configures `pino-http` logging, JSON/urlencoded body limits, global `/api` prefix, and URI v1 versioning, while `HttpModule` owns validation and RFC 9457 Problem Details. Neither a security-header policy nor a restricted CORS policy is configured yet, and Express still emits its default `X-Powered-By: Express` header. TD-029 was previously a proposal; the owner has approved Nest's built-in security headers and an explicit configurable origin allowlist.

### Current and desired behavior

Current (revalidated 2026-12-21 after T006 delivery): `configureHttp(app)` registers `HTTP_LOGGING_MIDDLEWARE` (`pino-http`), `useBodyParser('json' | 'urlencoded')`, `setGlobalPrefix('api', { exclude: ['health/live', 'health/ready'] })`, and `enableVersioning({ type: URI, defaultVersion: '1' })`; `runtimeConfigSchema` in [runtime-config.validation.ts](../../../../apps/backend/src/platform/config/runtime-config.validation.ts) validates `PORT`, `BODY_LIMIT`, `HOST`, `NODE_ENV`, and `LOG_LEVEL` with no `CORS_ORIGINS` setting; responses carry no security headers, include `X-Powered-By: Express`, and have no CORS configuration.

Desired:
- Nest built-in `app.useSecurityHeaders()` with its full Helmet-8-compatible defaults untouched (12 security headers + `X-Powered-By` removal and Express `x-powered-by` disable), no `helmet` dependency.
- `RuntimeConfigModule`/Zod validates `CORS_ORIGINS` as a comma-separated list of exact `http`/`https` origins (defaulting to an empty allowlist `[]` only when absent; explicit empty `CORS_ORIGINS=` rejected under TD-060; optional spaces around commas trimmed; duplicates deduplicated; wildcards `*`, `null`, non-`http(s)` schemes, paths/trailing slashes, query strings, fragments, userinfo, and empty comma segments rejected before listening with a fixed safe diagnostic naming `CORS_ORIGINS` and never its value).
- `app.enableCors(...)` configured from `ConfigService` in `configureHttp(app)` after `HTTP_LOGGING_MIDDLEWARE` and `app.useSecurityHeaders()`, and before `useBodyParser(...)`:
  - When `CORS_ORIGINS` is empty: `origin: false` (no CORS headers, no `204` interception of `OPTIONS`).
  - When `CORS_ORIGINS` is non-empty: exact-match callback backed by a `Set` of validated origins, `credentials: false`, default methods (`GET,HEAD,PUT,PATCH,POST,DELETE`), explicit `allowedHeaders: ['Content-Type', 'Accept', 'X-Request-Id']`, and `exposedHeaders: ['x-request-id']`. Allowed origins receive `Access-Control-Allow-Origin: <origin>`, `Vary: Origin`, `Access-Control-Expose-Headers: x-request-id`, and `204` preflights with allowed methods/headers; disallowed origins receive no CORS headers and fall through to Nest routing (yielding correlated 404 Problem Details on unmatched `OPTIONS`).
- Credentials policy remains deferred to sessions and is not enabled by this task.

### Example

- Starting state: Backend running with [configure-http.ts](../../../../apps/backend/src/platform/http/configure-http.ts) and [runtime-config.validation.ts](../../../../apps/backend/src/platform/config/runtime-config.validation.ts) after T006 delivery, and an illustrative browser origin `https://reader.example` plus disallowed origin `https://other.example`.
- Action or input: Actual `GET`/`POST` requests (including malformed/oversize parser errors and unmatched 404s) and `OPTIONS` preflights with `Origin: https://reader.example`, `Origin: https://other.example`, or no `Origin`, plus startup with invalid `CORS_ORIGINS` values (`""`, `"*"`, `"https://reader.example/"`, `"ftp://reader.example"`, `"https://reader.example,"`).
- Current behavior: No security headers are emitted, `X-Powered-By: Express` is present, no CORS policy is wired, and `CORS_ORIGINS` is ignored as an unrelated environment variable.
- Approved desired outcome:
  - With `CORS_ORIGINS` absent (default `[]`): every response (2xx, 4xx/413/404, 5xx) carries Nest's 12 built-in security headers and omits `X-Powered-By`; no `Access-Control-Allow-Origin` header is emitted; `OPTIONS` is not intercepted as `204` and returns correlated 404 Problem Details with security headers.
  - With `CORS_ORIGINS=https://reader.example`: `https://reader.example` receives `Access-Control-Allow-Origin: https://reader.example`, `Vary: Origin`, `Access-Control-Expose-Headers: x-request-id` (on normal responses and parser/application Problem Details errors), and `204` on `OPTIONS` preflights with `Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE` and `Access-Control-Allow-Headers: Content-Type,Accept,X-Request-Id` — never `Access-Control-Allow-Credentials` and never `*`; `https://other.example` receives no CORS headers and falls through on `OPTIONS` to correlated 404 Problem Details with security headers.
  - With explicit empty `CORS_ORIGINS=` or any malformed entry: startup fails before listening with a fixed safe diagnostic naming `CORS_ORIGINS` and never printing the supplied value.
- Sources: [TD-029/TD-069](../../../tdrs/008-security-and-rate-limiting.md), [TD-060](../../../tdrs/020-backend-foundation-setup.md), owner answers (2026-12-01 and 2026-12-21 conversations). CORS is not authentication and does not block non-browser HTTP requests.

### Scope

- Included: built-in Nest `useSecurityHeaders()`, `CORS_ORIGINS` Zod schema validation/normalization in `RuntimeConfigModule`, `enableCors(...)` wiring and middleware ordering in `configureHttp`, unit/E2E/startup tests (plus adding `CORS_ORIGINS` to existing test environment resets), and setup/env documentation updates.
- Excluded: frontend HTML/CSP setup, sessions/credentials decisions, CSRF, throttler policy/storage, proxy trust, and deployment hardening.

## Why

The owner approved backend security defaults before database/health and business routes, without adding redundant platform packages (`helmet`). Placing security headers and CORS in `configureHttp` after request correlation and before body parsers ensures preflights and parser failures (413/400/415) stay correlated, access-logged, protected with security headers, and readable by allowed cross-origin frontends (including `x-request-id` exposure).

## How

### Architecture consultation

Owner answer (2026-12-01 conversation) resolved TD-029 as Approved (Nest built-in `app.useSecurityHeaders()`, no `helmet`) and TD-069 (`CORS_ORIGINS` allowlist via `RuntimeConfigModule`/`ConfigService` and `app.enableCors`). Owner answers (2026-12-21 grooming consultation, verified against installed `@nestjs/core@12.6.3`, `@nestjs/platform-express@12.6.3`, `cors@2.8.6`, and WHATWG Fetch CORP rules) settled the exact `CORS_ORIGINS` syntax/empty-value rule, `cors@2.8.6` empty/disallowed-origin handling, explicit `allowedHeaders`/`exposedHeaders`, and middleware order.

Extend existing [runtime-config.validation.ts](../../../../apps/backend/src/platform/config/runtime-config.validation.ts) and [configure-http.ts](../../../../apps/backend/src/platform/http/configure-http.ts); `configureApplication(app)` in [application-stages.ts](../../../../apps/backend/src/platform/bootstrap/application-stages.ts) continues invoking `configureHttp(app)` and `main.ts` remains unchanged (TD-072). Use Nest's `app.useSecurityHeaders()` and `app.enableCors(...)` directly—no `helmet` dependency and no custom Express middleware (TD-064). Keep imports named-only (TD-048), JSDoc meaningful (TD-018), and files at most 500 lines (TD-017/TD-065).

### Database impact

Classification: None.

Headers and origin admission introduce no database connections, queries, schema, migrations, records, transactions, or retention changes. Sessions remain outside scope.

### Security headers and CORS contract (approved 2026-12-01, refined 2026-12-21)

- **Security headers:** Call `app.useSecurityHeaders()` with default options (exact Helmet-8-compatible defaults verified in `@nestjs/core@12.6.3` `security-headers.js`):
  - Sets: `Content-Security-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin` (WHATWG Fetch enforces CORP on `no-cors` requests and does not block `mode: 'cors'` API fetches), `Origin-Agent-Cluster: ?1`, `Referrer-Policy: no-referrer`, `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `X-Content-Type-Options: nosniff`, `X-DNS-Prefetch-Control: off`, `X-Download-Options: noopen`, `X-Frame-Options: SAMEORIGIN`, `X-Permitted-Cross-Domain-Policies: none`, `X-XSS-Protection: 0`.
  - Removes `X-Powered-By` and disables Express `x-powered-by`.
- **`CORS_ORIGINS` runtime config:**
  - Absent/unset → `[]` (typed `readonly string[]` or `string[]` in `RuntimeConfig`).
  - Explicit empty `""` or whitespace-only → rejected before listening with fixed safe diagnostic naming `CORS_ORIGINS`, never printing the supplied value (TD-060).
  - Format: comma-separated list of exact `http` or `https` origins; trim optional ASCII spaces around commas; reject empty comma segments (`"a,"`, `",a"`, `"a,,b"`), control characters/newlines, wildcards (`*`), `null`, non-`http:`/`https:` schemes, userinfo (`user:pass@host`), paths (including trailing `/` such as `https://example.com/`), query strings (`?`), fragments (`#`), and embedded whitespace.
  - Validate via strict origin parsing so the trimmed entry contains only `scheme://host[:port]` (exact origin with no path/query/hash/userinfo), normalize each origin to canonical `new URL(entry).origin`, and deduplicate exact duplicates while preserving order.
- **Middleware order in [configure-http.ts](../../../../apps/backend/src/platform/http/configure-http.ts):**
  1. `app.use(app.get(HTTP_LOGGING_MIDDLEWARE))` (`pino-http` — correlates and access-logs every request including `OPTIONS` preflights and parser failures)
  2. `app.useSecurityHeaders()` (applies security headers to every response including preflights, parser errors, 404s, and 500s)
  3. `app.enableCors(...)` (runs before body parsers so preflights short-circuit cleanly and allowed-origin parser failures `413`/`400`/`415` still carry CORS headers)
  4. `app.useBodyParser('json', { limit })` and `app.useBodyParser('urlencoded', { limit, extended: true })`
  5. `app.setGlobalPrefix('api', { exclude: ['health/live', 'health/ready'] })` and `app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' })`
- **`enableCors(...)` policy:**
  - When `CORS_ORIGINS` is empty (`[]`): `app.enableCors({ origin: false })` — `cors@2.8.6` calls `next()` without setting CORS headers or intercepting `OPTIONS` with `204`.
  - When `CORS_ORIGINS` is non-empty: construct a `Set(allowedOrigins)` and pass:
    - `origin: (requestOrigin, callback) => callback(null, typeof requestOrigin === 'string' && allowed.has(requestOrigin))` (exact match only; allowed origins get `Access-Control-Allow-Origin: <requestOrigin>` and `Vary: Origin`; disallowed or absent `Origin` skips CORS headers and falls through to Nest routing, returning correlated 404 Problem Details on unmatched `OPTIONS` without `204` or header reflection),
    - `credentials: false`,
    - `methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE']`,
    - `allowedHeaders: ['Content-Type', 'Accept', 'X-Request-Id']`,
    - `exposedHeaders: ['x-request-id']`.

### Technical steps

Construction-order rationale under TD-062: reuse owner-approved `T003 → T004 → T010 → T005 → T006 → T007 → T008 → T009`. T006 established `configureHttp`, parsers, and Problem Details so security headers and CORS can now be wired in the shared HTTP boundary and verified on normal, preflight, and error responses before database/health arrive. Within T007, drive `CORS_ORIGINS` config parsing/validation first (unit + config/bootstrap/startup fail-fast), then wire `useSecurityHeaders()` and `enableCors(...)` in `configureHttp` and drive real HTTP/preflight/error behavior through E2E tests.

1. Revalidate T006 delivery and installed `@nestjs/core@12.6.3` / `cors@2.8.6` interfaces (verified during 2026-12-21 grooming). Confirm no `helmet` dependency is added.
2. Extend [runtime-config.validation.ts](../../../../apps/backend/src/platform/config/runtime-config.validation.ts) with `CORS_ORIGINS` following the approved syntax, strict `http`/`https` exact-origin check, canonical `URL.origin` normalization, deduplication, absent-only `[]` default, and TD-060 safe fixed diagnostic in `safeReasons`. Keep the schema backend-private.
3. Add `CORS_ORIGINS` to the environment-reset lists and typed config helpers in affected existing tests ([runtime-config.validation.spec.ts](../../../../apps/backend/src/platform/config/runtime-config.validation.spec.ts), [logging.registration.spec.ts](../../../../apps/backend/src/platform/logging/logging.registration.spec.ts), [runtime-config.e2e-spec.ts](../../../../apps/backend/test/runtime-config.e2e-spec.ts), [bootstrap.e2e-spec.ts](../../../../apps/backend/test/bootstrap.e2e-spec.ts), [startup.e2e-spec.ts](../../../../apps/backend/test/startup.e2e-spec.ts), [app.e2e-spec.ts](../../../../apps/backend/test/app.e2e-spec.ts), [http.e2e-spec.ts](../../../../apps/backend/test/http.e2e-spec.ts), [http-parsers.e2e-spec.ts](../../../../apps/backend/test/http-parsers.e2e-spec.ts)) without weakening existing assertions, and add config precedence + built-process fail-before-listen coverage for invalid `CORS_ORIGINS`.
4. Extend [configure-http.ts](../../../../apps/backend/src/platform/http/configure-http.ts) to call `app.useSecurityHeaders()` and `app.enableCors(...)` from validated `ConfigService` in the approved middleware order (after `HTTP_LOGGING_MIDDLEWARE`, before `useBodyParser`). Add small cohesive helper(s) under `apps/backend/src/platform/http/` if helpful to keep `configure-http.ts` concise and unit-testable.
5. Add real Nest HTTP E2E tests (e.g., `apps/backend/test/http-security-cors.e2e-spec.ts`) covering all 12 built-in security headers + absence of `X-Powered-By` on 2xx, 400 validation, 404 unmatched, 413 oversize parser error, 500 unexpected error, and 204 preflight responses; empty allowlist default (no ACAO, `OPTIONS` returns correlated 404 Problem Details, not 204); explicit allowed origins (exact match, multiple origins, `Vary: Origin`, `Access-Control-Expose-Headers: x-request-id`, `204` preflight with explicit methods and `allowedHeaders`, parser `413` still carries ACAO for allowed origin, no `Access-Control-Allow-Credentials`, never `*`); disallowed origins and requests with no `Origin` (no ACAO, disallowed `OPTIONS` falls through to correlated 404 Problem Details without reflecting `Access-Control-Request-Headers`); and single `pino-http` access log + `x-request-id` correlation on preflights.
6. Update [apps/backend/.env.example](../../../../apps/backend/.env.example), [apps/backend/README.md](../../../../apps/backend/README.md), and [backend-scaffold.md](../../setup/backend-scaffold.md) with `CORS_ORIGINS` format/examples, absent-only empty default, explicit-empty rejection, security headers summary, and deferred credentials. Preserve JSDoc, 500-line limits, named-only module imports, and TD-072 stage-composed `main.ts`.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Security](../../../tdrs/008-security-and-rate-limiting.md), [technical register](../../../tdrs/decisions.md) | TD-029/TD-069 | Updated 2026-12-01 (TD-029 Approved; Nest headers/no Helmet; CORS allowlist). Updated 2026-12-21: refined TD-069 with owner-approved `CORS_ORIGINS` syntax/empty rejection, `origin: false`/exact-match `Set` callback behavior, explicit `allowedHeaders`/`exposedHeaders`, and middleware order. |
| [Foundation](../../../tdrs/020-backend-foundation-setup.md), [TDR index](../../../tdrs/README.md) | TD-029/TD-069, T006–T007 status | Updated 2026-12-21: synchronized `CORS_ORIGINS` rules and reflected T006 Merged (PR #2) / T007 Ready status. |
| [Architecture](../../architecture/002-backend-architecture.md), [Engineering](../../README.md), [Task index](../README.md) | HTTP phase, T007 Ready | Updated 2026-12-21: synchronized T006 Merged (PR #2), T007 Ready (Delivery `—`), and `configureHttp` middleware order. |
| [OWASP](../../../tdrs/014-owasp-security-coverage.md) | TD-029/SEC-19 | Reviewed 2026-12-21; no update required: already states Nest built-in `useSecurityHeaders` planned in T007 without claiming implementation closure. |
| [PRD index](../../../prds/README.md), [product register](../../../prds/decisions.md), PRD-001–005, [ERD](../../database/database.md) | Product/DB scope | Reviewed 2026-12-21; no updates required: HTTP headers and CORS do not change business rules, bilingual/SEO requirements, or the approved TD-055 schema. |
| [Testing](../../../tdrs/010-testing-strategy.md), [versions](../../../tdrs/019-dependency-version-policy.md), [setup record](../../setup/backend-scaffold.md) | Existing policies/history | No updates required during grooming: no dependency is added; implementation records actual checks and updates delivered setup examples. |

### Verification

Planned TD-061: meaningful Red before each authored config validation/normalization, header wiring, middleware ordering, and CORS allowlist/preflight behavior; minimum Green/refactor/repeat. Unit tests cover absent default `[]`, single/multiple comma-separated `http`/`https` origins, space trimming around commas, deduplication, canonical origin normalization, and rejection of explicit empty `""`, whitespace-only, `*`, `null`, non-`http(s)` schemes, paths/trailing slash, query/fragment, userinfo, empty comma segments, and sentinel inputs without echoing supplied values. Config integration and built-process startup tests verify process-over-file precedence and fail-before-listen with fixed value-free diagnostics naming `CORS_ORIGINS`. Real Nest HTTP E2E tests verify all 12 default security headers + absent `X-Powered-By` on 2xx/400/404/413/500/204 responses, empty allowlist behavior, allowed vs disallowed vs no-Origin actual and `OPTIONS` preflight requests, `Access-Control-Expose-Headers: x-request-id`, explicit `allowedHeaders`, no wildcard or credentials activation, allowed-origin parser error readability, and preflight correlation/logging. Existing built-in behavior (such as Nest's default header values once `useSecurityHeaders()` is enabled) may start Green honestly once wired; do not disable CSP globally to bypass a test.

Planned commands (not executed during grooming): `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test`, `pnpm backend:test:e2e`.

## Acceptance Criteria

- Backend calls Nest built-in `app.useSecurityHeaders()` with default Helmet-8-compatible options, no `helmet` dependency, and no duplicated header middleware; responses across 2xx, 400, 404, 413, 500, and 204 preflights include the 12 default security headers and omit `X-Powered-By`.
- `RuntimeConfigModule` validates `CORS_ORIGINS` via Zod: absent defaults to `[]`; explicit empty `""` and any malformed entry (wildcard, `null`, non-`http(s)`, path/trailing slash, query, fragment, userinfo, empty comma segment) fail startup before listening with a fixed safe diagnostic naming `CORS_ORIGINS` and never printing its value; valid comma-separated origins are trimmed around commas, normalized to canonical `URL.origin`, and deduplicated.
- `configureHttp(app)` wires `HTTP_LOGGING_MIDDLEWARE` → `app.useSecurityHeaders()` → `app.enableCors(...)` → `useBodyParser('json' | 'urlencoded')` → prefix/versioning; `ConfigService` owns reading `CORS_ORIGINS`.
- With empty `CORS_ORIGINS`, `enableCors({ origin: false })` emits no CORS headers and does not intercept `OPTIONS` with `204` (unmatched `OPTIONS` returns correlated 404 Problem Details with security headers).
- With non-empty `CORS_ORIGINS`, only exact allowlisted origins receive `Access-Control-Allow-Origin: <origin>`, `Vary: Origin`, `Access-Control-Expose-Headers: x-request-id`, and `204` preflights with `GET,HEAD,PUT,PATCH,POST,DELETE` and `Content-Type,Accept,X-Request-Id` (including CORS headers on allowed-origin parser/application errors); disallowed origins and requests without `Origin` receive no CORS headers and fall through on `OPTIONS` to correlated 404 Problem Details without reflecting `Access-Control-Request-Headers`; `Access-Control-Allow-Credentials` and `*` are never emitted.
- Credentials/session/CSRF/frontend HTML decisions remain explicitly deferred and are not silently enabled.
- Documentation, `.env.example`, tests, and Nest-first/named-import/JSDoc/500-line/TD-072 `main.ts` rules agree with delivered behavior.

## Sources and Related Tasks

- [Task index](../README.md); dependency: [T006](T006-http-foundation.md), Completed and Merged (PR #2, merge `b8e7abb`, verified on `main` on 2026-12-21). [T008](T008-database.md) follows.
- Previous-task review: [T001](T001-backend-workspace-scaffold.md)/[T002](T002-backend-runtime-configuration.md) excluded security integrations; [T006](T006-http-foundation.md) delivered `configure-http.ts`, parsers, and Problem Details without headers or CORS.
- [Security TDR](../../../tdrs/008-security-and-rate-limiting.md), [Backend foundation TDR](../../../tdrs/020-backend-foundation-setup.md), [Code standards](../../../tdrs/005-clean-architecture-and-code-standards.md), [Lifecycle](../../../tdrs/021-task-lifecycle-and-completion.md).

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Headers | TD-029 Approved: Nest built-in `app.useSecurityHeaders()` with full Helmet-8-compatible defaults, no Helmet; frontend HTML separate | owner answer, 2026-12-01 conversation; verified against `@nestjs/core@12.6.3` on 2026-12-21 |
| CORS allowlist | RuntimeConfigModule/Zod `CORS_ORIGINS` allowlist, default empty; credentials later with sessions | owner answer, 2026-12-01 conversation; TD-069 |
| Order | After T006 HTTP foundation, before database | owner answer, 2026-12-01 conversation; TD-062 |
| `CORS_ORIGINS` syntax & empty value (Q1) | Comma-separated exact `http`/`https` origins (no paths/trailing slash/query/fragment/userinfo/`*`/`null`/empty segments), reject explicit empty `CORS_ORIGINS=` (TD-060), default `[]` only when absent, trim spaces around commas, normalize to `URL.origin`, deduplicate | owner answer, 2026-12-21 grooming consultation; TD-069/TD-060 refinement |
| Empty allowlist & disallowed `OPTIONS` (Q2) | `enableCors({ origin: false })` when empty; exact-match `Set` callback when non-empty so disallowed `OPTIONS` do not return `204` or reflect `Access-Control-Request-Headers`, falling through to correlated 404 Problem Details | owner answer, 2026-12-21 grooming consultation; TD-069 refinement |
| Allowed-origin CORS headers (Q3) | Explicit `credentials: false`, default methods (`GET,HEAD,PUT,PATCH,POST,DELETE`), `allowedHeaders: ['Content-Type', 'Accept', 'X-Request-Id']`, `exposedHeaders: ['x-request-id']` | owner answer, 2026-12-21 grooming consultation; TD-069 refinement |
| Middleware order | `HTTP_LOGGING_MIDDLEWARE` → `app.useSecurityHeaders()` → `app.enableCors(...)` → `useBodyParser('json' \| 'urlencoded')` → prefix/versioning inside `configureHttp(app)` | confirmed during 2026-12-21 grooming consultation; TD-067/TD-069/TD-029 |

## Open Questions

None — all planning decisions resolved. Session credentials, CSRF, throttling, and frontend HTML headers remain explicitly separate future work.

## Grooming Review

Reviewed: 2026-12-21
Conclusion: Current

### Evidence and baseline

Reviewed T007 against [TD-029/TD-069](../../../tdrs/008-security-and-rate-limiting.md), [TD-060/TDR-020](../../../tdrs/020-backend-foundation-setup.md), [TDR-014](../../../tdrs/014-owasp-security-coverage.md), [Backend architecture](../../architecture/002-backend-architecture.md), [PRDs](../../../prds/README.md), and current repository code: [configure-http.ts](../../../../apps/backend/src/platform/http/configure-http.ts), [http.module.ts](../../../../apps/backend/src/platform/http/http.module.ts), [application-stages.ts](../../../../apps/backend/src/platform/bootstrap/application-stages.ts), [runtime-config.validation.ts](../../../../apps/backend/src/platform/config/runtime-config.validation.ts), [request-log.ts](../../../../apps/backend/src/platform/http/request-log.ts), [.env.example](../../../../apps/backend/.env.example), and backend unit/E2E tests. Verified dependency [T006](T006-http-foundation.md) is Completed and Merged into `main` (PR #2, merge `b8e7abb`, 2026-12-08). Inspected installed `@nestjs/core@12.6.3` (`security/security-headers.js`, `security/http-security-hook.js`, `nest-application.js`, `adapters/http-adapter.js`), `@nestjs/platform-express@12.6.3` (`adapters/express-adapter.js`), and `cors@2.8.6` (`lib/index.js`), plus WHATWG Fetch CORP rules. No runtime commands or tests were executed during grooming (plan-only review).

### Product and technical differences

| Finding | Original plan | Current evidence | Impact | Decision or correction |
| --- | --- | --- | --- | --- |
| T006 prerequisite delivered | Listed T006 as undelivered sole blocker (`Status: Blocked`) | T006 is Completed and Merged on `main` (PR #2, `b8e7abb`); `configure-http.ts` exists | Blocker cleared; stale links/wording updated | Updated T007 dependency/current behavior and moved status to `Ready` |
| Bootstrap target drift | Problem linked `main.ts` and described `configure-http.ts` as planned | TD-072 (T010) and T006 placed HTTP wiring in `platform/http/configure-http.ts` invoked via `application-stages.ts` | Target file exists; `main.ts` needs no change | Updated Problem/How links to `configure-http.ts` and `application-stages.ts` |
| `CORS_ORIGINS` exact contract | Deferred serialization/normalization details to implementation | TD-060 rejects explicit empty env vars; `runtime-config.validation.ts` follows strict parsing | Ambiguity on empty `CORS_ORIGINS=`, spaces, duplicates, and origin rules | Owner approved Q1 (2026-12-21): comma-separated exact `http`/`https` origins, reject explicit empty, trim around commas, normalize/deduplicate |
| `cors@2.8.6` empty/disallowed `OPTIONS` behavior | Not addressed in original plan | Installed `cors@2.8.6` treats `origin: []` as truthy and ends disallowed `OPTIONS` with `204` + reflected headers | Would answer `OPTIONS` with `204` even on empty allowlist or disallowed origin | Owner approved Q2 (2026-12-21): `origin: false` when empty; exact-match `Set` callback when non-empty |
| Allowed-origin CORS headers & correlation exposure | Not specified in original plan | `cors@2.8.6` reflects arbitrary `Access-Control-Request-Headers` by default and does not expose `x-request-id` | Cross-origin browser clients could not read T005/T006 `x-request-id`; arbitrary header reflection | Owner approved Q3 (2026-12-21): explicit `credentials: false`, default methods, `allowedHeaders: ['Content-Type', 'Accept', 'X-Request-Id']`, `exposedHeaders: ['x-request-id']` |
| Middleware ordering with T006 logging/parsers | Original plan preceded T006's `pino-http`-before-parsers refinement | `configure-http.ts` mounts `HTTP_LOGGING_MIDDLEWARE` before `useBodyParser` | Headers and CORS must run after logging and before parsers so preflights and 413/400 errors stay correlated, security-headered, and CORS-readable | Recorded exact order in How and synchronized TD-069/architecture docs |

### Current codebase impact

- Production targets (future implementation): [runtime-config.validation.ts](../../../../apps/backend/src/platform/config/runtime-config.validation.ts) (`CORS_ORIGINS` schema + `safeReasons`), [configure-http.ts](../../../../apps/backend/src/platform/http/configure-http.ts) (`useSecurityHeaders()` + `enableCors(...)` in approved order, plus optional small helper in `platform/http/`). No changes needed to `main.ts`, `application-stages.ts`, `app.module.ts`, `http.module.ts`, or `logging/`.
- Existing tests needing `CORS_ORIGINS` added to env resets / config fixtures: `runtime-config.validation.spec.ts`, `logging.registration.spec.ts`, `runtime-config.e2e-spec.ts`, `bootstrap.e2e-spec.ts`, `startup.e2e-spec.ts`, `app.e2e-spec.ts`, `http.e2e-spec.ts`, `http-parsers.e2e-spec.ts`. New E2E test suite planned for security headers and CORS matrix.
- Docs to update at implementation: `apps/backend/.env.example`, `apps/backend/README.md`, `docs/Engineering/setup/backend-scaffold.md`.
- Database/frontend/contracts impact: None. Unverified at runtime during grooming (verified statically from installed package source; full TDD + Vitest/Supertest/built-startup proof happens during implementation).

### Decisions and questions

All three grooming questions (`Q1`, `Q2`, `Q3`) were answered by the owner on 2026-12-21 and recorded in [Decisions](#decisions) above. [Open Questions](#open-questions) is empty.

### Documentation synchronization

Synchronized on 2026-12-21 in the same pass: [TDR-008](../../../tdrs/008-security-and-rate-limiting.md), [Technical Decision Register](../../../tdrs/decisions.md), [TDR-020](../../../tdrs/020-backend-foundation-setup.md), [TDR index](../../../tdrs/README.md), [Backend architecture](../../architecture/002-backend-architecture.md), [Engineering README](../../README.md), and [Task index](../README.md). Verified [TDR-014](../../../tdrs/014-owasp-security-coverage.md), [PRDs](../../../prds/README.md), and [ERD](../../database/database.md) need no edits. No application code or tests were modified.

### Readiness

`Status: Ready` (with `Delivery: —` preserved under TD-073). T006 is Completed and Merged on `main`, all product/architecture/contract decisions are settled and synchronized across TDRs/registers/index, and no essential questions or blockers remain. Implementation and independent review remain future work under `implement-task`.

## Implementation Record

- Updated: 2026-12-21.
- Entry readiness: Both task file and index showed `Status: Ready` and `Delivery: —` at entry; T006 is Completed and Merged on `main` (PR #2, merge `b8e7abb`); all grooming decisions (Q1–Q3) were settled and synchronized on 2026-12-21; installed `@nestjs/core@12.6.3` (`security/security-headers.js`, `nest-application.js`), `@nestjs/platform-express@12.6.3` (`adapters/express-adapter.js`), and `cors@2.8.6` (`lib/index.js`) plus `zod@4.6.7` (`v4/classic/schemas.d.ts`) were revalidated directly.
- Git / Delivery: `Base branch`: `main` (synced with `origin/main` at `cfc9530`); `Branch`: `feat/T007-security-cors`; `Delivery`: `PR Open`; `PR`: `#3` (`https://github.com/islamshalaby/Mini-library/pull/3`, target `main`, work commit `295f3dc`, submitted 2026-12-26 via `submit-task`). TD-073 guardrails passed before branching: `git status --porcelain` empty, `git fetch origin --prune` succeeded, and `git branch -a --no-merged HEAD` empty.
- Progress: Implementation, tests, documentation, and independent review all complete; all six required verification gates passed.
- Changed paths:
  - Production: [runtime-config.validation.ts](../../../../apps/backend/src/platform/config/runtime-config.validation.ts) (`parseCorsOrigins`, `CORS_ORIGINS` schema with `.default(() => [])`, `safeReasons.CORS_ORIGINS`), [cors-options.ts](../../../../apps/backend/src/platform/http/cors-options.ts) (new helper `createCorsOptions`), [configure-http.ts](../../../../apps/backend/src/platform/http/configure-http.ts) (`app.useSecurityHeaders()` and `app.enableCors(createCorsOptions(...))` in approved order).
  - Tests: [runtime-config.validation.spec.ts](../../../../apps/backend/src/platform/config/runtime-config.validation.spec.ts) (+43 `CORS_ORIGINS` unit tests), [http-security-cors.e2e-spec.ts](../../../../apps/backend/test/http-security-cors.e2e-spec.ts) (new, 11 E2E tests over real TCP sockets via Supertest), [runtime-config.e2e-spec.ts](../../../../apps/backend/test/runtime-config.e2e-spec.ts) (env reset + file/process precedence + empty/invalid rejection), [bootstrap.e2e-spec.ts](../../../../apps/backend/test/bootstrap.e2e-spec.ts) (env reset + fail-before-create/listen for invalid/empty `CORS_ORIGINS`), [startup.e2e-spec.ts](../../../../apps/backend/test/startup.e2e-spec.ts) (env reset + built-process fail-before-listen for invalid/empty `CORS_ORIGINS`), [main.spec.ts](../../../../apps/backend/src/main.spec.ts) (added `useSecurityHeaders`, `enableCors`, and `CORS_ORIGINS: []` to mock `app` object so bootstrap stage test matches updated `configureHttp`), and env reset / config helper updates in [logging.registration.spec.ts](../../../../apps/backend/src/platform/logging/logging.registration.spec.ts), [app.e2e-spec.ts](../../../../apps/backend/test/app.e2e-spec.ts), [http.e2e-spec.ts](../../../../apps/backend/test/http.e2e-spec.ts), and [http-parsers.e2e-spec.ts](../../../../apps/backend/test/http-parsers.e2e-spec.ts).
  - Docs: [apps/backend/.env.example](../../../../apps/backend/.env.example), [apps/backend/README.md](../../../../apps/backend/README.md), [backend-scaffold.md](../../setup/backend-scaffold.md), [README.md](../README.md), and this task file.
- Acceptance evidence:
  - 12 default Nest security headers + absent `X-Powered-By` on 2xx/400/404/413/500/204 preflights, no `helmet` package → `apps/backend/test/http-security-cors.e2e-spec.ts` (11/11 passed; `package.json` and `pnpm-lock.yaml` untouched).
  - `CORS_ORIGINS` Zod validation (absent-only `[]`, explicit empty/whitespace/malformed rejected with fixed value-free diagnostic, ASCII-space trimming around commas, `URL.origin` normalization, order-preserving dedup) → `runtime-config.validation.spec.ts` (108/108 passed), `runtime-config.e2e-spec.ts` (13/13 passed), `bootstrap.e2e-spec.ts` (9/9 passed), `startup.e2e-spec.ts` (22/22 passed).
  - Middleware order in `configureHttp(app)`: `HTTP_LOGGING_MIDDLEWARE` → `app.useSecurityHeaders()` → `app.enableCors(...)` → `useBodyParser('json' | 'urlencoded')` → prefix/versioning → verified in `configure-http.ts` and E2E suite (preflight `204` and disallowed `404` each emit security headers + single correlated `pino-http` access log; parser `413` and malformed JSON `400` carry security and CORS headers for allowed origins).
  - Empty allowlist (`origin: false`): no CORS headers, `OPTIONS` returns correlated `404` Problem Details (not `204`) → `http-security-cors.e2e-spec.ts`.
  - Non-empty allowlist: exact-match `Set` callback, `credentials: false`, `methods: ['GET','HEAD','PUT','PATCH','POST','DELETE']`, `allowedHeaders: ['Content-Type','Accept','X-Request-Id']`, `exposedHeaders: ['x-request-id']`; disallowed origins (including suffix/subdomain/scheme tricks and `null`) and no-`Origin` requests withhold CORS headers and return correlated `404` Problem Details on `OPTIONS` without reflecting `Access-Control-Request-Headers`; never `*` or `Access-Control-Allow-Credentials` → `http-security-cors.e2e-spec.ts`.
  - Credentials/session/CSRF/frontend HTML remain deferred and untouched; `main.ts`, `platform/bootstrap/`, `app.module.ts`, `platform/http/http.module.ts`, `platform/logging/` (production files), `docs/prds/`, `docs/Engineering/database/`, and `.mentor/` are untouched.
- Development method: TD-062 approved construction order (`CORS_ORIGINS` validation/tests → `configureHttp` security headers + CORS → E2E matrix → docs). TD-061 cycles (all on Node `v26.13.1` / pnpm `12.23.0`):
  - Cycle 1 Red: `pnpm --filter backend exec vitest run --config vitest.config.ts src/platform/config/runtime-config.validation.spec.ts` exited 1 (`43 failed | 65 passed (108)`, `CORS_ORIGINS` missing/ignored). Green after implementing `parseCorsOrigins` + schema + `safeReasons`: `108 passed (108)`. (Also verified `runtime-config.e2e-spec.ts` + `bootstrap.e2e-spec.ts`: `22 passed (22)`.)
  - Cycle 2 Red: `pnpm --filter backend exec vitest run --config vitest.config.e2e.ts test/http-security-cors.e2e-spec.ts` exited 1 (`11 failed (11)`, missing `content-security-policy`).
  - Cycle 2a (headers only): added `app.useSecurityHeaders()` to `configure-http.ts`; re-run exited 1 (`3 failed | 8 passed (11)` — all security-header/empty/disallowed/no-origin checks Green, allowed-origin CORS checks Red with `access-control-allow-origin: undefined`).
  - Cycle 2b (CORS): added `cors-options.ts` and `app.enableCors(createCorsOptions(...))` to `configure-http.ts`; re-run exited 0 (`11 passed (11)`).
  - Test mock alignment: initial full `pnpm backend:test` caught `src/main.spec.ts` mocking `app` without `useSecurityHeaders`/`enableCors`/`CORS_ORIGINS: []`; updated mock and formatted 4 files with `pnpm format`.
- Validation/reviews: All six gates executed from repository root on Node `v26.13.1` / pnpm `12.23.0` (final run exited 0):
  - `pnpm lint`: exit 0
  - `pnpm format:check`: exit 0 (`All matched files use Prettier code style!`)
  - `pnpm backend:typecheck`: exit 0 (`tsc --noEmit`)
  - `pnpm backend:build`: exit 0 (`nest build`)
  - `pnpm backend:test`: exit 0 (`14 passed (14)`, `246 passed (246)`)
  - `pnpm backend:test:e2e`: exit 0 (`9 passed (9)`, `158 passed (158)`)
  - Independent review (TD-063): **PASS** by separate independent reviewer (`verifier`, Gemini Neon High, separate agent and model from `implementer` / Gemini Helium High). Audited `feat/T007-security-cors` diff and untracked files, all 9 edited test files (zero weakened/skipped assertions), `parseCorsOrigins` edge cases, `cors-options.ts`/`configure-http.ts` middleware ordering against installed `@nestjs/core@12.6.3` and `cors@2.8.6`, all T007 acceptance criteria, docs/links, and standards (TD-018/TD-048/TD-064/TD-065); independently re-ran all 6 gates (`pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test` 14 files / 246 tests, `pnpm backend:test:e2e` 9 files / 158 tests — all exit 0). Blocking findings: None. Non-blocking observations: (1) task index narrative lines updated during closure bookkeeping, (2) no separate unit test asserts mutation-isolation of Zod v4 `.default(() => [])` (verified statically in `zod/v4/classic/schemas.d.ts`).
- Documentation: Updated `apps/backend/.env.example`, `apps/backend/README.md`, and `docs/Engineering/setup/backend-scaffold.md`. TDR-008/020/014, PRDs, registers, architecture, and ERD required no further edits beyond the 2026-12-21 grooming synchronization.
- Blockers: None.
- Result: Task and index automatically transitioned to `Status: Completed` (`Delivery: —`) under TD-063 after all acceptance criteria, required checks, documentation, and independent review passed; no commit, push, or PR created (ready for explicit `submit-task`).
