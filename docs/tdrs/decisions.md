# Technical Decision Register

Last updated: 2026-11-30.

| ID | Status | Decision or proposal | Document |
| --- | --- | --- | --- |
| TD-001 | Approved | Backend and frontend applications. Monorepo approval is in TD-041; tool/folder setup details follow later. | [Project foundation](001-project-foundation.md) |
| TD-002 | Approved | Node.js is the backend runtime. TD-040 subsequently settles the release policy; pin the actual version at setup. | [Project foundation](001-project-foundation.md) |
| TD-003 | Approved | React is the frontend framework. | [Frontend](004-frontend.md) |
| TD-004 | Approved | After NestJS approval, scaffold with its official terminal generator, not a manually reconstructed skeleton. Use nest new for the application and nest generate for its parts. | [Project foundation](001-project-foundation.md) |
| TD-005 | Approved | Split Prisma definitions into functionally related files rather than one file. Questions 5/6 approved Prisma and the grouping level. | [Database](002-database-and-schema.md) |
| TD-006 | Approved | Operational/error logging is required. TD-011 selects Pino; operational configuration remains for implementation. | [Logging](003-logging-and-audit.md) |
| TD-007 | Approved | NestJS approved for the backend through question 1. | [Project foundation](001-project-foundation.md) |
| TD-008 | Approved | PostgreSQL approved through question 4. | [Database](002-database-and-schema.md) |
| TD-009 | Approved | Prisma for PostgreSQL access and migrations, with specific safe SQL when needed; approved after explaining question 5. | [Database](002-database-and-schema.md) |
| TD-010 | Approved | Group related Prisma models in multiple files within one logical schema and migration history. Approved after question 6; split oversized files under the 500-line limit. | [Database](002-database-and-schema.md) |
| TD-011 | Approved | Pino through nestjs-pino for operational logs. Business audit design/storage remains with the relevant operations while preserving product traceability; logger approval alone does not approve an audit implementation. | [Logging](003-logging-and-audit.md) |
| TD-012 | Approved | TypeScript strict checking in backend and frontend. | [Project foundation](001-project-foundation.md) |
| TD-013 | Approved | One modular backend consumed through a REST API. | [Project foundation](001-project-foundation.md) |
| TD-014 | Approved | React Router Framework with SSR for public content and built-in data tools. SEO requirements changed the browser-only proposal. Defer TanStack Query until a demonstrated need. | [Frontend](004-frontend.md) |
| TD-015 | Superseded | The previous Material UI choice is superseded by TD-057: Tailwind CSS and shadcn/ui for the custom design system. Localization and SSR requirements remain. | [Frontend](004-frontend.md) |
| TD-016 | Approved | Clean Architecture in both applications, separating responsibilities and pointing dependencies toward inner rules. | [Code standards](005-clean-architecture-and-code-standards.md) |
| TD-017 | Approved | No source file may exceed 500 lines. Proposed counting/exemption details in the document are not additional approvals. | [Code standards](005-clean-architecture-and-code-standards.md) |
| TD-018 | Approved | Meaningful JSDoc for every service or operation-handling function, explaining behavior. | [Code standards](005-clean-architecture-and-code-standards.md) |
| TD-019 | Approved | Argon2id for backend password hashing instead of bcrypt for this new project; concrete package and final parameters remain undecided. | [Password hashing](006-password-hashing.md) |
| TD-020 | Approved | React Hook Form from the start for recurring forms after the Astra 6 discussion. Validation-library choice is separate and detailed in TDR-012. | [Frontend](004-frontend.md) and [Validation](012-input-validation.md) |
| TD-021 | Approved | Arabic/English interface. D-032 supersedes the original-language-only metadata restriction. | [Frontend](004-frontend.md) |
| TD-022 | Approved | Book-page SEO is required in version one. | [Frontend](004-frontend.md) |
| TD-023 | Approved | Application security is fundamental; concrete packages/policies were not settled by this requirement alone. | [Security](008-security-and-rate-limiting.md) |
| TD-024 | Approved | Rate limiting is required, with an appropriate package and policies. | [Security](008-security-and-rate-limiting.md) |
| TD-025 | Approved | Selective caching of some data/services is required; placement and mechanisms need design. | [Caching](009-caching.md) |
| TD-026 | Approved | Unit tests are required. | [Testing](010-testing-strategy.md) |
| TD-027 | Approved | End-to-end tests are required. | [Testing](010-testing-strategy.md) |
| TD-028 | Approved | Load testing is required. Expected usage is unknown; no acceptance load figure is approved. | [Load testing](011-load-testing.md) |
| TD-029 | Proposed for discussion | Security headers through Helmet or the NestJS built-in mechanism as supported by the chosen version/adapter, also covering frontend HTML. | [Security](008-security-and-rate-limiting.md) |
| TD-030 | Approved | @nestjs/throttler for rate limiting; version, limits, policy, and counter storage are designed with each relevant area. | [Security](008-security-and-rate-limiting.md) |
| TD-031 | Approved | @nestjs/cache-manager with cache-manager for selective caching. Design store, keys, invalidation, and TTLs per feature. Redis was not approved. | [Caching](009-caching.md) |
| TD-032 | Approved | Add real integration, component, permission/security, and contract coverage to the approved test levels. | [Testing](010-testing-strategy.md) |
| TD-033 | Approved | Vitest for both applications, React Testing Library for components, @nestjs/testing with Supertest for HTTP, and Playwright for browser tests. Verify version compatibility at setup; configure during implementation. | [Testing](010-testing-strategy.md) |
| TD-034 | Approved | Grafana k6 for load tests, with acceptance criteria defined later; start measuring once the first testable flow exists. | [Load testing](011-load-testing.md) |
| TD-035 | Approved | Backend input validation is mandatory; TD-038 subsequently selects Zod. | [Validation](012-input-validation.md) |
| TD-036 | Approved | Explicit select of required database fields, including relations and returned records. Fetching everything and deleting fields afterward is not a substitute. | [Data selection](013-data-selection-and-query-bounds.md) |
| TD-037 | Approved | Security review covers the owner-provided OWASP Node.js cheat sheet and system-appropriate controls beyond Helmet alone. | [Security coverage](014-owasp-security-coverage.md) |
| TD-038 | Approved | Zod for validation with narrow, safe contracts and documented integration for the selected version. TD-043 approves a small shared public package; define contracts later. | [Validation](012-input-validation.md) |
| TD-039 | Proposed for discussion | A control matrix covering access, sessions, input/output, pressure, errors, dependencies, and operations, with evidence for each applicable control. | [Security coverage](014-owasp-security-coverage.md) |
| TD-040 | Approved | Latest stable supported Node.js with security patches, verified against official sources at setup. The recorded reference snapshot is 26.13.1 LTS; see the runtime document for re-verification. | [Runtime version](015-node-runtime-version.md) |
| TD-041 | Approved | One workspace monorepo with independently built/deployed backend and frontend. TD-042 later settles the package manager; TD-043 settles the small shared public package. | [Repository organization](016-repository-organization.md) |
| TD-042 | Approved | pnpm for both applications and workspace packages. Pin its exact version after setup compatibility checks. | [Project foundation](001-project-foundation.md) and [Repository organization](016-repository-organization.md) |
| TD-043 | Approved | A small internal public transport-contract package independent of NestJS, Prisma, React, and domain rules; approved through question 7. | [Repository organization](016-repository-organization.md) and [Validation](012-input-validation.md) |
| TD-044 | Approved | Exact decimal money such as Decimal, without floating-point arithmetic; storage precision and transport representation are designed later. Question 8. | [Financial data](017-financial-data-and-fine-calculation.md) |
| TD-045 | Approved | Derive fines from dates during the loan and freeze the gross amount at confirmed return, separately from payments/waivers. Approved after explaining question 9. | [Financial data](017-financial-data-and-fine-calculation.md) |
| TD-046 | Approved | i18next with react-i18next for interface/messages, keeping language/direction consistent between server and client. Question 14. | [Frontend](004-frontend.md) |
| TD-047 | Approved | Explicit /ar/... and /en/... routes, Arabic default, honoring explicit route language. Multilingual metadata follows D-032; canonical/indexing details follow later. Question 15. | [Frontend](004-frontend.md) |
| TD-048 | Approved | Every backend integration needing setup, connection, or provider registration has a named module. All NestJS module imports arrays, including integration modules and project-created DynamicModules, contain named references only: no inline calls, config objects, or factories. Registration definitions are separate; secrets come from configuration. | [Project foundation](001-project-foundation.md) and [Backend architecture](../Engineering/architecture/002-backend-architecture.md) |
| TD-049 | Approved | Code/shared layout: apps/backend, apps/frontend, packages/contracts; platform for technical integrations and shared for application-local independent utilities. Architecture docs live in docs/Engineering/architecture. | [Project overview](../Engineering/architecture/001-project-overview.md) |
| TD-050 | Approved | Initial business modules: identity, catalog, circulation; circulation initially owns loans, fines, payments, and waivers. | [Backend architecture](../Engineering/architecture/002-backend-architecture.md) |
| TD-051 | Approved | Backend features separate domain/application/infrastructure/presentation responsibilities with ports for actual needs and module wiring. Create only useful parts; rules/orchestration remain independent of frameworks/storage. | [Backend architecture](../Engineering/architecture/002-backend-architecture.md) |
| TD-052 | Approved | Feature-oriented frontend with components/hooks/api as needed and an application-wide shared area. Extract independent logic and orchestration when behavior needs it; use React Router data tools and do not force empty layers. | [Frontend architecture](../Engineering/architecture/003-frontend-architecture.md) |
| TD-053 | Approved | One financial table directly linking every payment/waiver to a loan, without an allocation table, under D-031. TD-055 later approves the current design; verify executable syntax at implementation. | [Financial data](017-financial-data-and-fine-calculation.md) |
| TD-054 | Approved | Separate book and category translation tables with direct owner relations. This approval initially covered separation; TD-055 subsequently approves the remaining current design. | [Approved ERD](../Engineering/database/database.md) |
| TD-055 | Approved | Approve the current 12-table ERD, fields, relationships, and documented consistency rules, including separate translations/fallback, soft deletion, cover reference, and direct financial records. Explicitly deferred details remain open. No database/Prisma implementation was created. | [Database](002-database-and-schema.md) and [Approved ERD](../Engineering/database/database.md) |
| TD-056 | Approved | Bold Neobrutalism with visible borders and hard shadows, using only black, white, and neutral grays. Detailed tokens/components are an initial specification for visual review. | [Design system](../Engineering/design-system/README.md) |
| TD-057 | Approved | Tailwind CSS styling and locally owned/customizable shadcn/ui components replace Material UI in TD-015, with RTL/LTR and SSR. Record the primitive base and versions at setup. | [Frontend](004-frontend.md) and [Design system](../Engineering/design-system/README.md) |
| TD-058 | Approved | Latest stable non-prerelease libraries/tools at setup and updates, with compatibility checks, pinned versions, and lockfile. No silent downgrade or floating deployment resolution. Applies to backend, frontend, and tooling. | [Dependency versions](019-dependency-version-policy.md) |
| TD-059 | Approved | Basic backend foundation: Express with ESM in the official NestJS scaffold, pnpm workspace/build/run/unit/HTTP tests; verify compatibility before execution. Defer contracts-package creation until the first real public contract and integrations to later work. The approved monorepo paths remain unchanged. | [Backend foundation setup](020-backend-foundation-setup.md) |
| TD-060 | Approved | Backend-private RuntimeConfigModule using @nestjs/config with Zod; validate before listening. PORT defaults to 3000 and accepts integers 1–65535; HOST defaults to 127.0.0.1; NODE_ENV defaults to development and accepts development/test/production. Optional apps/backend/.env, process priority, invalid explicit settings fail safely. PORT uses fully matched canonical decimal form `^[1-9][0-9]*$` within 1–65535; leading zeros rejected (clarified by owner 2026-12-01). | [Backend foundation setup](020-backend-foundation-setup.md) |
| TD-061 | Approved | Standing behavioral TDD: approved examples, meaningful Red before each authored behavior change, minimum Green, refactor/repeat; sufficient levels plus required boundary checks. Bounded generation/test enablement and disposable exploration, honest Green coverage/refactoring; new deviations need owner approval. | [Testing](010-testing-strategy.md#approved-development-method--td-061) |
| TD-062 | Approved | Propose and explain task-specific construction order in How and obtain owner approval as part of the plan before execution. Reuse exact prior applicable task-specific approvals. No universal top-down/bottom-up order; follow TD-061 in either direction without changing architecture dependency rules. | [Code standards](005-clean-architecture-and-code-standards.md#task-specific-construction-order--td-062) |
| TD-063 | Approved | Ready initial entry, In Progress execution, Blocked for essential blockers, In Review for actual independent review, and automatic Completed after criteria, required checks, documentation and independent review pass; no final owner acceptance gate. Later reported issues use a new linked plan-task/implement-task cycle, preserving completed history. | [Task lifecycle](021-task-lifecycle-and-completion.md) |

## Sources

On 2026-11-25, the owner requested general technical decisions first and implementation details when each area is built. After a high-effort Astra 6 discussion, the [shortlist](018-general-decisions-review.md) became the relevant question set. Its proposals were later approved in full. Detailed policy notes, including TD-031's cache-key/invalidation design, remain feature-level design work.

- TD-001 through TD-006 came from the initial technical-documentation request. TD-004/TD-005 were initially conditional; later NestJS/Prisma approvals resolved those conditions.
- TD-007 through TD-009 were owner proposals. NestJS/PostgreSQL were approved first; Prisma followed its explanation.
- TD-010 through TD-015 began as source-informed proposals. Agent debate is not owner approval. TD-012/TD-013 were approved, then TD-010 after explanation, TD-014/TD-015 with the frontend questions, and Pino under TD-011 with the shortlist.
- TD-016/TD-017/TD-018 were explicit code-quality requirements. The Argon question led to Argon2id, approved in TD-019 with the shortlist.
- TD-020 followed the requested high-effort Astra 6 review and was approved with the frontend questions.
- TD-021 through TD-028 came from the language/SEO/security/rate-limit/cache/test requirements. A subsequent answer stated original-language metadata and unknown usage volume; metadata scope later changed under D-032.
- TD-029 through TD-034 began as proposals. The shortlist approved TD-030 through TD-034; TD-029 remains for header-mechanism design. No packages were installed by recording approval.
- TD-035/TD-036/TD-037 were explicit validation/select/OWASP-review instructions. TD-038/TD-039 followed high-effort Astra 6 review; Zod was later approved, while TD-039 remains a detailed security proposal.
- TD-040 follows the owner's security-motivated request for latest stable Node.js. Its reference snapshot came from official sources reviewed on 2026-11-24, not an installed or application-compatibility-verified runtime.
- TD-041 followed high-effort Astra 6 discussion and explicit monorepo approval on 2026-11-25. That approval did not choose a package manager, validator, or sharing scope.
- The following 2026-11-25 message approved pnpm/Zod: TD-038 was settled and TD-042 added, without authorizing installation/scaffolding during documentation.
- TD-053 follows approval of the financial proposal after the simplified diagram was shown.

## Decision History

The early register had no superseded technical decisions. TD-015 was subsequently superseded by TD-057 on 2026-11-27; retain its history.

TD-014's proposal changed after SEO and bilingual requirements were confirmed. The earlier proposal was never approved and remains historical context in the frontend debate.

On 2026-11-25, TD-041 moved from proposed to approved. TD-038 was also approved and TD-042 added. Prior comparisons remain explanations of the choices, not current open questions.

The owner approved backend/database questions 1, 2, 3, 4, 7, and 8: NestJS, strict TypeScript, modular backend/REST, PostgreSQL, a small public contract package, and exact decimal money. Questions 5/6/9 required explanation; Prisma/safe SQL, model grouping, and fine calculation/freezing were approved in the next answer. Neither answer authorized application implementation or unrelated question groups.

The same follow-up approved frontend/language questions 10 through 15: TD-014/TD-015/TD-020 were approved, TD-046/TD-047 added, built-in framework data tools selected, and TanStack Query deferred until needed. Other security/logging/cache/test/operations choices retained their own status; no apps/packages were created.

The owner then accepted all seven shortlist recommendations on 2026-11-25. This approved TD-011, TD-019, and TD-030 through TD-034, including all tools in question six and Vitest for both applications. Detailed audit/header/store/version/limit/operations designs remained deferred. Redis was not approved; TD-029 and TD-039 remained proposals.

On 2026-11-25, the owner requested separate backend/frontend Engineering documents and a module rule for every integration, then explicitly clarified that it applies to every module. TD-048 therefore requires named references in every imports array, with setup outside it even in integration modules. High-effort Astra 6 review informed the explanation. Proposed module names/boundaries/paths were still drafts at that stage; no apps/packages were created.

Engineering was placed under docs/Engineering beside prds/tdrs on 2026-11-25. Relocation and clearer feature-layer explanations did not independently approve the remaining architecture draft.

On 2026-11-26, the owner approved all four architecture points: code/shared organization, three business modules, need-based feature internals, and feature-oriented frontend. TD-049 through TD-052 were added. Feature implementation details, sessions/tables/transactions/security/cache/versions/operations/load targets were still deferred at that point. TD-029/TD-039 were not approved; no application was generated.

TD-054 followed explicit approval to separate translation tables. The accompanying cover_ref question was not full ERD approval at that time; TD-055 later supplied that approval.

On 2026-11-26, the owner approved the current ERD and requested synchronized product/technical documentation. TD-055 and D-033 through D-035 record the result. Explicitly unresolved sessions, storage provider, money precision, operational settings, and other deferred details remain open. Recording approval does not authorize scaffolding or migrations.

On 2026-11-27, the owner requested monochrome Neobrutalism, Tailwind CSS, and shadcn/ui. TD-056/TD-057 were added and TD-015 superseded. Design-system documents were prepared with high-effort Astra 6 review; detailed token values remain a working visual specification rather than separate owner approvals.

During that work, the owner prioritized latest library versions. TD-058 applies the policy to backend/frontend/contracts/tooling without implying installed packages, generated applications, or unverified version choices.

On 2026-11-29, the owner requested backend scaffolding through task planning, selected a basic runnable foundation, and deferred contracts-package creation until its first real public contract. Follow-up answers explicitly approved Express with ESM, @nestjs/config with Zod in an owning module, and the concrete runtime defaults/loading/failure rules in TDR-020. TD-059/TD-060 add detail without superseding existing architecture or product decisions. T001/T002 were Ready plans at that time; no application/packages/runtime upgrade were executed during this planning pass. Later delivery is recorded in the task index and the backend setup record.

On 2026-11-30, the owner explicitly accepted question 1's standing behavioral TDD proposal after the high-effort Astra/Claude discussion (TD-061), then accepted question 2's task-specific construction-order proposal after the example was explained (TD-062). These approvals authorize synchronization into the three task skills and technical documentation. They do not approve intermediate task states, autonomous status/closure/review authority, or continuation during unresolved drift. PRDs and their decision register were checked: no business rule or product outcome changes, so no product-decision edit is required. No application was implemented.

Later on 2026-11-30, the owner accepted the execution/review lifecycle and explicitly chose automatic Completed after successful independent review and checks instead of final owner approval (TD-063). They also confirmed that later discovered problems are handled through a new plan-task then Ready implement-task cycle, retaining the earlier completed record. Independent continuation during unresolved drift remains a separate undecided question.
