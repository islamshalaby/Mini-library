# General Technical Decision Scope Review

Document: TDR-018.

Reviewed: 2026-11-25.

## Owner Request

This stage covers general technical choices. Discuss each area's implementation details when designing/building it. The owner requested high-effort Astra 6 review of the previous question list and a proportionate set of questions with alternatives/recommendations.

## Debate Outcome

The primary agent and Astra 6 agreed on seven remaining general topics. Do not reopen approved requirements or treat tool approval as approval of settings/stores/operational services.

These were recommendations when first shown. On 2026-11-25 the owner accepted them all, including every tool in question 6. Approval comes from the owner, not agent consensus. No packages/apps were created by that acceptance.

## Approved General Choices

Shortlist numbering is independent of the earlier questions and TD IDs. Alternatives remain as rationale. Related decisions: TD-019, TD-011, TD-030 through TD-034. Deferred details remain deferred.

| Question | Topic | Approved recommendation | Alternative |
| --- | --- | --- | --- |
| 1 | Password hashing | Argon2id | bcrypt |
| 2 | Operational logging | Pino through nestjs-pino | Built-in NestJS logger or Winston |
| 3 | Throttling | @nestjs/throttler | rate-limiter-flexible |
| 4 | Caching | @nestjs/cache-manager with cache-manager | Select at first use, comparing direct integration then |
| 5 | Additional test coverage | Integration, component, security, contracts as appropriate | Only previously approved unit/E2E/load levels initially |
| 6 | Functional-test tools | The set below, each tool independently selected | Jest instead of Vitest, Cypress instead of Playwright, or discuss an individual tool |
| 7 | Load-test tool/timing | Grafana k6 | Artillery |

### Question 6 Tools

| Purpose | Approved tool |
| --- | --- |
| Backend/frontend unit and integration runner | Vitest, after setup compatibility checks |
| React component behavior | React Testing Library |
| NestJS setup and HTTP testing | @nestjs/testing with Supertest |
| Browser E2E | Playwright |

These tools serve different purposes. Choosing Jest instead of Vitest would not force Playwright to become Cypress. The owner could approve the set or alter individual items. Reviewed NestJS documentation includes Vitest examples; this does not pin an application version before setup.

## Approval Boundaries

- Algorithm approval does not fix final hashing parameters/package/version; benchmark the target environment.
- Operational-logger approval does not approve an audit-store implementation or log collection service.
- Throttling approval does not choose numeric limits or counter store. Header mechanisms follow framework/adapter setup; applicable approved OWASP requirements remain.
- Cache package approval does not select Redis, keys, TTLs, or invalidation. Design with the first relevant feature and choose storage for actual needs.
- Broader coverage does not require every test level for every function; use feature behavior/risk.
- Test tools do not settle configuration/coverage percentages/scenarios. k6 does not settle unknown load targets; decide them before acceptance.

## Disposition of Earlier Questions

Questions 1 through 15 were already resolved and are not reopened.

| Earlier question | New location/timing |
| --- | --- |
| 16 | Shortlist question 1 |
| 17-19 | Authentication, administrator management, financial workflows in their own phases |
| 20 | OWASP scope approved; control details with applicable areas |
| 21 | Header mechanism at framework/adapter setup |
| 22 | Shortlist question 3 |
| 23 | Operational logger in question 2; business history with operations |
| 24 | Shortlist question 4 |
| 25 | Cache store when needed, before use |
| 26 | Shortlist question 5 |
| 27-29 | Question 6 tools, each independently chosen |
| 30 | Shortlist question 7 |
| 31-32 | Line counting/check/review details at setup; 500-line and JSDoc rules remain |
| 33-34 | Mail/cover tools with their features |
| 35-37 | Deployment, monitoring, backup/restore before production |
| 38 | Versions/compatibility/package boundaries at setup; approved architecture/policies remain |
| 39-41 | Security/database/cache boundaries with consuming features |
| 42 | Book indexing design; approved languages/routes remain |
| 43 | Measure first suitable flow; define acceptance load targets |

Deferral schedules design; it neither cancels requirements nor permits enabling a feature without its controls. TTLs, isolation/indexes, session type, and hosting provider are not all questions to settle now.

## Reviewed Sources

Reviewed on 2026-11-25:

- [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).
- [nestjs-pino upstream](https://github.com/iamolegga/nestjs-pino).
- [NestJS throttling](https://docs.nestjs.com/security/rate-limiting).
- [NestJS caching](https://docs.nestjs.com/techniques/caching).
- [NestJS testing](https://docs.nestjs.com/fundamentals/testing).
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/).
- [Playwright](https://playwright.dev/docs/intro).
- [Grafana k6](https://grafana.com/docs/k6/latest/).
