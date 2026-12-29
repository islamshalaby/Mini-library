# Functional and Security Testing Strategy

Document: TDR-010.

Last updated: 2026-12-29.

## Approved

Unit and end-to-end testing are explicit requirements. [Load testing](011-load-testing.md) is also approved. The owner additionally approved feature-appropriate integration, component, security, and contract coverage and the tool set in shortlist question 6. Detailed cases/configuration follow implementation.

## Approved Test Levels

| Level | Evidence | Library examples |
| --- | --- | --- |
| Unit | Isolated rule/function correctness | Fine calculation, Cairo dates, eligibility |
| Integration, per feature | Real component/storage integration | Handover/return transactions, constraints, payment/waiver |
| API, within E2E design | Requests through backend application | Authentication, authorization, input validation, error contracts |
| Components, per feature | User-facing interaction | Field errors, language change, rejected operations |
| Browser E2E | Complete frontend/backend journey | Registration, activation, confirmed loan, return/payment |
| Security/contracts, per feature | Access/integration boundaries | Cross-account isolation, rate limits, stable responses |

These levels complement each other. Mocked unit tests do not prove real database transactions/constraints.

## Approved Tools

- Vitest for backend/frontend unit/integration tests; React Testing Library for frontend behavior. Verify version compatibility at setup.
- @nestjs/testing with Supertest for backend/HTTP. A generated configuration does not silently replace Vitest; investigate integration conflicts.
- Playwright for a measured set of essential journeys in both languages; expand browser coverage as needed.
- Recommend an isolated PostgreSQL test database using real migrations; a different database does not verify PostgreSQL-specific behavior.

## Core Scenarios

- A member holding two copies and making two simultaneous requests never exceeds three.
- Two members competing for the last copy never both receive active loans for it.
- Confirmed return closes the loan and stops accrual without treating return as payment.
- EGP 5 per overdue calendar day per book, uncapped, including midnight, Cairo dates, and seasonal clock changes.
- Overdue copies or outstanding debt block new loans.
- Repeated/concurrent payment or waiver attempts preserve balances; finalize retry policy before final acceptance cases.
- Prevent member privilege escalation/cross-account access. Test throttling without mass-sending real email.
- Arabic/English content/direction, translations, D-033 fallback, missing requested language, and per-owner locale uniqueness.
- Public content/metadata in initial SSR HTML, correct missing-book HTTP status, and no cross-session leakage.
- Cache expiry/invalidation after edits/returns; stale state never authorizes writes.
- Every route has appropriate schema/DTO coverage; reject repeated scalars, ambiguous coercion, and forbidden nested properties.
- Seed identifiable secrets and assert their absence from JSON/HTML/route payloads/logs/cache; inspect projections.
- Link controls to the [OWASP matrix](014-owasp-security-coverage.md), including applicable sessions/CSRF, errors, and documentation routes.

## Approved Development Method — TD-061

The owner approved behavioral TDD on 2026-11-30 after high-effort Astra 6 and Claude Opus 5.5 consultation. This is one standing project discipline; do not choose test-first versus whole-feature-then-tests independently for each task. Existing approved test tools and coverage remain binding.

1. Derive observable scenarios from approved requirements, acceptance criteria, and grounded examples. Ask about unknown expected outcomes instead of encoding assumptions. Keep a scenario list; do not write every automated test upfront.
2. Select one small behavior and write its executable example before implementing that behavior change. Use a sufficient test level and retain required component, HTTP, database/integration, and browser boundary checks.
3. Run it and observe meaningful Red caused by the missing/incorrect behavior. Tooling, imports, compiler, or environment errors alone do not establish behavioral Red. Add only the minimum non-behavioral skeleton needed to reach the relevant assertion.
4. Implement enough to reach Green while keeping relevant existing tests passing. Do not implement the whole feature and then return to its tests.
5. Refactor with relevant tests Green and repeat. A neighbor case needing a new code change needs failing evidence first; additional coverage of already-satisfied behavior may start Green and is reported honestly.
6. Verify the delivered outcome at its real boundaries. Record meaningful Red/Green commands/results and applicable bounded exceptions concisely; no separate commit or ritual log is required per cycle. Expected values come from approved examples or independent reasoning, not the production function under test.

