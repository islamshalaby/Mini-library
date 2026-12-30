# Mini-library Engineering

Each engineering topic has its own named directory and documents. Current topics are architecture/, database/, design-system/, and Tasks/. Add future topics in dedicated directories.

Product requirements: [PRDs](../prds/README.md). Technical decisions/status: [TDRs](../tdrs/README.md).

## Tasks

Directory: `docs/Engineering/Tasks/`, with backend tasks in `backend/` and frontend tasks in `frontend/`. Read the [single task index](Tasks/README.md) before planning new work. Both directories share one sequential `Txxx` numbering scheme. Each task records its original creation date and addresses one problem with What, Why, How, a grounded Example inside What, decisions, and open questions. Resolve architecture and applicable database changes with the owner; do not fill gaps with assumptions.

Synchronize affected PRDs/TDRs, decision registers, and current design documents as soon as a changed decision is approved during planning. Preserve superseded-decision history. A task cannot become Ready while its approved decisions conflict with those current documents.

Current delivery (2026-12-01): T001 is Completed and delivered; see the [backend setup record](setup/backend-scaffold.md). T002's configuration is implemented, with lifecycle status and review evidence recorded in [the task](Tasks/backend/T002-backend-runtime-configuration.md). Historical planning: both were recorded Ready on 2026-11-29, not implemented applications at that time. Grooming on 2026-11-30 (Africa/Cairo) retained T001 as Ready and corrected T002 to Blocked solely on then-undelivered T001 under TD-063; all planning choices remained settled. [TDR-020](../tdrs/020-backend-foundation-setup.md) records TD-059/TD-060; contracts-package creation waits for its first actual public contract, and other integrations follow later.

Development follows [TD-061 behavioral TDD](../tdrs/010-testing-strategy.md#approved-development-method--td-061). Under [TD-062](../tdrs/005-clean-architecture-and-code-standards.md#task-specific-construction-order--td-062), propose the concrete construction order in each task's How for owner approval, reusing existing applicable approvals. [TD-063](../tdrs/021-task-lifecycle-and-completion.md) separately approves execution states, independent review and automatic completion; later reported issues start a new linked task cycle. [TD-073](../tdrs/021-task-lifecycle-and-completion.md#task-git-branching-delivery-tracking-submit-task-and-merge-automation--td-073) extends TD-063 with isolated `<type>/Txxx-<slug>` branching in `implement-task`, separate `Delivery` tracking (`—` / `PR Open` / `Merged` against the approved target branch) in task files and index, dedicated multi-commit PR submission via `submit-task` (`Before:`/`After:` commits & PRs plus grounded Mermaid diagrams), and same-repo GitHub Actions merge reconciliation.

Under the [2026-12-30 extension to TD-073](../tdrs/021-task-lifecycle-and-completion.md#automatic-readiness-after-dependency-delivery), the merge workflow updates every eligible dependent plan and the task index to Ready once all its dependencies are delivered. Use `groom-task` for stale plans or changed assumptions. `implement-task` still revalidates every entry.

## Approved Foundation Continuation — 2026-12-01 (updated 2026-12-03)

Owner answers, 2026-12-01 and 2026-12-03 conversations approve [T003–T010](Tasks/README.md) in order `T003 → T004 → T010 → T005 → T006 → T007 → T008 → T009`: lint/format and Nest-first enforcement → starter removal and initial bootstrap extraction → stage-composed `main.ts` bootstrap with safe startup boundary and reusable `configureApplication` → Pino logging → versioned HTTP/Zod/Problem Details/body limits → Nest built-in headers/CORS → local Prisma/PostgreSQL fail-fast connectivity → Terminus health. [TD-064–TD-072 and TD-029](../tdrs/decisions.md) record the approvals (TD-072 supersedes TD-066's entry/bootstrap structure while retaining T004 history); [TDR-020](../tdrs/020-backend-foundation-setup.md) separates planned settings from delivered ones.

T003, T004, T010, T005 (Merged, PR #1) and T006 (Merged, PR #2, 2026-12-08) are Completed; T007 (Merged, PR #3, 2026-12-26) is also Completed; T008 was groomed on 2026-12-26 with owner-approved Prisma 8, implemented the same day and is Completed (Merged, PR #4); T009 was groomed and implemented on 2026-12-28 and is Completed (Merged, PR #5). T004 and T010 are linked TD-063 cycles for owner-reported issues after prior completions; preserve Completed T001–T004 history. Under TD-072 (delivered by T010), `main.ts` defines a concise exported `bootstrap()` composing named `platform/bootstrap/` stage functions inside an isolated safe startup boundary (guarded for direct execution), global enhancers belong to modules, and platform/Express APIs without Nest equivalents are confined to `platform/http`. T008 adds infrastructure/connectivity only, no business models/migrations; startup/E2E then needs isolated Compose PostgreSQL. PRDs and the approved ERD require no updates for this infrastructure scope.

Owner answers, 2026-12-29 conversation approve the [frontend foundation](../tdrs/022-frontend-foundation-setup.md) (TD-074/TD-075) as the next area, in the order `T011 → T012 → T013 → T014 → T015 → T016 → T017`. T011 is a backend task that upgrades the shared Node runtime (to 26.15.1); T012–T017 build the frontend. T012 delivered `apps/frontend` on `main` in PR #7 on 2026-12-30.

## Architecture

Directory: `docs/Engineering/architecture/`.

| Document | Status | Contents |
| --- | --- | --- |
| [Overview](architecture/001-project-overview.md) | Approved | Repository/application boundaries/contracts |
| [Backend](architecture/002-backend-architecture.md) | Approved | NestJS integrations/imports/layers |
| [Frontend](architecture/003-frontend-architecture.md) | Approved | React/React Router/components/state/SSR |

These replace the original combined architecture document after high-effort Astra 6 review. Every backend imports array uses named references, including integration modules; setup is separate.

The owner approved the four architecture points on 2026-11-26 under TD-049 through TD-052. Design features before implementation under agreed scope. Approval documentation does not create apps.

## Database

| Document | Status | Contents |
| --- | --- | --- |
| [Database design](database/database.md) | Approved in TD-055 | All ERDs together, fields/constraints/transactions/decisions |
| [Catalog localization/deletion](database/catalog-localization-and-lifecycle.md) | Approved with ERD | Translation/fallback/history rationale; diagrams remain in main ERD |
| [Fine-payment research](database/payment-workflows-research.md) | Research; recommendation later approved | Existing library systems; policy versus schema choice |

## Design System

| Document | Status | Contents |
| --- | --- | --- |
| [Design-system index](design-system/README.md) | Direction/tools approved; details initial | Identity/boundaries/Astra 6 review |
| [Visual/accessibility principles](design-system/001-principles.md) | Initial specification | Neobrutalism/colors/states/directions |
| [Design tokens](design-system/002-design-tokens.md) | Initial values for review | Colors/type/measurements/Tailwind mapping |
| [Component catalog](design-system/003-components.md) | Initial need-based scope | Primitives/library-feature composition |
| [Usage](design-system/004-usage.md) | Setup/implementation guide | Locations/updates/SSR/verification |

TD-056/TD-057 supersede Material UI in TD-015. Latest library releases follow TD-058 and the [version policy](../tdrs/019-dependency-version-policy.md).
