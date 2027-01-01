# Node.js Security Control Coverage and Debate

Document: TDR-014.

Source review: 2026-11-24.

Last status update: 2026-12-31.

## Scope and Status

At the owner's request, the primary agent and Astra 6 reviewed the referenced OWASP guide at high effort and mapped its topics to Mini-library. Scope includes backend, frontend rendering, sessions, data, operations, and dependencies, not only Helmet/throttling.

This matrix is proposed design and future verification, not an implemented security assessment. No packages/tests were installed/run and no system was certified safe. Zod validation, explicit select, and pnpm are approved; other choices follow the decision register.

## Guide-to-Project Mapping

Topic names paraphrase the guide; the application/evidence columns are project-specific recommendations. "Design now" means incorporate with the feature. "Before deployment" means verify before claiming deployment readiness. "Conditional" applies when the relevant feature exists.

| ID | Guide topic | Proposed library application | Timing and evidence |
| --- | --- | --- | --- |
| SEC-01 | Request size | TD-069 approves BODY_LIMIT (default 100kb), fully matched canonical positive integer + lowercase kb/mb, inclusive ceiling 5 MiB (1 kb = 1024 bytes; 1 mb = 1024 kb), Nest json/urlencoded parser limits; prevents mis-set values silently accepting huge payloads | Implemented by T006 (Completed 2026-12-07): accept 5mb/5120kb; urlencoded `extended: true`; reject 5121kb/6mb and larger settings before listening with fixed safe diagnostics naming BODY_LIMIT, never its supplied value; correlated 413 Problem Details tests. Content-type/item-count policies and separate multipart upload design remain feature work, no implemented closure claimed |
| SEC-02 | Avoid blocking the event loop | Async operations and bounds on expensive work | Development; measure sign-in pressure |
| SEC-03 | Input validation | Strict schemas at API boundaries | Now; rejection tests |
| SEC-04 | Output safety | Safe book text and SSR serialization | Now; inspect HTML/route data |
| SEC-05 | Activity logging | Redacted logs and durable business history | With operation; inspect logs |
| SEC-06 | Event-loop monitoring | Loop delay, memory, connections | Design now; alerts before deployment |
| SEC-07 | Brute-force resistance | Protect login/registration/recovery/activation | Now; test all paths |
| SEC-08 | CSRF prevention | Protect state changes with cookie auth | With sessions; source check approved in TD-080; reject forged requests |
| SEC-09 | Minimize routes | Remove experiments; protect API docs | Before deployment; route inventory |
| SEC-10 | HTTP parameter pollution | Reject repeated scalar parameters across layers | Now; reject ambiguous query |
| SEC-11 | Minimize returned data | Explicit select and bounded response contracts | Approved; inspect sensitive fields |
| SEC-12 | Object properties | Selective immutability for trusted configuration when useful | Optional; not authorization |
| SEC-13 | Access control | Role and record ownership on every operation | Now; cross-account tests |
| SEC-14 | Node process permissions | Least privilege; permission model if compatible | Before deployment; compatibility test |
| SEC-15 | Unhandled exceptions | Safe logging, controlled shutdown/restart | Before deployment; fault simulation |
| SEC-16 | Event errors | Handle used connection/stream errors | Tool-dependent; disconnect simulation |
| SEC-17 | Async-work errors | await/propagate rather than swallow | Now; failure-path tests |
| SEC-18 | Cookie configuration | Scope, lifetime, flags, renewal | With sessions; inspect responses. TD-077 approves session lifetimes; the cookie's own lifetime is not decided |
| SEC-19 | HTTP headers | Protect API/HTML; separate public/private | API headers implemented by T007. Frontend headers and Content-Security-Policy approved in TD-075 and implemented by T017. Before deployment; inspect both surfaces |
| SEC-20 | Dependency updates | Supported versions, lockfile, audit, reviewed upgrades | Continuous; dependency report |
| SEC-21 | Dangerous execution | Keep client input out of shell/eval/path execution | Now; review file boundaries |
| SEC-22 | Expensive expressions | Bound search/pattern complexity and length | Now; bounded adversarial inputs |
| SEC-23 | Static analysis | Security rules and appropriate flow analysis; review findings | Setup; CI report |
| SEC-24 | Strict language mode | Correct module/compiler setup; no dynamic code | Scaffolding; inspect output |
| SEC-25 | General principles | Transactions, secrets, TLS, backups | Design now; verify before deployment |

## Library Priorities

### Accounts and Data Ownership

Declare public routes explicitly and deny unauthorized access by default. A valid member identity must not permit another member's loans or balance changes. Handover, return, payment, and waiver are administrator operations; derive actors from authentication, not request bodies.

A seeded super administrator creates library administrator accounts (D-039), and roles do not change afterwards (D-038). Design both paths before implementation. Frontend visibility is not authorization; the backend rechecks every operation/resource.

### Authentication and Recovery Lifecycle

The recommendation is Argon2id, bounded hashing concurrency/timeouts, and random expiring single-use activation/recovery tokens with protected storage. Avoid account enumeration where appropriate. Design resend/invalidation/password-change/session-renewal/logout/expiry policy before implementing those paths.

CSRF depends on authentication. TD-080 approves a source check on every write request at the frontend server, sign-in included, without a separate token. It replaces this document's earlier proposal of tokens with session binding. SameSite is additional defense; CORS is not a replacement.

