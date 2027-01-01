# Mini-library Technical Requirements and Decisions

Created: 2026-11-24.

Last updated: 2027-01-01.

This directory records requirements, alternatives, rationale, and approval status. Product requirements live in [PRDs](../prds/README.md); technical decisions do not change product rules without approval.

The [single ERD](../Engineering/database/database.md) is approved under TD-055. It contains all database diagrams; catalog explanations do not duplicate them.

Project organization is approved in the [architecture overview](../Engineering/architecture/001-project-overview.md), within [Engineering](../Engineering/README.md). TD-049 through TD-052 approve general architecture; explicitly deferred implementation details remain deferred.

## Documents

| Document | Contents |
| --- | --- |
| [Decision register](decisions.md) | Approved/proposed status and history |
| [Project foundation](001-project-foundation.md) | Applications, runtime, framework, official generator |
| [Database/schema](002-database-and-schema.md) | Database/ORM/grouped schemas, approved ERD/localization/deletion |
| [Logging/audit](003-logging-and-audit.md) | Operational diagnostics and reviewable business history |
| [Frontend](004-frontend.md) | React tools, SSR, languages |
| [Architecture/code standards](005-clean-architecture-and-code-standards.md) | Clean Architecture, 500 lines, JSDoc, approved task-specific construction-order process |
| [Password hashing](006-password-hashing.md) | Argon2id and bcrypt comparison |
| [Frontend debate](007-frontend-debate.md) | Astra 6 discussion and historical alternatives |
| [Security/throttling](008-security-and-rate-limiting.md) | Headers, policies, candidate mechanisms |
| [Caching](009-caching.md) | Placement/timing/correctness/invalidation |
| [Testing](010-testing-strategy.md) | Approved behavioral TDD, bounded cases, units/integration/components/browser coverage |
| [Load testing](011-load-testing.md) | Scenarios, metrics, acceptance planning |
| [Input validation](012-input-validation.md) | Zod/class-validator and contract boundaries |
| [Data selection](013-data-selection-and-query-bounds.md) | Mandatory select, bounds, sensitive data |
| [OWASP coverage](014-owasp-security-coverage.md) | Controls, evidence, priorities |
| [Node.js version](015-node-runtime-version.md) | Stable supported runtime/security/pinning |
| [Repository organization](016-repository-organization.md) | Monorepo versus separate repos, independent deployment |
| [Financial data](017-financial-data-and-fine-calculation.md) | Exact money, derived/finalized fines |
| [General scope review](018-general-decisions-review.md) | Seven approved choices, deferred feature details |
| [Dependency versions](019-dependency-version-policy.md) | Latest stable, compatibility, exact pins/lockfile |
| [Backend foundation setup](020-backend-foundation-setup.md) | Express/ESM foundation scope, deferred contracts creation, validated runtime configuration |
| [Task lifecycle](021-task-lifecycle-and-completion.md) | Execution states, independent review, automatic completion, and new cycles for later problems |
| [Frontend foundation setup](022-frontend-foundation-setup.md) | Frontend task order, server and settings, lint, language routes, Base UI, Storybook, response security |
| [Sessions and sign-in](023-sessions-and-sign-in.md) | Server-side sessions, lifetimes, daily cleanup, the official package, open sign-in decisions |

## Decision Lifecycle

- Approved: explicitly stated or accepted by the owner.
- Conditionally approved: binding if the associated tool is chosen; does not choose it by itself.
- Proposed for discussion: reasoned recommendation, not final selection or implementation permission.
- Superseded: retain the old decision with its replacement and reason.
- Update register/related documents when agreement is reached, retaining IDs.
- Verify/pin compatible tool versions before scaffolding and record actual executed commands then.

## Current Phase

The owner requested general choices first and detailed design per feature. The [shortlist](018-general-decisions-review.md) replaced the long question list and was approved in full. General questions are closed; detailed implementation references are not a demand to settle every setting immediately.

