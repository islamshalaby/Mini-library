---
name: implement-task
description: Implement a selected Mini-library task marked Ready in both task and index, or resume recorded work after revalidation. Use when the owner asks to implement, execute, or resume a planned task. Ask the owner to choose the independent review model and reasoning effort before starting each new task, offering the previous pair. Follow TD-073 Git guardrails, behavioral TDD and the approved construction order. Automatically record Completed only after the independent reviewer approves the delivered changes using the chosen model and effort and all required gates pass. Use plan-task for new plans, groom-task for reassessment, and submit-task for commits, pushes and PRs.
---

# Implement Task

Turn one approved Ready plan into verified changes. Readiness permits implementing its settled scope; it does not approve missing decisions or make a stale plan authoritative.

## Boundaries and companion workflow

- Read applicable `AGENTS.md` instructions at the actual workspace and affected directories. Identify the selected task by ID or path. If unspecified or ambiguous, inspect the single index, offer relevant choices, and ask; do not choose the first or next task yourself.
- Read current `plan-task` rules and its task template. In Mini-library their project-root-relative paths are `skills/plan-task/SKILL.md` and `skills/plan-task/references/task-templates.md`. Locate companion skills by name/project instructions elsewhere; do not guess account-generated paths. Use `groom-task` for reassessing an existing plan when needed; grooming alone never authorizes implementation.
- Preserve task ID, ownership/path, Created date, problem, and decision history. Tasks remain under `docs/Engineering/Tasks/backend/` or `frontend/`, sharing `docs/Engineering/Tasks/README.md`. Do not allocate IDs, create replacements, or expand into a neighboring task without confirmed scope.
- Keep task records and project documentation in English; follow project rules for code/comments. Discuss questions in the user's preferred language. Do not add an Assumptions section or turn a recommendation into an approved rule.
- Inspect the working tree and relevant repository roots before changes. Preserve user edits and distinguish pre-existing changes. Follow TD-073 Git branching guardrails before first implementation edits; never auto-merge, auto-pull, force-push, or run destructive Git operations silently. Implementation stops at `Completed` and does not authorize commits, push, PR creation (use `submit-task`), deployment, host-wide changes, production writes, destructive database operations, or migration execution against an unconfirmed database.
- Creating this skill or demonstrating it on fixtures does not authorize implementing a real task. When actually invoked, the user's instruction to implement the selected Ready task authorizes ordinary scoped code, test, dependency, and documentation changes; do not ask for that same permission again.

## 1. Enforce Ready at initial entry and revalidate resumed work

Read the complete task, its exact index row, previous reviews, Open Questions, and Decisions. Check related backend/frontend, legacy, and archived entries when resolving identity or dependencies.

- Require Ready in the task and index before first implementation changes. Complete Step 2, including Git checks and the owner's reviewer selection, before branching or moving to In Progress. Missing/conflicting identity/status, no index row, Blocked, Completed, cancelled or superseded work cannot bypass initial eligibility. Resume an already-started In Progress/In Review task only with recorded Ready entry, recorded branch verification, and fresh scope/decision/prerequisite/progress/check/review validation; do not require Ready throughout execution, create a second branch, or invent missing entry evidence.
- A request to "implement anyway" is not a resolved plan. Investigate the blocker, obtain missing decisions and synchronize approved corrections. Establish Ready in both records for initial entry; for a previously started task, revalidate its recorded Ready entry and resume the appropriate execution phase under TD-063.
- Verify settled What, Why, How, scope, grounded Example, criteria, architecture consultation, database impact, and essential questions. A Ready label with a material unanswered question or contradictory approved documents is insufficient. Preserve answered question IDs and reuse applicable approvals.
- Verify prerequisites through delivered artifacts and required evidence, not merely Ready labels or dates. Do not implicitly implement dependencies. Report the missing prerequisite and consult on scope/order.
- Distinguish explicitly deferred implementation-time verification from unresolved design. Absent future files are expected for an approved new scaffold/component. Approved setup-time release/compatibility checks are work to perform, not automatically stale planning or a reason to request the same approval again.

