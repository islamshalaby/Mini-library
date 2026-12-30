---
name: plan-task
description: Plan or refine Mini-library engineering tasks through repository investigation and owner decisions. Use for planning a feature, bug fix, business or technical change, splitting tasks or revisiting previous work. Ask the owner for an Advisor model and reasoning effort. Discuss each set of planning questions and proposals with that Advisor before presenting it to the owner. Check earlier tasks, consult on architecture and database changes, synchronize approved PRDs/TDRs and registers, and maintain dated Txxx tasks with grounded examples and a single index. Planning excludes application implementation.
---

# Plan Task

Turn a request into evidence-backed, single-problem tasks. Establish What, Why, and How in that order; expose unanswered questions instead of inventing answers.

## Advisor selection and discussion

When actively planning or refining with `plan-task`, follow [Advisor consultation](references/advisor.md) from the start. Reading planning rules or templates from another skill alone does not start this workflow.

- After initial read-only discovery, ask the owner for **both the Advisor model and reasoning effort** before any planning question or proposal. Offer the last Advisor choice and free text. Reuse the recorded pair for the same plan. Keep this separate from implementation review.
- Before sharing **each** batch of questions, options or proposals in chat, a question tool or a task draft, discuss it with the selected Advisor in a separate read-only session. This applies throughout the steps below, including exploration, overlap, ownership, architecture, data, splits, construction order and follow-ups. Only questions needed to set up or unblock the consultation bypass it.
- Agree on what to ask. If recommendations still differ, agree on a neutral question and present both positions with their tradeoffs. The owner decides. Never simulate agreement or proceed with unreviewed proposals.

## Boundaries and output location

- Read applicable `AGENTS.md` instructions first. Identify the project root from the actual workspace; do not embed a machine-specific absolute path.
- In Mini-library, engineering lives at `docs/Engineering/`. Store backend tasks at `docs/Engineering/Tasks/backend/Txxx-short-title.md` and frontend tasks at `docs/Engineering/Tasks/frontend/Txxx-short-title.md`. Keep exactly one task index at `docs/Engineering/Tasks/README.md`; do not put task files directly in Tasks or create separate backend/frontend indexes, another task root, or per-task READMEs.
- Determine backend/frontend ownership from the confirmed scope. Split independent backend/frontend deliverables into focused, linked tasks where appropriate. If ownership is unclear, or an indivisible problem spans both, ask the user where it belongs before saving it; do not invent a third directory, guess ownership, or duplicate a task across both directories.
- Elsewhere, locate the actual Engineering directory from repository evidence. Ask if absent or ambiguous; do not guess its parent or capitalization. Keep `Tasks/` directly beneath it, with the same `backend/`, `frontend/`, and single README layout.
- Write task files and their index in English. Discuss decisions in the user's preferred language. Keep English technical identifiers in backticks when discussing in Arabic.
- Plan application work without implementing source changes, installing packages, generating migrations, or executing database changes. Update affected planning/decision documents during planning once the user approves a changed decision, following the synchronization workflow below. Do not silently change approved architecture, database, product, or technical decisions, or defer already-approved PRD/TDR synchronization to implementation.

## 1. Investigate before drafting

For broad requests to explore the project or decide where to start, first perform read-only discovery of existing requirements, decisions, architecture, implementation evidence, and tasks. Summarize established behavior, evidence limitations, existing coverage, and candidate problems for discussion. Help the user select a concrete problem before allocating IDs or writing task plans. Reuse a concrete problem and applicable decisions already established in the conversation instead of asking the user to select them again. Exploration does not authorize implementation, approve new decisions, or bypass duplicate-review and consultation gates.