The design documents record approvals, not delivery by themselves. Current delivery (2026-12-01): T001 is Completed with the backend delivered; see the [setup record](../Engineering/setup/backend-scaffold.md). T002's configuration is implemented; its lifecycle status and review evidence are recorded in [the task](../Engineering/Tasks/backend/T002-backend-runtime-configuration.md). Frontend, contracts, database and executable database schema remain undelivered. Folder/module/layer organization and ERD are approved; proposed schema filenames are not generated files.

On 2026-11-29, TD-059/TD-060 settled the basic backend foundation and runtime settings. At that planning stage, [T001/T002](../Engineering/Tasks/README.md) were Ready plans, with generation/installation/testing still pending; current delivery is recorded above. The first phase uses Express/ESM; contracts creation waits for its first real transport contract, and external integrations follow separately.

Clean Architecture, file limits, and handler/service JSDoc bind both apps regardless of outstanding tooling details.

Arabic/English interface, extensible metadata under D-032, SEO, security/throttling, selective cache, and unit/E2E/load tests are approved. General tools are settled, but performance thresholds/limits are not; expected usage is unknown.

Backend validation/explicit select are required. OWASP coverage is a control/evidence plan, not certification of an implemented system.

Use latest supported stable Node.js/security patches, checking official releases at setup and pinning a verified number rather than an old default or floating tag.

The approved pnpm-workspace monorepo design comprises independent applications and a small public transport-contract package; under TD-059 the contracts package is created only with the first real public transport contract, and currently only the backend application is delivered. Zod is selected; contract details follow TDR-012/TDR-016.

NestJS, strict TypeScript, modular backend/REST, PostgreSQL, exact decimals, Prisma with specific safe SQL, functional schema groups, and date-derived/frozen gross fines are approved.

Frontend choices include React Router Framework/SSR/data tools, React Hook Form, deferred TanStack Query, i18next/react-i18next, /ar and /en, Arabic default. D-033 requires one complete translation/default data language without both languages per record. Indexing details remain for design.

Other approved tools: Argon2id, Pino/nestjs-pino, @nestjs/throttler, @nestjs/cache-manager/cache-manager, Vitest, React Testing Library, @nestjs/testing/Supertest, Playwright, and Grafana k6. Coverage includes feature-appropriate integration/component/security/contracts. Configure compatible versions during implementation; Redis is not approved.

## Design System and Releases

TD-056/TD-057 approve monochrome Neobrutalism with Tailwind CSS/shadcn/ui, replacing Material UI. [Engineering/design-system](../Engineering/design-system/README.md) contains principles, tokens, component catalog, and usage. Detailed values are an initial visual specification.

TD-058 applies latest stable at setup/upgrades to all apps/contracts/tools, with whole-set compatibility, pinned versions, and lockfile; no silent downgrades or floating deployment resolution.

