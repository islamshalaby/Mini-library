# Task and Index Templates

Use these structures for project task files, not as tasks inside the skill. Replace placeholders with evidence or user input. For blocked tasks, name the unknown and its question ID instead of inventing content. Remove template guidance before saving.

## Task file

Path: `<Engineering>/Tasks/backend/Txxx-short-title.md` or `<Engineering>/Tasks/frontend/Txxx-short-title.md`, according to confirmed ownership. Ask when ownership is unclear. Keep one global ID sequence across both directories.

Resolve source links from the task's subdirectory: the task index is `../README.md`, architecture/database documents start with `../../architecture/` or `../../database/`, and PRD/TDR documents start with `../../../prds/` or `../../../tdrs/`. Link to a task in the other directory using `../backend/Txxx-short-title.md` or `../frontend/Txxx-short-title.md`.

```markdown
# Txxx — <one problem or business outcome>

Created: <YYYY-MM-DD — original first-save date in the user's known timezone>
Status: <Blocked | Ready>
Delivery: —
Depends on: <direct prerequisite IDs separated by commas, or —>
Blocked by: <Dependencies only for a settled unstarted plan awaiting delivery, actual blockers otherwise, or — when clear>
Ready on: <omit for main, include only for an explicitly chosen alternative branch>
Base branch: <set by implement-task on Ready → In Progress under TD-073; omit while planning>
Branch: <set by implement-task as <type>/Txxx-<slug> on Ready → In Progress under TD-073; omit while planning>
Target branch: <optional; set by submit-task or merge automation only if retargeted away from original Base branch>
PR: <optional; set by submit-task as `#N (<url>)` after PR creation>
Merged commit: <optional; set by merge automation/reconciliation upon verified merge>
Merged at: <optional; set by merge automation/reconciliation as ISO-8601 UTC timestamp>

## What

### Problem

<Evidence-backed problem, business case, or bug.>

### Current and desired behavior

<Observed/documented current behavior and user-confirmed desired behavior.>

### Example

- Starting state: <evidenced conditions, or an explicitly labeled illustrative setup>.
- Action or input: <concrete trigger for this problem>.
- Current behavior: <verified result and source, or Unknown with the evidence limitation>.
- Approved desired outcome: <confirmed observable result and relevant preconditions, or Pending Qn for a Blocked draft>.
- Sources: <actual relative links to supporting evidence/decisions and any blocking Open Questions>.

<A short paragraph or a technical before/after example may replace these bullets if it conveys the same information. Do not force a story for technical work, invent observations or approvals, or duplicate implementation steps from How. Remove this guidance before saving.>

### Scope

- Included: <confirmed scope for this one problem>.
- Excluded: <confirmed boundary, if relevant>.

## Why

<Who is affected, concrete impact, and why now. Cite the trigger or identify its open question.>

## How

### Architecture consultation

<Relevant design; reviewed change or evidenced no-change conclusion; user decisions and references. Identify pending choices by question ID.>

### Database impact

Classification: <None | Required | Undetermined>.

<Evidence and rationale. For Required: concrete reviewed changes, applicable migration/data/transaction/integrity effects, user decisions. For Undetermined: investigation/questions blocking classification.>

### Technical steps

<Under TD-062, propose the concrete construction order and explain why it fits this problem, citing owner approval or marking unresolved choices. Reuse an already-approved applicable sequence; do not invent a universal top-down/bottom-up default. Each authored behavior change follows TD-061's small test-first cycle.>

1. <Concrete action, verified or planned target path, intended result.>
2. <Next action, dependencies, failure/edge behavior.>
3. <Verification and documentation needed for this problem.>

### Documentation synchronization

<Record consistency work actually performed during planning. After an approved decision changes, update affected PRDs/TDRs, registers, and current design documents now, rather than listing those updates only as future implementation steps.>

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| <actual relative link> | <existing/new decision ID or relevant section> | <Updated: confirmed change and approval source; or No updates required: reviewed scope and rationale; or Blocked: unresolved conflict/access issue and question ID> |

<Identify superseded decisions and links to their replacements where applicable. A Blocked synchronization item prevents Ready status. Keep implementation-dependent documentation distinguishable from the approved decision documents synchronized here.>

### Verification