1. Restate the requested outcome and distinguish the problem from a proposed solution.
2. Read the task index first, if present. Inspect all potentially related tasks, including blocked, completed, superseded, and archived work. Search recursively across both backend and frontend task directories, as well as any legacy root-level task files and the index, so directory boundaries or missing rows cannot hide previous work.
3. Read relevant PRDs, decision registers/TDRs, architecture, database design, and actual source/schema/tests when available. In Mini-library, start with `docs/Engineering/README.md`, `docs/prds/`, and `docs/tdrs/`.
4. Compare documentation with runtime evidence. Design approval is not proof of implementation; a task marked complete is not proof the issue cannot recur. State conflicting or unavailable evidence explicitly.
5. Cite paths and relevant sections, symbols, test results, or decision identifiers for factual claims. Identify future paths as planned paths. Never claim an endpoint, schema, test script, migration, or application exists without checking.
6. Search by business behavior and symptoms, not just titles. Summarize existing coverage and the precise remaining gap, or state what evidence is unavailable.

### Previously addressed work

If the same problem appears already solved, superseded, or covered by an existing task:

- Complete the available overlap analysis first: previous intent, approach, recorded outcome, actual behavior where inspectable, and possible regression or remaining gap.
- Show related IDs/evidence and establish what should differ now. Ask when that delta is unresolved; under TD-063 reuse an already-explicit owner report and the investigation rather than asking the same question again. Explain suspected differences as unconfirmed possibilities, not facts.
- Resolve the actual difference before assigning a new ID or drafting a duplicate/replacement plan. Reuse the owner's already-explicit report of a new issue under TD-063 when it settles that question; do not ask the same question twice. Otherwise wait for the needed answer. Do not silently reopen, extend, replace, or replan completed history.
- Once clarified, link the old task and record the confirmed delta. Reuse/edit the existing task only when the user chooses that route. Continue independent investigation for unrelated problems while waiting.

### Later problems after Completed work

TD-063 approves a normal new cycle for a problem the owner reports after completion. Preserve the previous Completed task, ID/date, implementation/review history and outcome. Analyze the reported issue against that history and current code, then plan one focused linked new task with the next global ID and its own Created date. Reuse an already-clear reported/investigated delta without asking redundant permission or repeating what differs; consult when the actual scope/outcome/delta is unresolved. This does not permit blind duplicates or reopening history. Implement the new task only after it is Ready.

## 2. Resolve unknowns through consultation

Use three categories: verified facts with sources, explicit user decisions with references, and open questions. Do not add an Assumptions section or disguise assumptions as defaults, recommendations, acceptance criteria, or implementation details.

- Search available evidence before asking something the project already answers.
- Ask when scope, behavior, urgency, permissions, errors, edge cases, architecture, persistence, or verification is unspecified and affects the plan. Never invent why the task is needed now; ask if the trigger is unknown.
- Keep a numbered `Open Questions` section in every saved task. Each question states what decision is needed, why it matters, and what it blocks. Offer feasible options/tradeoffs and a clearly labeled recommendation where useful.
- After Advisor discussion, ask the agreed questions using an available question tool or chat. A list left in a file is not consultation. Prefer small batches of focused questions.
- Silence, elapsed time, or an unsubmitted preselected option is not a decision. Record answers accurately in `Decisions`, with a conversation reference or date when available; do not fabricate decision IDs.
- Reuse explicit, applicable prior approvals with citations rather than asking again. Ask about new choices, gaps, changed scope, or conflicts. A recommendation is not an approved choice.
- A task may be saved as `Blocked` only after the duplicate check permits drafting. Save confirmed content and identify technical steps depending on open questions; do not silently select an option.
- A `Ready` plan requires settled scope, justification, technical approach, architecture consultation, applicable database decisions and acceptance criteria, with affected PRDs/TDRs, decision registers and related current design documents synchronized. Do not defer essential design decisions or approved decision-document updates to implementation to make planning look complete.

Readiness conditions determine initial planning eligibility. Apply the owner-approved TD-063 lifecycle in `docs/tdrs/021-task-lifecycle-and-completion.md`, preserving task/index agreement. Planning may record Ready/Blocked from settled facts/decisions; it does not start implementation or declare independent review/completion.

### Record delivery prerequisites (TD-073, 2026-12-30)

