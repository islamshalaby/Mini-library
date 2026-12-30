# Task Lifecycle, Independent Review, and Automatic Completion

Document: TDR-021.

Approved: 2026-11-30 (TD-063); extended 2026-12-04 and 2026-12-30 (TD-073). Decisions: TD-063, TD-073.

## Owner Approval

The owner accepted the proposed execution/review cycle on 2026-11-30 and explicitly replaced the final owner-acceptance step with automatic completion after successful independent review and required checks. A later discovered problem starts a normal new cycle through plan-task and then implement-task; it does not automatically reopen the completed task.

TD-061 behavioral TDD, TD-062 approved task-specific construction order, original task dates/IDs, and the single index remain binding. This document selects no additional reviewer model, external service, or review-role hierarchy. Continuing unrelated/independent work while a task is blocked by drift remains a separate undecided policy.

## States and Authorized Transitions

| State | Meaning and transition |
| --- | --- |
| Ready | Planning, essential decisions, documentation consistency and prerequisites permit the initial implementation. Require Ready in the task and index before first code changes. |
| In Progress | Authorized implementation has started. Record initial Ready evidence and actual progress. The agent updates task/index when work begins. |
| Blocked | An essential decision, prerequisite, access problem, or required evidence prevents progress/completion. Record the exact blocker and consult for missing input; do not waive it or continue affected work. |
| In Review | Implementation and required checks/documentation are ready for an independent review of the current changes. Passing the implementer's own checks does not establish independent review. |
| Completed | Criteria, required checks, current documentation, and independent review all pass. The agent automatically updates the original task and its index row and reports evidence; no final owner approval is required. |

If review requests changes, return to In Progress, fix them within approved scope under TD-061, run appropriate checks, and obtain a new independent review covering the updated changes. Missing required access/checks/review prevents completion; record Blocked with the reason instead of claiming a skipped gate passed.

Resume an already-started task using its recorded Ready entry and current In Progress/In Review state after revalidating scope, decisions, prerequisites, partial edits, checks and review freshness. Do not require it to remain Ready throughout execution, and do not bypass the initial Ready gate for a never-started task. Clear blockers only from actual evidence or user decisions: an unstarted plan returns to Ready when eligible; a previously started task returns to its appropriate execution phase after revalidation. Preserve progress/history and keep task/index states consistent.

## Independent Review and Completion Evidence

Use an actual separate reviewer from the implementer, such as an independent subagent when available. The reviewer inspects the actual current changes against the approved problem/How, criteria, architecture/data/contracts, meaningful test coverage/results, and relevant documentation. The implementer's self-review or an asserted review that never ran is insufficient.

Complete only when all of these are evidenced for the delivered state:

- The approved acceptance criteria and relevant success/failure examples are satisfied.
- Required validation/checks actually ran successfully; none is failed, skipped or unavailable and claimed as passed.
- Independent review passes, with blocking findings resolved and the reviewed changes current. If changes follow review, obtain the required updated verification/re-review.
- Affected decision, design, setup and contract documentation is consistent with approved intent and actual delivered behavior.
- Essential questions and blockers are resolved; the task/index can be updated truthfully together.

Recording the actual passing review and applying the prescribed task/index Completed transition are closure bookkeeping; they do not trigger an endless new review cycle. A substantive implementation, test, plan, contract or documentation change after review still needs appropriate updated checks/re-review. Keep the original planning baseline explicitly historical and distinguish it from the delivered state.

Report the actual commands/results, reviewer outcome and resolved findings, material changes/docs, any non-blocking observations, and the automatic Completed transition. Do not ask the owner whether to close once these approved gates pass. Do not add an unapproved reviewer model, extra service, or another project's mandatory review roles.

Completion does not authorize commits, publication, deployment, production/database writes, or an unapproved scope change. There is no claim that passing review guarantees the absence of future defects.

## Problems Reported After Completion

Keep the previous Completed task, Created date, implementation/review evidence, and historical result intact. Investigate the new reported problem and its relationship to previous intent and current code. Use plan-task to establish the concrete new issue/regression/delta, then create a focused linked task with the next global Txxx ID and its own actual Created date once the concrete problem is established and planning rules permit drafting; keep the new plan Blocked if essential decisions remain unresolved. Use implement-task only when that new task is Ready.

The owner's instruction already authorizes this normal planning route when they report a subsequent problem; do not repeatedly ask permission to start the cycle or what differs if their report and investigation already establish the delta. Ask focused questions when the actual difference, outcome, architecture or data strategy is unresolved. Do not blindly duplicate a solved problem, silently reopen the historical task, or let grooming declare a new issue implemented.

## Task Git Branching, Delivery Tracking, `submit-task`, and Merge Automation — TD-073

