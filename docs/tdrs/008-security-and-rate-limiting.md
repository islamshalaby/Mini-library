# Security and Rate Limiting

Document: TDR-008.

Last updated: 2026-11-29.

## Approved Requirements

Security and rate limiting are explicit owner requirements. Helmet was an example, not the entire security scope. NestJS was approved, followed by @nestjs/throttler in shortlist question 3. Other mechanisms/settings are designed in their respective phases.

The owner subsequently required coverage of OWASP's Node.js security cheat sheet, beyond headers. Its topics were reviewed with Astra 6 at high effort in the [coverage/evidence matrix](014-owasp-security-coverage.md). This document summarizes headers/throttling; the matrix expands the controls without claiming implementation.

Backend validation and [explicit field selection](013-data-selection-and-query-bounds.md) are mandatory. Zod is approved; comparison is in [TDR-012](012-input-validation.md).

## Security Headers

Recommend configured headers on both backend and frontend HTML responses. NestJS/Express can use Helmet; Fastify has its corresponding integration. Modern NestJS documentation also describes built-in headers, so select the mechanism after pinning the framework/adapter version rather than automatically duplicating mechanisms.

Configure CSP for scripts, component styles, and SSR. Disabling it wholesale to resolve integration trouble is not a default solution. Installing Helmet on an API does not automatically protect HTML served by the frontend.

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

## Proposed Complementary Controls

- Validate inputs, allowed fields, request sizes, and uploads before processing.
- Enforce roles and record-level access on the backend; test cross-account access attempts.
- Restrict CORS origins; CORS replaces neither authentication nor CSRF protection.
- Design session/CSRF controls according to the chosen auth mechanism; protect transport and keep secrets out of logs/errors.
- Use parameterized SQL when explicit SQL is needed; review dependencies and updates.
- Discuss edge/hosting flood protection with deployment. Application packages alone cannot stop every denial-of-service attack.

## Proposed Verification

- Backend/HTML responses contain agreed headers without breaking rendering or functionality.
- Repeated requests exceeding the correct limit are rejected, while other users receive fair treatment.
- Replicas share limits in multi-instance deployment.
- Test invalid input, permissions, and absence of authentication secrets from logs.

## Open Decisions

Express is the selected backend HTTP adapter under TD-059 (2026-11-29). Verify the NestJS release at setup under TD-058. Sessions, header mechanism, throttler version/store, numeric limits, proxy policy, and failure behavior still require decisions before their activation. The basic foundation in [TDR-020](020-backend-foundation-setup.md) does not implement or waive these security requirements and is not deployment readiness.

## References

Reviewed on 2026-11-24:

- [NestJS headers and Helmet](https://docs.nestjs.com/security/helmet).
- [Helmet behavior and configuration](https://helmet.js.org/).
- [NestJS rate limiting, storage, and proxies](https://docs.nestjs.com/security/rate-limiting).
- [rate-limiter-flexible upstream](https://github.com/animir/node-rate-limiter-flexible).
- [OWASP Node.js security](https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html).