Follow [automatic readiness](../../docs/tdrs/021-task-lifecycle-and-completion.md#automatic-readiness-after-dependency-delivery) and the task template. Record `Depends on` with all direct task IDs, and `Blocked by` with the actual blockers. Keep the IDs consistent with the linked dependencies. Use `—` for an empty field. Check for missing IDs, duplicates, self-dependencies and cycles.

If delivery alone prevents initial Ready, use `Status: Blocked`, `Delivery: —`, `Blocked by: Dependencies` and the exact resolved Open Questions text. This certifies all other planning gates passed. Record other blockers explicitly, even when dependencies are also pending. A verified merge can release multiple plans without grooming. If every prerequisite is already delivered on the intended branch and all gates pass, set Ready in both records during planning.

## 3. Consult on architecture for every task

Explain the relevant existing architecture, affected boundaries/layers/modules/contracts, and proposed approach. State when no architecture change is needed and cite why.

For new or changed choices, present a concrete proposal, relevant alternatives, tradeoffs, and affected documents; ask the user to decide before treating the choice as settled in How. Broad architecture approval does not decide every feature design. If this exact approach is already explicitly approved for this scope, cite it and proceed without duplicate approval.

Respect decisions discovered from current files rather than copying a stale technology list. Verify current stable releases from official sources if selecting versions. If verification is unavailable, record the blocker rather than claiming a version is current.

## 4. Classify and consult on database impact

Record database impact as `None`, `Required`, or `Undetermined`, with evidence. Check schema/data changes, constraints, relationships, indexes, migrations, backfills, persisted semantics, transactions/concurrency, and retention. Assess query changes too; no schema diff does not prove no database impact.

If `Undetermined`, investigate and ask; do not infer `None`. If `None`, explain why with evidence and omit irrelevant migration work.

If `Required`, consult the user on the concrete before/after design and relevant alternatives before finalizing How. Cover applicable details:

- Entities, fields/types/nullability/defaults, ownership, relationships, uniqueness, constraints, and indexes.
- Existing records, transformation/backfill, compatibility, retention/deletion, and migration sequence.
- Transaction boundaries, concurrent writes, locking/conflicts, integrity enforcement, and failure/recovery behavior.
- Read/write/API effects, invariant tests, and architecture/ERD/TDR updates.

Explain inapplicable items; ask about missing applicable facts. Do not assume an empty database, disposable staging data, reversible migrations, ORM-enforced rules, or sufficient isolation. Capture approved database decisions and remaining questions. Planning a migration never authorizes executing it.

## 5. Synchronize approved decisions and their documentation

Treat documentation synchronization as part of planning, not a future implementation task. A changed decision recorded only in a task leaves other agents reading stale requirements.

1. For every proposed, newly approved, or discovered changed decision, compare the task against relevant `docs/prds/` and `docs/tdrs/` documents, both `decisions.md` registers, and their README indexes. Search by decision IDs, behavior, terminology, and old/new values to find affected references, examples, acceptance criteria, diagrams, and current architecture/database documents. A change originating in either a PRD or TDR requires checking both sets; update only the documents actually affected.
2. Establish authority before editing: reuse explicit approval covering this exact change, including an already-approved decision found in the current documents. If approval or intended meaning is unclear, show the conflict, ask the user, and record it in Open Questions. Keep the existing approved rule as current while a replacement is only a proposal; do not promote recommendations or unexplained code drift into requirements.
3. Once approved, update all affected PRDs/TDRs and their decision-register entries in the same planning pass. This instruction authorizes those consistency edits without asking for the same approval again. Update related current architecture, database/ERD, and index summaries when the decision affects them. Correct outdated current wording and examples; do not merely append a contradictory paragraph or leave synchronization as an unchecked future task. If an item is unaffected, record a brief rationale rather than changing it unnecessarily.
4. Preserve traceable history. Retain existing decision IDs and approval evidence; mark replaced decisions as superseded and link to the new/current decision using each register's existing conventions. Record the actual reason, scope, and change date when known. Allocate a new decision ID only when the established convention requires one, after checking the register. Never fabricate approvals/dates or rewrite historical outcomes as if the new behavior had always applied. Clearly label historical wording so it cannot be mistaken for the current rule.
5. Update the task's What/Why/How, Decisions, acceptance criteria, and references to the same approved outcome. Identify other task plans affected by the changed rule and flag them for review without rewriting completed implementation history or silently expanding this task's scope. Document design approval separately from implementation status: synchronized documents do not prove source code, migrations, or runtime behavior have changed.
6. Re-read the affected documents and search for superseded wording and broken references. Confirm current rules, register statuses, links, diagrams/examples, and task decisions agree. Record actual updated paths and decision references under the task's Documentation synchronization section. If access, missing evidence, or unresolved conflicts prevent synchronization, report that readiness is blocked, explain exactly what remains stale, and ask only for the input needed to resolve it. Record Blocked when the approved TD-063 readiness conditions require it; synchronization alone is not proof of implementation, independent review, or completion. Do not claim Ready or synchronization complete until the affected current documents agree.

When no decision changes, still check relevant PRD/TDR consistency and record `No updates required` with the reviewed sources and rationale. Do not introduce a new business or technical decision merely to populate this section.

## 6. Split by problem, then assign IDs

- Give each task one independently explainable problem/business outcome and testable acceptance boundary.
- Split independent problems into separate files. Keep implementation steps, tests, and documentation for the same problem together unless they deliver a separately justified outcome.
- Propose a split and clarify ambiguous scope. Link dependencies by ID; avoid an umbrella task duplicating children. Do not add unrelated cleanup.
- Scan IDs recursively in both backend/frontend directories, legacy root-level files, archives, and README rows, including retained cancelled/superseded entries. Use one global sequence across backend and frontend, never independent counters. Choose `max(existing IDs) + 1`; start at `T001` only when none exist. Pad to at least three digits; after `T999`, use `T1000`.
- Preserve IDs, never reuse gaps or renumber history. Recheck immediately before writing so concurrent work cannot reuse an ID. Investigate index/file disagreements before allocation; do not overwrite or silently renumber either.

## Approved method and construction-order planning

In Mini-library, apply standing TD-061 from `docs/tdrs/010-testing-strategy.md`: approved observable examples, meaningful failing evidence before the authored behavior change, minimum Green, refactor/repeat, sufficient levels plus required boundary checks. This is not a per-task choice between test-first and whole-feature-then-tests. Identify bounded generation/test enablement or isolated exploration and exit evidence when needed; authored configuration remains behavioral work. Planning describes future tests without executing them.

Under TD-062 in `docs/tdrs/005-clean-architecture-and-code-standards.md`, propose a concrete construction order and rationale in How and obtain owner approval as part of the plan. Reuse exact applicable prior task-specific approval; do not seek approval for every mechanical file/function edit. Neither a universal top-down/bottom-up default nor a new architecture dependency rule follows from TDD. Unsettled consequential ordering belongs in consultation/Open Questions.

## 7. Write tasks and maintain the single index

Read [Task and index templates](references/task-templates.md) before writing. Use them for new/refined tasks; preserve IDs and relevant decision history.

### Original creation date

- Include `Created: YYYY-MM-DD` in every new task's metadata, including Blocked drafts. Record the calendar date when the task is first saved, using the user's known timezone and a trusted current date from session/runtime context; do not substitute the host's timezone or an approval, implementation, or historical event date. If the current date/timezone cannot be established, ask before saving the new task.
- Preserve Created when refining, renaming, moving between owner directories, reopening, or changing status. A new task with a new ID receives its own creation date even if it follows earlier work.
- Do not invent or automatically backfill creation dates for historical tasks that lack them. Recover a historical date only from reliable creation evidence or explicit user confirmation; otherwise leave the historical record unchanged and explain the limitation if relevant.

### Concrete example

- Include at least one concise `Example` subsection inside What, immediately after Current and desired behavior. Make the one task's problem and intended observable outcome concrete without duplicating all acceptance criteria or implementation steps.
- Use a short scenario/story for business behavior and a technical input/output or before/after example for contracts, bugs, UI behavior, database invariants, migrations, or documentation work. A full narrative is optional; choose the shortest form that explains this problem. Keep technical implementation decisions in How.
- Cover the starting state, action/input, current behavior, approved desired outcome, and supporting sources. These may be bullets or a short paragraph; the task template supplies a suggested structure. A bug example includes the reproduction trigger and observed result only when actually evidenced.
- Ground rules and expected outcomes in verified evidence or explicit user decisions. Label synthetic inputs and hypothetical starting conditions as illustrative rather than real records or observed incidents. Do not invent actors, permissions, UI controls, endpoint names, errors, database designs, migration guarantees, or business rules to make a story complete. Do not present a proposed solution as approved, or approved design as implemented runtime behavior.
- For Blocked drafts, still include the known part of the example: mark unavailable current behavior `Unknown` with the evidence limitation, and unsettled desired outcomes `Pending Qn` linked to actual Open Questions asked of the user. Do not silently omit the example, invent a complete outcome, or use a generic "not applicable" to bypass it.
- For Ready tasks, settle the relevant desired outcome and essential decisions. Current runtime behavior may remain explicitly Unknown when source/runtime evidence is genuinely unavailable; that limitation alone does not require inventing observations or a human story. Record relevant preconditions so a simplified example does not contradict other approved rules, such as implying a returned loan guarantees borrowing despite overdue/debt blockers.

The first three content sections are `What`, `Why`, and `How`, in that order:

- **What:** Actual problem, current versus desired behavior, evidence, precise scope.
- **Why:** Impact and evidenced reason for doing this now; ask about unknown urgency.
- **How:** Concrete ordered steps, verified or explicitly planned paths, architectural/database decisions, applicable contracts/failure behavior, and meaningful verification. Avoid vague steps such as "implement the feature".

Include acceptance criteria for the one problem, a grounded Example, sources/related tasks, decisions, documentation synchronization results, and open questions. Use `None — all planning decisions resolved.` only when true. A `Ready` plan is not implemented/completed work.

Keep README concise: one row per task with ID, relative link/title prefixed with `backend/` or `frontend/`, status, delivery (`—` for planned/unsubmitted tasks under TD-073; preserve existing values on historical tasks), and one-line problem/outcome description, ordered numerically across both directories. Resolve links from each containing file; a task links back to the index using `../README.md`, and cross-directory task links use `../backend/` or `../frontend/`. Retain previous/completed tasks. Reuse the existing README; if absent, inspect task files recursively first and index real tasks found. Never invent placeholder tasks. When migrating existing tasks, preserve IDs and contents, confirm unclear ownership, and repair all affected links without leaving duplicate copies.

After writing, verify backend/frontend placement, globally unique IDs, sequence allocation, correct Created dates on new tasks and preserved dates on existing tasks, a meaningful evidence-grounded Example with pending outcomes linked to questions where needed, links, task/index status agreement, recursive coverage of task files, and consistency with affected current PRDs/TDRs and decision registers. Re-read the Example, How, and acceptance criteria for unsupported choices. Report IDs/paths, confirmed scope, decision documents actually updated or reviewed with no changes needed, and blocking questions. Never claim implementation, synchronization, or approval that did not happen.

## Approval scope during workflow review

The owner approved standing behavioral TDD (TD-061), task-specific construction order in How (TD-062), and execution states/independent review/automatic completion (TD-063) on 2026-11-30, and extended TD-063 with task Git branching (`<type>/Txxx-<slug>`), unmerged-task guardrails, separate `Delivery` tracking (`—` / `PR Open` / `Merged`), and dedicated `submit-task` submission (TD-073) on 2026-12-04. Ready is required for initial entry; started work resumes with recorded entry evidence and revalidation. Only the implementation/review workflow may automatically close after actual independent review and all required gates pass, without final owner acceptance; planning itself cannot satisfy these gates or submit PRs. Later reported issues start a new linked plan-task/Ready implement-task cycle while completed history remains intact. Independent continuation during unresolved drift is still under consultation; do not infer that separate authority from these approvals.