### Bounded cases and evidence

- **Official generation/test enablement:** permit only the approved-scope generator and minimum wiring needed to execute tests. State reason, scope, and exit evidence before use. Finish with the relevant approved build/start/DI/smoke checks. Correct generated code may immediately pass; do not delete it or invent endpoints/migrations/tools to manufacture Red. Authored runtime defaults, validation, precedence, and startup failure rules remain test-first.
- **Disposable exploration:** state the technical question and exit condition before a bounded probe. Keep untested exploratory code out of delivery; establish honest failing evidence against the delivery baseline and implement the delivered behavior through the normal loop. Reuse useful knowledge/techniques. This approval imposes no mandatory timebox or branch convention.
- **Protected refactoring/correct existing behavior:** adequate Green tests can protect a behavior-preserving refactor. Add characterization coverage first if protection is missing, checking it against approved intent. Artificial Red and mutation testing are not mandatory.
- **Static/editorial/visual work:** apply appropriate already-approved checks/reviews rather than inventing behavioral failures for pure formatting. Configuration validation, accessibility semantics, localization, interaction states, required error wording, and sensitive output are observable requirements, not blanket category exemptions. Replacing required evidence because automation is not feasible needs an explicit proposal and owner approval before affected work. Routine already-approved manual/visual reviews do not require repeated permission.
- **No standing extra waiver:** time pressure, difficult tests, and emergencies do not automatically permit feature-then-tests. New exceptions or departures from required evidence need the owner's decision before affected execution. Silence is not approval.

Mocked calls do not prove real persistence, constraints, transactions, or concurrency guarantees. Use appropriate real-engine checks and control relevant contention; assert approved success and committed integrity so rejecting every operation cannot pass the intended outcome. Test levels/tools vary with the claim; the test-before-behavior-change discipline stays fixed.

### Approval scope and history

The earlier strategy required tests with each functional slice without settling test/code order. TD-061 now settles that order. [TD-062](005-clean-architecture-and-code-standards.md#task-specific-construction-order--td-062) separately approves task-specific construction order in How; neither decision mandates a universal top-down/bottom-up direction. [TD-063](021-task-lifecycle-and-completion.md) separately approves execution states, independent review and automatic completion after all required gates pass. Independent continuation during unresolved drift remains under consultation. No application implementation, installation, database execution, new testing framework, or automatic trial period is authorized by this documentation update.

Domain tests stay fast/framework-independent. Integration/browser tests use isolated resettable data and controlled clocks. Tests follow architecture, file limits, and handler-documentation rules. Arbitrary coverage percentages alone are not quality evidence.

## Approved Design Scenarios

Implement alongside features under TD-055; no application tests were written/run during documentation:

- Create books/categories with one complete translation; reject a default language without its translation; display the requested or full fallback translation.
- Search translations without duplicate book results; add a language without schema-column changes.
- Hiding blocks display/request/handover, including earlier requests, while preserving returns/payments/waivers/history.
- One full-remaining payment per loan after return; reject duplicates/over-waivers and preserve copy/book traceability.
- Copy/member-limit contention and deletion-versus-handover races preserve transaction rules.

## Design-System Review

When implementing components, verify monochrome states, focus, keyboard behavior, both directions, fallback, portals, and SSR. Review long text, zoom, reduced motion, forced colors, and grayscale cover display under the [design system](../Engineering/design-system/README.md).

Storybook is the review tool (owner answer, 2026-12-29). Playwright opens the built stories for the browser checks. Stories complement tests of the real server-rendered pages and do not replace them. Playwright starts with Chromium only and widens when a need appears.

TD-058 upgrades require impact-appropriate checks. Recopied shadcn source does not guarantee retained behavior/customization without review.

## References

Reviewed on 2026-11-24:

- [NestJS testing tools](https://docs.nestjs.com/fundamentals/testing).
- [Vitest introduction](https://vitest.dev/guide/).
- [React Testing Library behavior testing](https://testing-library.com/docs/react-testing-library/intro/).
- [Playwright browser testing](https://playwright.dev/docs/intro).