### HTML and Server-Data Safety

Recommend plain-text descriptions rendered through React's text mechanism. Future rich HTML requires a trusted sanitizer/content policy before display; a text field alone does not justify a sanitizer dependency.

Review URLs and serialization in HTML, JSON-LD, and route payloads. HTML text escaping does not protect every context. Configure CSP around framework scripts/styles rather than disabling it wholesale for integration problems.

Keep public/private responses separate. Do not embed member name, eligibility, or balance in shared-cacheable pages. Visual inspection alone cannot detect secrets inside HTML or loader payloads.

### Transactions and Database Safety

Explicit select is mandatory under [data-selection policy](013-data-selection-and-query-bounds.md), with separate public response mappings. Projection replaces neither where scoping nor ownership checks. Transactions/constraints protect copy exclusivity and the three-loan limit; successful payment/waiver must retain matching business history.

### Resilience and Operations

Bound request/query sizes, relation depth, connection timeouts, and retries. Declaring a JavaScript function async does not offload its CPU-heavy work from the event loop. Native perf_hooks can support monitoring instead of automatically adding an outdated monitor.

Handle mail/cache/connection failures. Return safe user errors with redacted diagnostic logs. Do not continue in unknown state after a fatal unhandled error; plan restart/monitoring with deployment.

Run least-privileged services, externalize secrets, isolate database/cache, close public development tools, use TLS, and test backup restoration. Node's permission model is an optional additional boundary after compatibility testing, not guaranteed isolation from malicious code.

## Proposed Packages and Mechanisms

| Function | Direction | Why another package is not automatic |
| --- | --- | --- |
| Validation | Zod approved | Narrow safe contracts under TDR-012 |
| Headers | TD-029 Approved 2026-12-01: Nest built-in useSecurityHeaders, no Helmet; implemented by T007 | Backend only; the frontend server sets its own headers under TD-075, implemented by T017 |
| Throttling | @nestjs/throttler with NestJS | Shared storage/policy when needed |
| Logging | Pino/nestjs-pino approved; TD-067 config/redaction/correlation implemented by T005 | No business-audit implementation or security closure implied |
| CSRF | Source check at the frontend server (TD-080) | Request headers are enough for modern browsers ([TDR-023](023-sessions-and-sign-in.md#refusing-forged-requests--td-080)) |
| Loop monitoring | Node perf_hooks with operational monitoring | Native measurement may suffice |
| Code audit | Rules such as eslint-plugin-security and suitable static analysis | Findings require review, not security certification |
| Dependencies | Package-manager audit and reviewed updates | No forced automatic fix without impact checks |

PostgreSQL does not need a MongoDB input sanitizer. Three fixed roles do not alone require a generic ACL package. Contracts, guards, and policies can provide controls without one package per paragraph.

## Conditional or Currently Inapplicable Areas

- Cover upload/external-fetch mechanics remain undecided. Before upload, define types, size, content validation, and storage. Before remote fetching, handle SSRF, redirects, internal addresses, and timeouts. Do not defer this until after enabling the feature.
- Current scope has no MongoDB, LDAP, user-code execution, WebSocket, SSE, or electronic payment gateway. Their specialized packages are unnecessary unless scope changes.
- Freezing all objects is not a security plan. Property controls/selective immutability need a concrete purpose.

## Debate Outcome

The agents agreed to turn the guide into controls, boundaries, and tests rather than a package list. Key additions cover authentication versus record authorization, SSR/cache, recovery/sessions, pressure/dependencies/operations, and explicit minimization.

The primary agent raised DTO-path simplicity; Astra raised independent shareable contracts. Reviewing current official support led to recommending Zod for small defined transport contracts, while recognizing class-validator as valid and version-dependent. Reuse does not justify sharing database models or backend permission rules.

The owner approved Zod on 2026-11-25. The class-validator comparison explains the choice; it does not permit silently changing libraries.

## Future Closure Evidence

Link every applicable control to implementation and tests or operational evidence. Priorities include cross-account permissions, recovery-link reuse, extra fields, duplicated parameters, secret logging, hidden SSR payloads, real transactions, cache isolation between sessions, and load tests with integrity checks.

If Swagger is selected, review access to its UI and JSON/YAML definitions. Controller guards do not automatically cover documentation routes. Disabling the UI alone does not hide the API definition.

This is a review/implementation/test plan, not an absolute-security promise or a claim that an unperformed assessment passed.

## References

Reviewed on 2026-11-24. Guide topics were paraphrased and mapped to the project without copying its code examples.

- [OWASP Node.js security: owner-provided source](https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html).
- [OWASP authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).
- [OWASP sessions](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).
- [OWASP input validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html).
- [OWASP output safety](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html).
- [Node.js performance hooks](https://nodejs.org/api/perf_hooks.html).
- [Node.js permissions and boundaries](https://nodejs.org/api/permissions.html).
- [React Router security/CSP](https://reactrouter.com/how-to/security).
- [NestJS validation](https://docs.nestjs.com/techniques/validation).
- [NestJS OpenAPI and documentation routes](https://docs.nestjs.com/openapi/introduction).
- [ESLint security rules](https://github.com/eslint-community/eslint-plugin-security).
