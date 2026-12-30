# Task Index

Backend tasks live in `backend/` and frontend tasks in `frontend/`. This is the single index for both directories. Each task addresses one problem and records What, Why, How, decisions, and open questions.

Every new task records `Created: YYYY-MM-DD` using its original first-save date in the user's known timezone, including Blocked drafts. Preserve that date on later edits and moves; do not fabricate creation dates for historical tasks.

Every new or refined task includes a concise Example inside What, after Current and desired behavior. Use an evidence-grounded scenario or technical before/after example. Keep unknown observations explicit and pending outcomes linked to Open Questions; do not invent details to complete the example.

Read this index and related task files before planning new work. If a previous task already covers the problem, analyze its outcome and establish the delta before drafting another plan. Reuse an explicit owner report and the investigation under TD-063; ask what should be solved differently only when the delta remains unresolved.

Allocate IDs in one sequence shared by backend and frontend, starting from `T001` and taking the number after the highest existing ID across both directories and this index. Preserve historical IDs and never reuse gaps. Keep one row per task, ordered numerically, with a relative link prefixed by `backend/` or `frontend/` and a one-line description. Do not create separate indexes or put task files directly in this directory.

Determine ownership from confirmed scope. Ask the owner when placement is unclear; do not guess or duplicate a task in both directories.

Under [TD-063](../../tdrs/021-task-lifecycle-and-completion.md), Ready permits initial implementation; In Progress records execution; Blocked records an essential decision/prerequisite/access/evidence blocker; In Review awaits actual independent review. The agent automatically sets Completed in the original task and this index after acceptance criteria, required checks, documentation and independent review pass, with no final owner approval. Required failed/skipped/unavailable gates prevent completion. Review changes return the task to In Progress for correction and re-review. Resume started work from its actual execution phase with revalidation and recorded Ready entry; do not require Ready throughout execution.