TD-061/TD-062 were approved on 2026-11-30: use one standing behavioral TDD loop and propose task-specific construction order in How for owner approval. No universal top-down/bottom-up default is selected. TD-063 subsequently approves execution states, independent review and automatic completion without final owner acceptance. On 2026-12-04, TD-073 extends [TDR-021](021-task-lifecycle-and-completion.md) with `<type>/Txxx-<slug>` branching and remote-aware unmerged-task guardrails in `implement-task`, separate `Delivery` tracking (`—` / `PR Open` / `Merged` on approved target `base.ref`) in both task files and index, a multi-commit `submit-task` skill (Draft → bookkeeping push → Ready, `Before:`/`After:` commits & PRs, grounded Mermaid diagrams), and same-repo GitHub Actions merge reconciliation. On 2026-12-30 TD-073 added [automatic readiness after dependency delivery](021-task-lifecycle-and-completion.md#automatic-readiness-after-dependency-delivery) for unstarted plans whose sole blocker is delivery. Independent continuation during unresolved drift remains a separate pending question.

## Details for Implementation

pnpm/Zod are settled. Verify exact versions and shared-contract/NestJS integration without treating those approvals as approval of every proposed tool.

TD-085 removes the backend's unused CORS setting. TD-076 through TD-084 settle the session mechanism, its lifetimes, its package, the path of its cookie, the request-forgery check, its tables, hashing cost and sign-in limits; [TDR-023](023-sessions-and-sign-in.md#open-decisions) lists what is still open for sign-in. Design admin permissions, API documentation, mail delivery, cover storage, hosting/deployment/backups. TD-068 now settles the foundational Problem Details error envelope; feature-specific errors/contracts still follow their operations. General tools are settled; security/cache/test/operations policy details follow their features.

## Approved Foundation Continuation — 2026-12-01

Owner answer, 2026-12-01 conversation approves TD-064–TD-071 in the [register](decisions.md): Nest-first, lint/format, clean bootstrap, operational logging, versioned HTTP/Problem Details/StandardSchemaValidationPipe, CORS/body-limit settings, local fail-fast Prisma/PostgreSQL and Terminus health. TD-029 is now Approved: Nest built-in security headers, no Helmet; its prior proposal history is retained. Frontend HTML/session credentials stay separate.

[T003–T009](../Engineering/Tasks/README.md) were approved as plans on 2026-12-01. As of 2026-12-03, T003, T004 and T010 are Completed; following an owner-reported bootstrap maintainability issue after T004, the owner approved TD-072 (superseding TD-066's entry/bootstrap structure while preserving T004's Completed history) and added linked task [T010](../Engineering/Tasks/backend/T010-bootstrap-stage-composition.md) (Completed 2026-12-03) before T005 in the updated TD-062 sequence `T003 → T004 → T010 → T005 → T006 → T007 → T008 → T009`. T005 (operational logging) was Completed on 2026-12-04 and Merged via PR #1; T006 was Completed on 2026-12-07 and Merged on 2026-12-08 via PR #2 after owner answers refined TD-067/TD-068/TD-069; T007 was groomed and Completed on 2026-12-21 with owner-approved CORS contract refinements under TD-069 and Merged on 2026-12-26 via PR #3; T008 was groomed on 2026-12-26 with owner-approved Prisma 8 (TD-009/TD-070) and a generated-output lint exemption (TD-065); T008 was implemented the same day, Completed and Merged via PR #4; T009 was groomed and implemented on 2026-12-28, Completed and Merged via PR #5. [TDR-020](020-backend-foundation-setup.md) lists the original runtime settings, T005's LOG_LEVEL, T006's BODY_LIMIT, T007's CORS_ORIGINS (removed by TD-085 in T026) and T008's DATABASE_URL, all implemented. T008 adds no business Prisma models/tables/migrations; startup and E2E tests require its isolated Compose PostgreSQL. PRDs/ERD need no updates because no product rules or business schema change.

## Approved Frontend Foundation — 2026-12-29

Owner answers, 2026-12-29 conversation approve TD-074/TD-075 and refine TD-040, TD-047, TD-057, TD-058, TD-064 and TD-065. [TDR-022](022-frontend-foundation-setup.md) holds the details. The order is T011 (Node upgrade, backend) → T012 → T013 → T014 → T015 → T016 → T017 (frontend). T011 moved the runtime pin to 26.15.1 on 2026-12-29. T012 delivered the frontend workspace on `main` in PR #7 on 2026-12-30. See the [task index](../Engineering/Tasks/README.md) for current readiness. PRDs and the ERD need no updates, because no product rule or schema changes.

## Approved ERD Summary

- Thirteen tables with documented fields, relationships, and consistency rules: twelve under TD-055 and `sessions` under TD-081.
- Separate per-owner translation tables with compound owner/language keys; add languages without columns.
- `default_locale` has a matching translation; interface starts in Arabic/English.
- One or more authors, one category, optional file-referenced `cover_ref`.
- `deleted_at`/`deleted_by` preserve history/returns/settlement while blocking new requests/handovers.
- Financial records directly reference loans. One full-remaining payment after return; waivers remain distinct from cash.

Cover provider, money precision, executable constraints/indexes, deployment settings, and explicitly deferred ERD details remain for implementation design.