## 2. Revalidate against current evidence

Before editing, trace affected entry points, validation/authorization, business logic, persistence/integrations, and relevant callers/consumers. Inspect actual source/configuration, schemas/migrations, dependency manifests/lockfiles, and tests as applicable. Read governing current PRDs/TDRs, registers, architecture/database documents, and related tasks.

Map acceptance criteria and approved How steps to current targets, changes, consumers/data impact, and meaningful verification. Cite real paths, symbols, and decision references. Label future paths as planned and unobserved runtime/data behavior as unavailable. Do not invent endpoints, errors, tables, permissions, commands, UI, versions, defaults, or migration guarantees.

Separate implementation facts from approved intent: existing code does not authorize replacing a business rule. The old behavior the task explicitly intends to change is expected work, not unexpected drift. Check official current sources and compatibility when release/security verification is required by the task or project policy. If unavailable, expose the limitation rather than asserting a latest version.

At initial investigation, if other work already solves the problem, analyze coverage/gaps and consult on an unresolved delta, reusing an explicit owner report under TD-063. During same-task resumption, recognize its own delivered partial work instead of treating it as a new duplicate. Do not force cosmetic changes, silently reopen completed history, or invent a new problem.

### Choose the review model and effort

For every new task, ask the owner to select **both the model and reasoning effort** for independent review **before** creating a branch, changing status, editing files or starting tests or implementation. On resume, reuse this task's recorded model and effort unless the pair is unavailable or the owner requests a change. If the record is incomplete, ask only for the missing value or values before continuing.