Approved: 2026-12-04 (Africa/Cairo; owner answers, 2026-12-04 conversation, informed by high-effort Astra 6 review). Extends TD-063 without changing its engineering lifecycle states (`Ready`, `In Progress`, `Blocked`, `In Review`, `Completed`) or automatic completion boundary.

### Branching Policy in `implement-task`

- **When to branch:** Create a dedicated task branch on initial entry (`Ready → In Progress`), **after** readiness, prerequisite, and current-code/decision revalidation succeed. Do not create branches for `Blocked` tasks or before confirming eligibility.
- **Branch naming:** Use `<type>/Txxx-<slug>` where `<type>` reflects the approved task nature (`feat`, `fix`, `hotfix`, `refactor`, `chore`, `docs`, or `test`). Ask the owner if the type is genuinely ambiguous.
- **Source branch:** Branch from the currently checked-out branch (`HEAD`) and record both `Base branch` (original branch provenance) and `Branch` in the task record so downstream submission targets the exact source branch (supporting ordinary stacked branch chains when intentional; GitHub native stacks are distinct and not assumed).
- **Pre-branch guardrails (never bypass or auto-merge silently):**
  - **Clean working tree:** Inspect `git status` before branching. If uncommitted edits exist, pause and consult the owner before creating the branch so unrelated or unreviewed changes are not silently carried onto the new branch.
  - **Unmerged predecessor/previous tasks and fresh remote evidence:** Before branching, establish current remote evidence (`git fetch` / `git ls-remote` without mutating the working tree) and discover **recorded, local, and remote** task branches (`*/Txxx-*`) plus upstream lag (`HEAD` vs `origin/<source>`). If current remote evidence is unavailable, explicitly report that limitation instead of treating the guard as passed. Cross-check Git ancestry with task `Delivery` metadata (`Merged`) and actual delivered artifacts on `HEAD` so squash/rebase merges are handled accurately. Never auto-merge or auto-pull silently: if an unmerged task branch or stale upstream is detected, alert the owner with exact branch/status details and wait for their decision (pause while they merge/pull themselves, perform a local merge only if explicitly instructed, stack directly from that task branch, or proceed from the current source branch when the unmerged task is not a required prerequisite).
  - **Non-default source confirmation:** If the current branch is neither `main` nor an expected predecessor branch for the selected task, ask the owner to confirm branching from it.
- **Resuming started work:** When resuming an already-started `In Progress`, `In Review`, or unblocked `Blocked` task, do not create a second branch; verify the recorded `Branch` and confirm execution continues on it. For legacy pre-TD-073 tasks that lack recorded branch metadata, preserve history and consult/confirm the active branch rather than inventing historical branch names.

### Separate `Delivery` Tracking and Stacked-Merge Semantics

Keep engineering `Status` focused on execution/review completion (TD-063) and track Git/PR delivery in **both** the task file (`Delivery`, plus `Base branch`, `Branch`, and when submitted/merged: `Target branch` if retargeted, `PR`, `Merged commit`, `Merged at`) and the `Delivery` column of `docs/Engineering/Tasks/README.md`:

| Delivery | Meaning |
| --- | --- |
| `—` | Not yet submitted as a Pull Request (planned, in progress, blocked, or completed locally only). |
| `PR Open` | Pushed on the task branch and backed by an actually created Pull Request on GitHub against the approved target branch. |
| `Merged` | Verified integration into the task's approved target branch (`pull_request.base.ref`). |

- **Stacked-merge distinction:** `Merged` records a verified integration event into the approved target branch (for example, `T006` merging into `feat/T005-logging`); it does **not** prove availability on `main` or deployment. `implement-task` checks prerequisite availability separately against actual delivered artifacts on the current source branch.
- **Retargeting provenance:** If GitHub auto-retargets an open child PR after a merged parent branch is deleted, preserve the original `Base branch` provenance separately from the approved current `Target branch` rather than silently overwriting history.
- **Historical tasks:** `T001`–`T004` and `T010` landed directly on `main` (`origin/main`) before TD-073 took effect and record `Delivery: Merged` in both task files and `docs/Engineering/Tasks/README.md` without fabricated branch or PR fields. At adoption, unstarted `T005`–`T009` recorded `Delivery: —` in both task files and index, leaving `Base branch`/`Branch` unset until `implement-task` entry.

### Dedicated `submit-task` Skill (Multi-Commit, Draft → Ready, `Before`/`After`, Diagrams)

`implement-task` continues to stop at `Completed` without committing, pushing, or opening a Pull Request. Once the owner is satisfied with a `Completed` task, they invoke `submit-task` (`skills/submit-task/SKILL.md`):