<Apply standing TD-061 behavioral TDD: approved scenarios, meaningful Red before an authored behavior change, minimum Green, refactor/repeat. Name sufficient levels and required boundary checks, bounded bootstrap/exploration and exit evidence if needed. Correct existing behavior/refactoring may be Green; do not manufacture failures. Distinguish planned commands from actual executed results.>

## Acceptance Criteria

- <Observable condition proving the confirmed problem is resolved.>

## Sources and Related Tasks

- <Relative link and relevant section/symbol/decision; explain relevance.>
- Previous-task review: <related IDs and confirmed difference, or evidenced search result and coverage limitations>.
- Dependencies: <verified task links, or None when verified>.

## Planning Advisor

- Selection: <original ISO 8601 UTC timestamp, owner-selected model ID and reasoning effort, provider if known>.
- Consultation: <verified model and effort, topics or Qn references, agreed recommendation or differing views, and any unresolved blocker>.

<Preserve dated changes of selection and prior consultation outcomes. Summarize the result without copying the dialogue. Keep owner approvals in Decisions.>

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| <topic> | <explicit settled choice> | <actual reference> |

## Open Questions

| ID | Question | Options and tradeoffs | Blocks |
| --- | --- | --- | --- |
| Q1 | <specific input needed and why> | <choices; label recommendations> | <scope/step/readiness> |
```

Replace the Created placeholder with an actual ISO date at first save, including for Blocked drafts; preserve it on later edits, moves, and status changes. Do not copy a prior task's creation date into a new task or guess dates for historical tasks without evidence.

Every task includes an Example inside What after Current and desired behavior. Blocked examples state known facts, label unavailable observations Unknown, and link undecided outcomes to actual Qn entries. Ready examples have an approved relevant outcome; genuine limits on observing current runtime behavior remain explicit rather than invented. Label synthetic data as illustrative, and do not omit other eligibility conditions that change the claimed result.

Use `None — all planning decisions resolved.` instead of an empty Open Questions table only when verified. Omit empty decision rows; say no new decisions were needed only if supported. Do not leave unresolved placeholders in Ready tasks. Ready also requires affected PRDs/TDRs, decision registers, and current design documents to agree with the approved plan; a promise to update them later does not satisfy this gate.

For [TD-073 automatic readiness](../../../docs/tdrs/021-task-lifecycle-and-completion.md#automatic-readiness-after-dependency-delivery), use e.g. `Depends on: T012, T018` and `Blocked by: Dependencies` only when delivery is the sole blocker. Keep the verified sentence `None — all planning decisions resolved.` alone in Open Questions. Keep answered question IDs in Decisions and planned execution decisions in How. Put pending planning questions in Open Questions and name them in the blocker field, e.g. `Blocked by: Dependencies, Q1`. The merge workflow retains the IDs and clears the blocker when it sets Ready. Keep dependency prose valid after delivery by describing the requirement without repeating a mutable status.

## Single task index

Path: `<Engineering>/Tasks/README.md`. Preserve actual rows and historical statuses. Do not add this illustrative row as a real task.

```markdown
# Task Index

Backend tasks live in backend/ and frontend tasks in frontend/. This single index covers both. Each task addresses one problem and records What, Why, How, decisions, and open questions.

Allocate the next ID after the highest existing T-number across both directories and this index. Preserve historical IDs and never reuse gaps. Ready means planning is resolved, not implementation complete.

| ID | Task | Status | Delivery | One-line description |
| --- | --- | --- | --- | --- |
| Txxx | [<backend title>](backend/Txxx-short-title.md) | <actual status> | <— \| PR Open \| Merged> | <one problem and outcome> |
| Tyyy | [<frontend title>](frontend/Tyyy-short-title.md) | <actual status> | <— \| PR Open \| Merged> | <one problem and outcome> |
```

TD-063 governs execution after the initial Ready/Blocked planning state: In Progress, In Review, and automatic Completed only after actual independent review and all required checks pass. TD-073 extends this with isolated `<type>/Txxx-<slug>` branching and unmerged-task guardrails in `implement-task`, separate `Delivery` tracking (`—`, `PR Open`, `Merged`), and dedicated PR submission via `submit-task`. Preserve original task metadata. Later reported issues get a focused linked new task under the normal planning cycle; do not reopen the Completed record.
