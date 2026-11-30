# Functional and Security Testing Strategy

Document: TDR-010.

Last updated: 2026-11-27.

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

## Implementation Approach

Add behavioral tests with each functional slice. Domain tests stay fast/framework-independent. Integration/browser tests use isolated resettable data; control the clock rather than waiting real days.

Verify meaningful outcomes, not only internal calls or package behavior. Do not use an arbitrary coverage percentage as sole quality evidence. Tests follow architecture, file limits, and relevant handler-documentation rules.

## Approved Design Scenarios

Implement alongside features under TD-055; no application tests were written/run during documentation:

- Create books/categories with one complete translation; reject a default language without its translation; display the requested or full fallback translation.
- Search translations without duplicate book results; add a language without schema-column changes.
- Hiding blocks display/request/handover, including earlier requests, while preserving returns/payments/waivers/history.
- One full-remaining payment per loan after return; reject duplicates/over-waivers and preserve copy/book traceability.
- Copy/member-limit contention and deletion-versus-handover races preserve transaction rules.

## Design-System Review

When implementing components, verify monochrome states, focus, keyboard behavior, both directions, fallback, portals, and SSR. Review long text, zoom, reduced motion, forced colors, and grayscale cover display under the [design system](../Engineering/design-system/README.md).

TD-058 upgrades require impact-appropriate checks. Recopied shadcn source does not guarantee retained behavior/customization without review.

## References

Reviewed on 2026-11-24:

- [NestJS testing tools](https://docs.nestjs.com/fundamentals/testing).
- [Vitest introduction](https://vitest.dev/guide/).
- [React Testing Library behavior testing](https://testing-library.com/docs/react-testing-library/intro/).
- [Playwright browser testing](https://playwright.dev/docs/intro).
