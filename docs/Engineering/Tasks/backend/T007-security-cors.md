# T007 — Enable Nest security headers and restricted CORS

Created: 2026-12-01
Status: Blocked
Delivery: —

## What

### Problem

The [current bootstrap](../../../../apps/backend/src/main.ts) has no security-header or CORS policy. TD-029 was a proposal; the owner has now selected the Nest built-in mechanism and an explicit configurable origin allowlist.

### Current and desired behavior

Current: neither approved mechanism is configured in application code. Desired: Nest `app.useSecurityHeaders()` with built-in helmet-8-compatible defaults/options, no Helmet dependency, and `enableCors` using RuntimeConfigModule's validated CORS_ORIGINS. Missing setting means an empty allowlist and no cross-origin allowance. Credentials policy is deferred to sessions and is not enabled by this task.

### Example

Illustrative browser origin `https://reader.example`: with the default empty allowlist, the response must not grant that origin access through CORS. When explicitly allowed, actual/preflight responses grant only the matching origin, not `*`. API responses carry Nest's built-in security headers, including error responses. Today there is no configured allowlist/header integration. Sources: TD-029/TD-069 and owner answer, 2026-12-01 conversation. CORS is not authentication and does not promise to block non-browser HTTP requests.

### Scope

- Included: built-in backend headers, CORS config validation and allowlist wiring, HTTP/preflight/error checks.
- Excluded: frontend HTML/CSP setup, sessions/credentials decisions, CSRF, throttler policy/storage, proxy trust and deployment hardening.

## Why

The owner approved backend security defaults before database/health and business routes, without adding redundant platform packages.

## How

### Architecture consultation

Owner answer, 2026-12-01 conversation resolves TD-029 as Approved: Nest built-in headers, not Helmet. Extend T006's planned platform/http setup and the existing RuntimeConfigModule; bootstrap invokes the named setup. Use Nest's `useSecurityHeaders` and `enableCors`, not direct Express middleware. Keep any no-equivalent platform bridge only within platform/http (TD-064), imports named-only (TD-048) and enhancers in owning modules.

### Database impact

Classification: None.

Headers/origin admission have no database connections, queries, schema, migrations, records, transactions or retention changes. Sessions are outside scope.

### Technical steps

Construction-order rationale under TD-062: reuse owner-approved T003 → T004 → T010 → T005 → T006 → T007 → T008 → T009. T006 first establishes request/errors and HTTP setup so headers and CORS can be checked on normal and failure responses without duplicating bootstrap policy.

1. Revalidate T006 delivery and installed Nest's built-in `useSecurityHeaders(options)` signature/defaults (helmet-8-compatible options). No Helmet install and no duplicated header middleware. Any future dependency change still follows TD-058; no version is selected here.
2. Extend [runtime schema](../../../../apps/backend/src/platform/config/runtime-config.validation.ts) with CORS_ORIGINS as a validated origin allowlist, default empty. Document the environment representation and normalization in implementation examples; validate origin entries rather than accepting wildcard/reflected arbitrary origins. Malformed settings fail before listening with names/fixed reasons and no input dump; preserve TD-060 precedence and private schema ownership.
3. Extend planned `apps/backend/src/platform/http/configure-http.ts` with `app.useSecurityHeaders()` and `app.enableCors(...)` from validated ConfigService values. Ensure an empty list grants no cross-origin access and explicit matches alone receive allow-origin headers. Do not activate credentials or claim CORS replaces auth/CSRF.
4. Drive actual and preflight requests, missing Origin, denied/allowed origins and error responses through real Nest HTTP tests. Check relevant built-in defaults against the installed API and preserve their intended values; do not disable CSP globally to bypass a test. Frontend HTML policy remains separate.
5. Extend [environment example](../../../../apps/backend/.env.example), [setup record](../../setup/backend-scaffold.md) and backend instructions at implementation with CORS_ORIGINS format/examples, default deny, and deferred credentials. Preserve JSDoc, 500-line limits, named-only module imports and TD-072 stage-composed `main.ts` bootstrap.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Security](../../../tdrs/008-security-and-rate-limiting.md), [technical register](../../../tdrs/decisions.md) | TD-029/TD-069 | Updated: TD-029 Approved with proposal history dated 2026-12-01; Nest headers/no Helmet and CORS decision. |
| [OWASP](../../../tdrs/014-owasp-security-coverage.md), [foundation](../../../tdrs/020-backend-foundation-setup.md) | Headers and planned CORS_ORIGINS | Updated: approved-planned mechanisms/settings, not a passed security assessment. |
| [Architecture](../../architecture/002-backend-architecture.md), [TDR index](../../../tdrs/README.md), [Engineering](../../README.md) | Foundation continuation | Updated: HTTP ownership and planned phases. |
| [PRD index](../../../prds/README.md), [product register](../../../prds/decisions.md), PRD-001–005 | Product scope | No updates required: no public catalog, permissions, session or bilingual/SEO rule changes; frontend HTML stays frontend work. |
| [Testing](../../../tdrs/010-testing-strategy.md), [versions](../../../tdrs/019-dependency-version-policy.md), [setup record](../../setup/backend-scaffold.md) | Existing policies/history | No updates required now: actual runtime examples/check evidence follow implementation. |

### Verification

Planned TD-061: meaningful Red before each authored allowlist/default/validation/header behavior, minimum Green/refactor/repeat. Unit tests cover absent/valid/malformed config and safe sentinel rejection; real HTTP tests cover exact-origin matching, denied/default-empty behavior, preflights, requests with no Origin and headers on errors. Confirm no permissive reflection, wildcard or credentials activation. Built startup tests verify malformed CORS_ORIGINS fails before listening safely. Minimum fixture enablement is bounded to executable assertions; no new generated business routes or blanket configuration waiver. Existing built-in behavior may start Green honestly.

Run `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test`, `pnpm backend:test:e2e`. Planned only, not executed during planning.

## Acceptance Criteria

- Backend uses Nest built-in security headers, not Helmet or duplicate middleware; tested defaults cover success/error responses.
- Validated CORS_ORIGINS defaults empty and grants only explicit allowed origins on actual/preflight responses.
- Invalid origin configuration fails safely before listen; ConfigService owns consumption and docs show environment representation.
- Credentials/session/CSRF/frontend HTML decisions are not silently implemented or treated as blockers for this scope.
- Main remains clean and Nest-first, named-import, JSDoc and file-limit rules hold.

## Sources and Related Tasks

- [Task index](../README.md); dependency: [T006](T006-http-foundation.md), undelivered. [T008](T008-database.md) follows.
- Previous-task review: [T001](T001-backend-workspace-scaffold.md)/[T002](T002-backend-runtime-configuration.md) deliberately excluded security integrations; no duplicate delivered header/CORS behavior.
- [Code standards](../../../tdrs/005-clean-architecture-and-code-standards.md), [lifecycle](../../../tdrs/021-task-lifecycle-and-completion.md).

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Headers | TD-029 Approved: Nest built-in useSecurityHeaders, no Helmet; frontend HTML separate | owner answer, 2026-12-01 conversation |
| CORS | RuntimeConfigModule/Zod CORS_ORIGINS allowlist, default empty; credentials later with sessions | owner answer, 2026-12-01 conversation; TD-069 |
| Order | After T006 HTTP foundation, before database | owner answer, 2026-12-01 conversation; TD-062 |

## Open Questions

None — all planning decisions resolved. Sole blocker: delivery of T006; revalidate before Ready. Session credentials and frontend HTML headers remain explicitly separate work.