Under [TD-073](../../tdrs/021-task-lifecycle-and-completion.md#task-git-branching-delivery-tracking-submit-task-and-merge-automation--td-073), `implement-task` creates an isolated `<type>/Txxx-<slug>` branch from the current checked-out branch on initial `Ready → In Progress` entry (after revalidation, clean working tree, and remote-aware unmerged-task/upstream guardrails) and stops at `Completed` without committing or pushing. Git/PR delivery is tracked separately in both each task file and the `Delivery` column below (`—` = not yet backed by a PR, `PR Open` = pushed and backed by a real PR recorded via `submit-task`, `Merged` = verified integration into the approved target branch `pull_request.base.ref`, reconciled automatically for same-repo PRs by `.github/workflows/mark-task-merged.yml`; `Merged` on a stacked base branch does not prove availability on `main`). Historical tasks `T001`–`T004` and `T010` landed directly on `main` (`origin/main`) before TD-073 took effect and are recorded as `Merged` in both task files and index without fabricated branch or PR references; `T005` (started 2026-12-04 under TD-073 on `feat/T005-operational-logging`) records `Delivery: Merged` (PR #1); `T006` (on `feat/T006-http-foundation`) records `Delivery: Merged` (PR #2); `T007` (on `feat/T007-security-cors`) records `Delivery: Merged` (PR #3); `T008` (on `feat/T008-database`) records `Delivery: Merged` (PR #4); `T009` (on `feat/T009-health`) records `Delivery: Merged` (PR #5).

Retain completed/superseded history. A subsequently reported problem follows a new plan-task cycle and then implement-task once Ready, using a focused linked task and next global ID; preserve the earlier task's status/date/evidence. Reuse an already-clear reported delta and ask only about actual unresolved differences.

Before marking a task Ready, synchronize affected PRDs/TDRs, decision registers, and current design documents with any approved changed decisions. Record the updated paths and decision references in the task; preserve superseded history. Unresolved documentation conflicts keep the task Blocked.

Backend foundation planning was approved on 2026-11-29. The plans below do not mean an application has been generated or tested.

| ID | Task | Status | Delivery | One-line description |
| --- | --- | --- | --- | --- |
| T001 | [backend/Backend workspace and scaffold](backend/T001-backend-workspace-scaffold.md) | Completed | Merged | Establish an officially generated Express/ESM backend with reproducible workspace build/run/tests. |
| T002 | [backend/Validated runtime configuration](backend/T002-backend-runtime-configuration.md) | Completed | Merged | Load and validate runtime settings before listening through a backend-owned Zod-validated configuration provider. |
| T003 | [backend/Lint and format](backend/T003-lint-format.md) | Completed | Merged | Enforce formatting, 500-line limits and the Nest-first import boundary. |
| T004 | [backend/Bootstrap cleanup](backend/T004-bootstrap-cleanup.md) | Completed | Merged | After T003, isolate safe bootstrap and remove the generator greeting. |
| T005 | [backend/Operational logging](backend/T005-logging.md) | Completed | Merged | After T010, add redacted Pino logs and UUID request correlation. |
| T006 | [backend/HTTP foundation](backend/T006-http-foundation.md) | Completed | Merged | After T005, add versioning, schema validation, Problem Details and body limits. |
| T007 | [backend/Security headers and CORS](backend/T007-security-cors.md) | Completed | Merged | After T006, use Nest built-in headers and a validated origin allowlist. |
| T008 | [backend/Database connectivity](backend/T008-database.md) | Completed | Merged | After T007, add local PostgreSQL/Prisma 8 with safe fail-fast startup, without business models. |
| T009 | [backend/Health probes](backend/T009-health.md) | Completed | Merged | After T008, expose safe process liveness and database readiness. |
| T010 | [backend/Bootstrap stage composition](backend/T010-bootstrap-stage-composition.md) | Completed | Merged | After T004 and before T005, compose main.ts bootstrap from cohesive platform/bootstrap stage functions and a safe runner. |
| T011 | [backend/Node runtime upgrade](backend/T011-node-runtime-upgrade.md) | Completed | — | Move the shared pin from Node 26.13.1 to the latest stable release with its security fixes. |
| T012 | [frontend/Workspace and server](frontend/T012-frontend-scaffold.md) | Blocked | — | After T011, generate a tested React Router app that serves complete HTML from its own small server. |
| T013 | [frontend/Language routes](frontend/T013-language-routes.md) | Blocked | — | After T012, serve Arabic and English with the right direction, redirect and 404 pages. |
| T014 | [frontend/Design tokens and components](frontend/T014-design-tokens-components.md) | Blocked | — | After T013, turn the design documents into shared tokens and six accessible components. |
| T015 | [frontend/Storybook design review](frontend/T015-storybook-design-review.md) | Blocked | — | After T014, show the components in Storybook and settle the visual values with the owner. |
| T016 | [frontend/Site frame and error pages](frontend/T016-application-shell-error-pages.md) | Blocked | — | After T015, add the shared frame, home page and safe localized error pages. |
| T017 | [frontend/Response security](frontend/T017-response-security.md) | Blocked | — | After T016, apply fixed security headers to frontend responses and a content policy to built HTML. |

Continuation planning approved 2026-12-01 (Africa/Cairo) and updated 2026-12-03 (owner answer, 2026-12-03 conversation): T003, T004 and T010 are Completed; T010 was the new linked TD-063 cycle under TD-072 after Completed T004, whose history remains intact. Approved TD-062 execution order is `T003 → T004 → T010 → T005 → T006 → T007 → T008 → T009`; T005 is Completed (Delivery `Merged`, PR #1) and T006 is Completed (Delivery `Merged`, PR #2, 2026-12-08). T007 was groomed and Completed on 2026-12-21 on `feat/T007-security-cors` (Delivery `Merged`, PR #3, 2026-12-26). T008 was groomed to `Ready` on 2026-12-26 after the owner approved Prisma 8, implemented the same day on `feat/T008-database` and is `Completed` (Delivery `Merged`, PR #4, 2026-12-26). T009 was groomed to `Ready` on 2026-12-28, implemented the same day on `feat/T009-health` and is `Completed` (Delivery `Merged`, PR #5, 2026-12-28).

Frontend foundation planning was approved on 2026-12-29 (owner answers, 2026-12-29 conversation; TD-074/TD-075, [TDR-022](../../tdrs/022-frontend-foundation-setup.md)). Approved TD-062 execution order is `T011 → T012 → T013 → T014 → T015 → T016 → T017`. T011 was implemented on 2026-12-29 on `chore/T011-node-runtime-upgrade` and is `Completed` (Delivery `—`, not yet submitted). Each later task is Blocked only until the one before it is delivered. T015 also needs the owner's decision on the visual values while it is in progress. No frontend application exists yet.
