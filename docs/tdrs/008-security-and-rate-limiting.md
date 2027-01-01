# Security and Rate Limiting

Document: TDR-008.

Last updated: 2027-01-01.

## Approved Requirements

Security and rate limiting are explicit owner requirements. Helmet was an example, not the entire security scope. NestJS was approved, followed by @nestjs/throttler in shortlist question 3. Other mechanisms/settings are designed in their respective phases.

The owner subsequently required coverage of OWASP's Node.js security cheat sheet, beyond headers. Its topics were reviewed with Astra 6 at high effort in the [coverage/evidence matrix](014-owasp-security-coverage.md). This document summarizes headers/throttling; the matrix expands the controls without claiming implementation.

Backend validation and [explicit field selection](013-data-selection-and-query-bounds.md) are mandatory. Zod is approved; comparison is in [TDR-012](012-input-validation.md).

## Security Headers

TD-029 is Approved as of 2026-12-01 (owner answer, 2026-12-01 conversation): use Nest built-in `app.useSecurityHeaders()` for backend responses, with its helmet-8-compatible defaults/option names; do not install Helmet or duplicate the mechanism. The lead verified support in installed Nest 12.6.3. Frontend HTML headers/CSP remain separate frontend work. Historical proposal: Helmet or a supported Nest mechanism were alternatives until this answer. [T007](../Engineering/Tasks/backend/T007-security-cors.md) implemented it, merged on 2026-12-26 (PR #3).

Configure CSP for scripts, component styles, and SSR. Disabling it wholesale to resolve integration trouble is not a default solution. Installing Helmet on an API does not automatically protect HTML served by the frontend.

TD-075 (owner approval, 2026-12-29) settles the frontend side: fixed headers on every frontend response and a nonce-based Content-Security-Policy for HTML in the built application. [TDR-022](022-frontend-foundation-setup.md#response-security--td-075) holds the exact values, and [T017](../Engineering/Tasks/frontend/T017-response-security.md) implemented them on 2026-12-31; TDR-022 records the approved exception for the empty responses Node sends before the application.

## No CORS Setting — TD-085

Owner answer, 2027-01-01 conversation: remove `CORS_ORIGINS`. The setting lists sites whose pages may call the backend straight from a browser. Under TD-079 browsers reach the backend only through the frontend server, so no site needs to be listed. The backend sends no CORS headers, and the browser then refuses to let pages of other sites read its responses. Such a page can still send a request. TD-080 refuses untrusted writes at the frontend server.

[T026](../Engineering/Tasks/backend/T026-remove-cors-setting.md) removes the setting. Until then the code still follows the TD-069 rules below, whose default already sends no CORS headers. Calling the backend directly from a browser would need a new decision.

## Approved CORS and Request-size Settings — TD-069

The CORS rules in this section are superseded by TD-085 and kept as history. The `BODY_LIMIT` rules and the order of the other HTTP steps are current.

Owner answer, 2026-12-01 conversation: RuntimeConfigModule/Zod validates `CORS_ORIGINS` as an origin allowlist, default empty = no cross-origin allowance. Configure through Nest `enableCors` and ConfigService, never permissive arbitrary-origin reflection. Document environment serialization and reject malformed origins safely at implementation. Cross-origin credentials stay disabled; TD-076 approves sessions but does not enable them. CORS is not authentication or CSRF protection.

Refined by owner answers, 2026-12-21 grooming consultation (T007):
- `CORS_ORIGINS` defaults to `[]` only when absent; explicit empty `CORS_ORIGINS=` or whitespace-only is rejected before listening with a fixed safe diagnostic naming `CORS_ORIGINS` and never printing its value (TD-060).
- Accepted format is a comma-separated list of exact `http` or `https` origins (`scheme://host[:port]`): trim optional spaces around commas, reject empty segments, wildcards (`*`), `null`, non-`http(s)` schemes, paths/trailing slashes, query strings, fragments, userinfo, and embedded whitespace; normalize entries to canonical `URL.origin` and deduplicate.
- In `configureHttp(app)`, wire `HTTP_LOGGING_MIDDLEWARE` (`pino-http`) → `app.useSecurityHeaders()` (full Nest 12 / Helmet-8-compatible defaults) → `app.enableCors(...)` → `useBodyParser('json' | 'urlencoded')` → prefix/versioning so preflights and parser failures (`413`/`400`/`415`) stay correlated, access-logged, security-headered, and CORS-readable for allowed origins.
- When `CORS_ORIGINS` is empty, pass `enableCors({ origin: false })` so no CORS headers are emitted and `OPTIONS` is not intercepted as `204`. When non-empty, use an exact-match `Set` callback with `credentials: false`, `methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE']`, `allowedHeaders: ['Content-Type', 'Accept', 'X-Request-Id']`, and `exposedHeaders: ['x-request-id']`; disallowed origins receive no CORS headers and fall through to Nest routing (yielding correlated 404 Problem Details on unmatched `OPTIONS`).

`BODY_LIMIT` defaults to `100kb` only when absent. Accepted explicit format is a fully matched canonical positive integer followed by lowercase `kb` or `mb` (for example `100kb`, `1mb`); reject empty, zero, leading zeros, signs, fractions, whitespace and other units with TD-060-safe diagnostics. The resolved size has an inclusive upper ceiling of 5 MiB, using 1 kb = 1024 bytes and 1 mb = 1024 kb (body-parser/`bytes` semantics): `5mb` and `5120kb` are accepted; `5121kb`, `6mb` and anything larger are rejected. Invalid syntax or an above-limit setting fails startup before listening with a fixed safe diagnostic naming `BODY_LIMIT`, never its supplied value (TD-060). The owner added this ceiling later on 2026-12-01: the API carries small JSON/urlencoded payloads, and the ceiling prevents a mis-set value from silently accepting huge payloads (SEC-01). Multipart file uploads (for example cover images) are outside BODY_LIMIT and receive their own design later. Apply to json and urlencoded through `NestExpressApplication.useBodyParser(type, { limit })`; default parsers must not preempt the chosen limit. Refined by owner answers, 2026-12-07 conversation: urlencoded uses `extended: true`, and both parsers are registered after LoggingModule's pino-http middleware so parser failures stay correlated and access-logged. Oversize returns 413 RFC 9457 Problem Details through the HTTP error boundary, including requestId.

[T006](../Engineering/Tasks/backend/T006-http-foundation.md) owns parser limits/error mapping (SEC-01); [T007](../Engineering/Tasks/backend/T007-security-cors.md) owns headers/CORS. T006 parser limits/error mapping were implemented on 2026-12-07 and merged on 2026-12-08 (PR #2); T007 headers/CORS were implemented on 2026-12-21 and merged on 2026-12-26 (PR #3). Frontend HTML, sessions, throttling and deployment policies remain separate.

## Rate Limiting

Approved: `@nestjs/throttler`. Design guards/policies per area. `rate-limiter-flexible` remains an alternative for different algorithms or sharing with non-NestJS applications; there is no demonstrated need to replace the direct integration now.

### Proposed Policies

- General limits plus stricter sign-in, registration, activation, and recovery-mail policies.
- Fair operation-specific keys using trusted client address and account/authenticated identity as appropriate, without email enumeration or easy victim-account lockout.
- Do not assign one universal limit or final number before estimating usage and measuring impact.
- Behind proxies, configure trusted proxy chains/client-address extraction. Do not trust forwarded source headers merely because they exist.
- Multiple processes/replicas need a shared counter store, such as Redis through a compatible reviewed adapter. Local counters do not enforce a shared limit.
- Explicitly choose/test failure behavior by route sensitivity. Security counters are not disposable cache with no consequence if lost.
- Include SSR routes that can load the backend. Do not collapse all frontend users into one rate-limit identity or create an unprotected proxy bypass.

### Sign-in Limits — TD-084

Owner answer, 2027-01-01 conversation. Every 15 minutes:

| Counted by | Attempts |
| --- | --- |
| One normalized email from one network address | 5 |
| One network address, any email | 30 |

- Successful and failed attempts both count. People behind one shared address, such as an office, share the second limit.
- Counters stay in the backend's memory and start again after a restart. Several backend instances would need shared storage, which is not approved.
- Visitors reach the backend through the frontend server, so the backend trusts a forwarded address only from it.
- Counting by email alone was rejected, because a stranger could block someone else's sign-in. Limits for registration and recovery are decided with those features.

## Proposed Complementary Controls

- Validate inputs, allowed fields, request sizes, and uploads before processing.
- Enforce roles and record-level access on the backend; test cross-account access attempts.
- Send no CORS headers (TD-085); this replaces neither authentication nor CSRF protection.
- Refuse write requests whose source is not our own site (TD-080); protect transport and keep secrets out of logs/errors.
- Use parameterized SQL when explicit SQL is needed; review dependencies and updates.
- Discuss edge/hosting flood protection with deployment. Application packages alone cannot stop every denial-of-service attack.

## Proposed Verification

- Backend/HTML responses contain agreed headers without breaking rendering or functionality.
- Repeated requests exceeding the correct limit are rejected, while other users receive fair treatment.
- Replicas share limits in multi-instance deployment.
- Test invalid input, permissions, and absence of authentication secrets from logs.

## Open Decisions

Express is the selected backend HTTP adapter under TD-059 (2026-11-29). Verify the NestJS release at setup under TD-058. TD-076 through TD-080 settle the session mechanism, lifetimes, package, cookie path and request-forgery check in [TDR-023](023-sessions-and-sign-in.md). TD-084 settles the sign-in limits, their storage and the trusted sender. Limits of other routes still require decisions before activation. Backend headers, CORS and body-limit behavior are settled by TD-029, TD-085 and TD-069, and the frontend HTML policy by TD-075. The basic foundation in [TDR-020](020-backend-foundation-setup.md) does not implement or waive these security requirements and is not deployment readiness.

## References

Reviewed on 2026-11-24:

- [NestJS headers and Helmet](https://docs.nestjs.com/security/helmet).
- [Helmet behavior and configuration](https://helmet.js.org/).
- [NestJS rate limiting, storage, and proxies](https://docs.nestjs.com/security/rate-limiting).
- [rate-limiter-flexible upstream](https://github.com/animir/node-rate-limiter-flexible).
- [OWASP Node.js security](https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html).