- **Eligibility:** Require `Status: Completed` in both the task file and `docs/Engineering/Tasks/README.md`, recorded passing verification and independent review, and **zero unresolved essential/blocking Open Questions or blockers**. Refuse submission if any essential blocker or open question remains unresolved.
- **GitHub as authoritative for PR state:** Multiple commits on a PR are permitted. Preserve existing verified commits without mandatory squashing or rewriting pushed history; never invent fictitious rollbacks for a PR that already exists. Treat GitHub as authoritative for PR existence (`open`, `merged`, `closed-unmerged`) and repository `Delivery` metadata as a record that may temporarily lag and be reconciled idempotently without creating duplicate PRs or overwriting `Merged` with `PR Open`.
- **Pre-push inspection:** Verify the checked-out branch matches the task's recorded `Branch` (never submit directly from `main`), verify the target base branch exists on `origin` (consulting if stacked on an unpushed or deleted base branch), verify PR tooling authentication (`gh auth status`), and inspect staged (`git diff --cached`), unstaged (`git diff`), untracked file contents, full PR diff (`git diff origin/<Target>...HEAD`), and individual outgoing commits (`git log -p origin/<Target>..HEAD`) for scope and secrets before pushing.
- **Draft → Bookkeeping → Ready flow:**
  1. Commit uncommitted verified task work (if any) without creating empty commits.
  2. Push the branch (`git push -u origin <Branch>`).
  3. Query GitHub (`gh pr list --state all` filtered by head, base, and task identity) before creating to discover/reuse any existing PR and handle retries safely.
  4. Create the PR as a **Draft** targeting the approved target branch so it is not merged before delivery metadata lands.
  5. Only **after** the PR actually exists on GitHub, record `Delivery: PR Open` in both the task file and `docs/Engineering/Tasks/README.md` (keeping the index's `Delivery` column cleanly `—` / `PR Open` / `Merged`) and record the real `PR: #N (<url>)` (plus `Target branch` if retargeted) in the task file, commit (`chore(tasks): record PR #N for Txxx`), and push.
  6. Recheck the final diff, PR description, and diagram, then mark the Draft PR **Ready for review**.
- **`Before` / `After` commit and PR rule:** Newly authored work and delivery-bookkeeping commits use a Conventional Commit subject (`<type>(<scope>): Txxx <summary>`) and a concise plain-text `Before:` / `After:` body describing that commit's actual change (bookkeeping describes metadata changes only, derived from actual prior values). Preserve pre-existing commits without rewriting; every PR description provides the aggregate `Before / After` outcome relative to its target base (excluding inherited predecessor work on stacked PRs), applied decisions (`TD-xxx`/`PD-xxx`), executed verification/independent review evidence, and non-blocking observations/deferred items (`None` if none).
- **Diagrams:** Include a small, evidence-grounded fenced **Mermaid** diagram in the PR description for material architecture, request/data flow, state-transition, or multi-component wiring changes (optional when helpful for simpler changes; omit when it adds no explanatory value). Keep commit messages plain text; every node and arrow must reflect verified code, config, or workflow rules without depicting planned work as delivered.
- **Boundaries:** `submit-task` never auto-merges PRs, force-pushes, deploys, or runs production/database operations without separate explicit owner instruction.

### Automatic `Delivery: Merged` via GitHub Actions

Same-repository task PR merges are reconciled automatically by `.github/workflows/mark-task-merged.yml` and the trusted modules `scripts/tasks/mark-task-merged.mjs` and `scripts/tasks/task-records.mjs` (run `node --test scripts/tasks/*.test.mjs` for unit and local Git integration coverage):

- **Trigger and trust boundary:** Runs on `pull_request: types: [closed]` only when `merged == true` and `head.repo.full_name == github.repository` (same-repo PRs only; never executes PR-controlled code with a write token), plus `workflow_dispatch` for manual reconciliation of missed events or failed runs.
- **Target and identification:** Updates `pull_request.base.ref` (supporting both `main` and ordinary stacked base branches). Identifies exactly one primary task structurally from the anchored head branch (`<type>/Txxx-<slug>`), validates that no ancestor or leaf path segment under the repository root is a symlink or escapes the repo, matches exactly one task file and one index row, rejects duplicate metadata headers or missing/mismatched `Branch`, verifies `Status: Completed` agreement, validates that the merged target matches the task's approved target (`Target branch` if retargeted, otherwise `Base branch`), validates existing `PR` metadata strictly, allows direct `—` → `Merged` reconciliation, records `PR`, `Target branch`, `Merged commit`, and `Merged at` in the task file plus `Delivery: Merged` in both task file and index while preserving `Base branch`/`Created`/`Status`, and stays idempotent (no commit when already reconciled).
- **Concurrency, atomic CAS retries, and CI safety:** Groups concurrency per PR (`cancel-in-progress: false`) so rapid merges into the same target branch are never dropped by GitHub's single pending slot. Serializes concurrent pushes to the same target via bounded fetch/recompute retries and an atomic fast-forward compare-and-swap push (`--force-with-lease=refs/heads/<target>:<expected_old_sha>` after confirming `HEAD^ == <expected_old_sha>`), which rejects both concurrent push races and any branch deleted after fetch — never rewriting history and never recreating a deleted branch. Uses a truthful `Before:`/`After:` commit body and **omits `[skip ci]`** so required status checks are never left pending.
- **Protected-branch and stacked-PR caveats:** `contents: write` does not silently bypass strict branch protection; if protection blocks direct pushes later, use a bookkeeping PR or explicitly approved ruleset bypass. On stacked PRs, allow child merge bookkeeping to finish before merging the parent PR, and note that `GITHUB_TOKEN` pushes to an open parent PR head may require CI workflow approval rather than unattended re-runs.

### Automatic readiness after dependency delivery

On 2026-12-30 the owner extended TD-073 to release unstarted plans when delivery clears their last blocker. A merge may satisfy several plans across either owner directory. Follow explicit dependencies regardless of task numbering. Grooming is for reassessing a plan when its assumptions, scope or implementation may have changed.

For example, the T013 plan waiting for T012 would use these fields in its planning header.

```text
Status: Blocked
Delivery: —
Depends on: T012
Blocked by: Dependencies
```

- `Depends on` lists all direct prerequisite IDs, comma-separated and unique. Use `—` for none. Retain this list after delivery and keep linked explanations in Sources and Related Tasks.
- `Blocked by: Dependencies` certifies that the plan, approvals, construction order and decision documents are settled and only delivery is outstanding. Its single Open Questions section must contain exactly `None — all planning decisions resolved.` Keep historical answers in Decisions. For any additional blocker, record the actual reason instead (for example `Dependencies, Q1`), then reassess it with evidence. Use `Blocked by: —` when clear.
- The default readiness branch is `main`. Use an optional `Ready on` header for an explicitly chosen stacked branch. A merge into a different base cannot release that plan. This field selects where automation may update the plan. Implementation still verifies the actual source and artifacts.
- Both merge events and manual reconciliation check direct dependents of the verified primary task on the fetched target. Require a matching task ID, unique file and linked index row, a dated planning header with only the documented fields, `Blocked` and `Delivery: —` in both, and no implementation record or Git execution metadata. Missing or ambiguous evidence leaves the plan unchanged. Legacy records without the opt-in fields remain untouched.
- The workflow verifies the merge commit is in the fetched target history on each attempt and counts that delivery immediately. Every other listed prerequisite must already be `Completed` and `Merged` in both records with a matching target and recorded merge SHA in the same history. The documented pre-TD-073 direct landings count on `main`. A task becoming Ready cannot satisfy a dependency.
- Set each eligible task and index row to `Ready` and clear its `Blocked by` field. Preserve its delivery, dates, approvals and body. Stage only the changed paths in the same compare-and-swap commit as delivery. Retries recompute from the latest target. Replaying a merged PR through `workflow_dispatch` can repair missed promotions even after delivery was recorded. An unchanged replay creates no commit.

For T012 → T013 → T014, PR #7 on `main` releases T013 alone. T014 waits for T013 delivery. The owner review in T015 step 6 is an execution decision. It can block started work, which resumes through TD-063 revalidation and never resets to Ready. Automatic readiness neither starts implementation nor replaces the entry checks in `implement-task`.

## Synchronization and Scope

TD-063 (2026-11-30) updated the three task skills, their records/templates, project guidance, technical register/index, and the single task index's lifecycle explanation. TD-073 (2026-12-04) adds `skills/submit-task/` (with `.agents/skills/submit-task` symlink), `.github/workflows/mark-task-merged.yml`, and `scripts/tasks/mark-task-merged.{mjs,test.mjs}`, and synchronizes `skills/implement-task/`, `skills/plan-task/`, `skills/groom-task/`, `docs/Engineering/Tasks/README.md`, `docs/Engineering/Tasks/backend/T001`–`T010` (`Delivery` header only), `docs/Engineering/README.md`, `AGENTS.md`, and the technical register/index. The 2026-12-04 rollout preserved existing task statuses, original creation dates and completed history. Product requirements/decisions and ERD are unaffected; no application business code or deployment occurred.

The 2026-12-30 extension updates the merge workflow, scripts, four task skills and planning template, project guidance, technical register and engineering indexes. T013–T017 now record direct prerequisites. Reconciliation of T012 released T013. Completed records, product decisions and the ERD are unaffected.