1. Read [Reviewer history](references/implementation-record.md#reviewer-history) from project records, even in a fresh session. Ask in the owner's language using a question tool with free text or chat. For example, “تحب أنهي موديل يراجع تنفيذ Txxx وبمستوى جهد إيه؟ تقدر تكتب اسم الموديل ومستوى الجهد اللي تفضّله.”
2. Offer the last actual review model and effort together, with the task ID. Also offer the latest unused selection if it differs in either value, labeling it as pending for its task. Allow free text for any other pair. With no history, ask for free text alone.
3. Wait for an explicit choice of both values. Selecting a complete option confirms both. If the owner supplies only a model, ask for effort, and vice versa. Never infer a missing value from history, defaults or silence. Verify that the reviewer supports the chosen pair. If ambiguous or unavailable, explain and ask before changing either value. Leave the task and index unchanged while awaiting the initial answer.

### Git branch setup and pre-branch guardrails (TD-073)

Perform these checks after eligibility and revalidation, right before transitioning `Ready → In Progress` and before making any file edits.

- **Initial entry (no branch created yet):**
  1. **Clean working tree:** Run `git status --porcelain`. If uncommitted or untracked changes exist, pause before creating a branch and consult the owner so unrelated or unreviewed edits are never silently carried into the new task branch.
  2. **Unmerged predecessor/previous tasks and fresh remote evidence:** Establish current remote evidence **before** ancestry or upstream comparisons (for example, `git fetch origin --prune` without mutating the working tree, or `git ls-remote --heads origin` when fetch is restricted). If current remote evidence is unavailable (offline/no auth/no remote), explicitly report that limitation to the owner instead of treating the remote guard as passed. Inspect the current checked-out branch (`HEAD`, the candidate `Base branch`) against **recorded task branches, local task branches, and remote task branches (`origin/*/Txxx-*`)** plus upstream lag (`HEAD` vs `origin/<source>`):
     - Check whether any direct prerequisite/predecessor task branch OR any earlier task branch (recorded, local, or remote-only) is not yet merged into `HEAD`, and whether `HEAD` is behind `origin/<source>`.
     - Remember TD-073 stacked-merge semantics: `Delivery: Merged` proves integration into a task's approved target branch (`pull_request.base.ref`), **not** automatic availability on `main`. On `main`, a child task merged into an unmerged parent branch still does not provide its artifacts on `main` — discover the remote stack and consult. On an updated parent branch, verify actual delivered artifacts through revalidation.
     - Account for GitHub squash/rebase merges by cross-checking Git ancestry (`git merge-base --is-ancestor` / `git branch -a --no-merged HEAD`) with each task's `Delivery` metadata (`Merged`) and the actual delivered files on `HEAD`, so already-merged tasks are not misreported while genuinely unmerged branches or a stale local `main` are caught.
     - **Never auto-merge or auto-pull silently.** If an unmerged task branch, remote-only task branch, or stale upstream is found, pause before branching, report the current source branch, each unmerged task branch and its `Status`/`Delivery`, any remote limitation, and any upstream lag, and ask the owner to choose: (a) pause while they merge/pull themselves, (b) explicitly instruct a local merge now, (c) switch to and stack from that task branch, or (d) proceed from the current source branch (valid only when the unmerged task is not a required prerequisite).
  3. **Non-default source confirmation:** If `HEAD` is neither `main` nor an expected predecessor branch for the selected task, ask the owner to confirm that branching from `HEAD` is intentional (note that an earlier task branch is not automatically an exempt source for unrelated tasks).
  4. **Reviewer selection:** Confirm the [review model and effort](#choose-the-review-model-and-effort) above.
  5. **Create and record the branch:** Choose `<type>/Txxx-<slug>` where `<type>` matches the approved task nature (`feat`, `fix`, `hotfix`, `refactor`, `chore`, `docs`, `test`; ask if genuinely ambiguous) and `<slug>` concisely identifies the task. Create the branch from the confirmed source (`git checkout -b <type>/Txxx-<slug>`), record `Base branch` (original branch provenance), `Branch`, and `Delivery: —` in the task metadata (and in `Implementation Record`), and set `Status: In Progress` in both the task file and `docs/Engineering/Tasks/README.md`. Save Ready entry evidence and the selected model and effort in the task's Implementation Record with this update.
- **Resuming an already-started task (`In Progress`, `In Review`, or cleared `Blocked`):**
  - Do **not** create a second branch. Verify the task's recorded `Branch` exists and confirm `HEAD` is on that branch before continuing. If currently checked out on another branch or the recorded branch is missing, pause and consult the owner before editing.
  - Verify the task's own [review model and effort](#choose-the-review-model-and-effort). Record any new or changed selection before continuing work.
  - For legacy pre-TD-073 started tasks that legitimately have no recorded `Branch`/`Base branch` metadata (such as older fixtures or tasks started prior to 2026-12-04), preserve their recorded Ready entry/history and continue on the active confirmed branch rather than fabricating historical branch metadata.

## 3. Analyze issues, then consult on unresolved drift

Investigate a material issue enough to explain the planned behavior, current evidence, cause if established, affected criteria/consumers/data, and feasible resolutions. Read [Implementation record and consultation format](references/implementation-record.md) before recording progress or questions.

- Ask focused questions for missing/conflicting product behavior, architecture, database/data strategy, contract compatibility, dependency scope, or verification decisions. Give grounded alternatives/tradeoffs and a labeled recommendation when useful. Ask in chat or a question tool; a file-only Open Questions list is not consultation.
- Reuse exact applicable approvals and verified project conventions. Routine mechanical details justified by them need no repeated approval. Do not elevate a preferred new tool/design into a convention. Correct an ordinary in-scope coding/test failure when intended behavior is clear; consult if its fix requires an unsettled choice.
- Pause implementation until initial readiness is established. If drift appears mid-implementation, identify and pause affected/dependent work, preserve and disclose partial edits, and ask about unresolved choices. Authority to continue other work during the blocker is still under consultation; do not infer it from the earlier draft. Do not revert user work or execute speculative migrations.
- Record essential unanswered decisions as numbered Open Questions in the original active task, preserving existing IDs and taking the next unused number. Report the exact readiness blocker and actual progress. Apply the approved TD-063 Blocked transition in task/index when essential input/evidence is missing; do not manufacture a decision or waive the blocker. Silence and elapsed time are not approval.
- After an approved changed decision, synchronize affected task sections, Example, criteria, Decisions, PRDs/TDRs, registers, and current architecture/database documents in the same pass under plan-task rules. Preserve superseded history. Revalidate after actual blocker resolution and apply TD-063: return an unstarted eligible plan to Ready, or resume the started task's appropriate execution phase with its entry/progress evidence. Do not ask for duplicate permission under the already-approved lifecycle. Never rewrite requirements to legitimize an accidental code change.
- Propose separate scope for independent problems; use `plan-task` only after scope confirmation. Do not allocate extra tasks or silently change neighboring features.

## 4. Implement the approved problem

Follow the owner-approved task-specific construction order in How under TD-062, using the standing TD-061 cycle below. Reuse exact applicable approvals; ask about missing consequential ordering instead of picking a universal top-down/bottom-up default. Include tests and documentation for the same outcome. Use required generators and inspect their options/output. Preserve errors, permissions, contracts, and downstream compatibility unless the approved plan changes them.

Derive architecture/database work from the actual approved task. Implement an approved schema/migration artifact when in scope, but distinguish creation from execution. Before data-changing commands, establish the environment, connection target, data impact, authority, and applicable recovery requirements from evidence. Ask for missing information; do not assume empty/disposable staging data or run resets/seeds/backfills against unknown targets. Use isolated test databases only with an established safe configuration.

Follow selected tools and version policy. Do not silently install optional packages, upgrade unrelated dependencies, change repository/module organization, touch frontend for backend-only scope, or add business rules. A verified mechanical relocation is different from a changed design requiring consultation.

Update implementation-dependent setup/contract/API docs with actual behavior and commands. Check affected PRDs/TDRs/registers for consistency; synchronize approved changes and record sources/rationale when no decision update is needed. Documentation alone is not runtime proof.

### Standing behavioral TDD cycle

The owner approved TD-061 on 2026-11-30. In Mini-library read `docs/tdrs/010-testing-strategy.md`; do not choose a different test/code methodology per task.

- Derive the next small scenario from approved requirements/examples. Write its test before the behavior change, run it and verify meaningful behavioral Red. A tooling/import/compiler error alone is not Red; establish only the minimum non-behavioral skeleton needed for the relevant assertion.
- Implement enough for Green with relevant existing tests passing; refactor with tests Green and repeat. Do not finish a whole feature before adding its checks. A neighbor case needing new code needs failing evidence first; already-satisfied additional coverage may start Green and is reported honestly.
- Use sufficient test levels and retain required component/HTTP/integration/database/browser checks. Mocks do not prove persistence/constraint/concurrency guarantees. Assert approved success and committed outcomes, not only rejection. Obtain expected values independently from approved examples.
- Allow only approved-scope official generation/minimum test enablement, or isolated exploratory probes with question/scope/exit condition stated before use. Finish bootstrap with approved build/start/DI/smoke evidence. Keep untested probe code out of delivery and return to the normal loop. Authored runtime defaults/validation/precedence remain test-first.
- Adequately protected refactors and characterization of correct existing behavior may be Green. Never delete correct code or invent assertions to manufacture Red; mutation testing is not mandatory. Pure static/editorial work uses appropriate approved checks/reviews.
- Record meaningful Red/Green commands/results and applicable bounded cases concisely. Replacing required evidence because automation is not feasible, or any new deviation, requires a proposal and owner approval before affected work. Routine approved manual/visual review needs no duplicate permission. There is no standing emergency/time-pressure waiver.

## 5. Verify the business outcome

Run relevant existing checks and task-required tests using commands inspected from the current repository. Add meaningful behavior/regression coverage for changed logic: the grounded Example, important boundaries, errors, permissions, isolation, data integrity/concurrency, or contracts as relevant. Do not force every category onto unrelated work or merely mirror implementation internals.

Record exact commands and actual results/limits. Distinguish inspected tests, executed tests, historical evidence, and unverified runtime/data claims. Fix in-scope failures; explain pre-existing/environment failures with evidence. Do not weaken checks, skip required tests, invent passes, or complete a task after only partial verification.

Under TD-063, use a separate reviewer session for the initial review and every required re-review. Explicitly set the recorded model and reasoning effort when dispatching the reviewer. Verify both against the tool's execution evidence. Have it inspect the current changes against approved scope/criteria, architecture/data/contracts, meaningful test coverage/results and documentation. Record the actual model, effort and outcome for each round. Self-review, a mismatch in either value or an unverified run cannot satisfy this gate. If the chosen pair becomes unavailable, report the blocker and ask the owner before changing either value. A replacement must review the current changes independently.

## 6. Record truthful progress and completion

Review the diff and trace every acceptance criterion to implemented behavior and verification. Check scoped contracts/data/docs, references, unintended dependency/generated changes, and required review results. Read applicable instructions when entering another directory.

Apply [TD-063](../../docs/tdrs/021-task-lifecycle-and-completion.md): Ready at first entry, In Progress during execution, Blocked for essential unresolved blockers, In Review after implementation/checks/docs are ready for an actual independent review. If review requests changes, return to In Progress, correct them under the approved scope/TDD method, run appropriate checks and obtain re-review covering the updated changes. Preserve entry evidence and progress when resuming; never reopen a Completed task for a later issue.

Automatically mark the original task and its single index row Completed once acceptance criteria, required checks, synchronized documentation and independent review using the selected model and effort all pass for the delivered state with no blocking findings/questions. No final owner acceptance or confirmation is required. Required unavailable/skipped/failed review/checks keep completion blocked. Record actual commands/results, reviewer outcome/findings, current reviewed changes and the automatic transition. Preserve original ID/path/Created/history and report non-blocking observations honestly.

After the review passes, recording its actual result and the prescribed task/index Completed transition is closure bookkeeping and does not require another review solely of that transition. Substantive changes after review still require appropriate updated checks/re-review. Label original planning behavior/Ready status as baseline/entry history where necessary so the record does not misstate the current delivered state.

A later owner-reported defect or changed need starts a new linked plan-task cycle and then implement-task when the new task is Ready. Preserve the original Completed record. Analyze prior intent/current evidence and reuse the confirmed reported delta; ask only for genuine unresolved choices. This cycle does not authorize blind duplicates, new scope without a plan, deployment or data execution.

Conclude with task ID, `Base branch` and `Branch`, delivered behavior, material changed paths, actual validation/reviews including model and effort, docs updated/checked, resulting task/index `Status` (`Completed`) and `Delivery` (`—` until explicitly submitted), any non-blocking observations/deferred items (which `submit-task` will carry into the PR description), and remaining questions/limits. Note that `submit-task` can be invoked whenever the owner is ready to commit, push, and open the PR. Never claim commits, pushes, PR creation, deployment, database migration execution, account installation, or picker visibility without verification.

## Approval scope during workflow review

The owner approved standing behavioral TDD (TD-061), task-specific construction order in How (TD-062), and execution states/independent review/automatic completion (TD-063) on 2026-11-30, and extended TD-063 with task Git branching (`<type>/Txxx-<slug>`), unmerged-task guardrails, separate `Delivery` tracking (`—` / `PR Open` / `Merged`), and dedicated `submit-task` handoff (TD-073) on 2026-12-04. Ready is required for initial entry; started work resumes with recorded entry evidence, recorded branch verification, and revalidation. Automatically close only after the actual independent review and all required gates pass, without final owner acceptance; never commit, push, or open a PR from `implement-task`. Later reported issues start a new linked plan-task/Ready implement-task cycle while completed history remains intact. Independent continuation during unresolved drift is still under consultation; do not infer that separate authority from these approvals.
