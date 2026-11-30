# Task Index

Backend tasks live in `backend/` and frontend tasks in `frontend/`. This is the single index for both directories. Each task addresses one problem and records What, Why, How, decisions, and open questions.

Every new task records `Created: YYYY-MM-DD` using its original first-save date in the user's known timezone, including Blocked drafts. Preserve that date on later edits and moves; do not fabricate creation dates for historical tasks.

Every new or refined task includes a concise Example inside What, after Current and desired behavior. Use an evidence-grounded scenario or technical before/after example. Keep unknown observations explicit and pending outcomes linked to Open Questions; do not invent details to complete the example.

Read this index and related task files before planning new work. If a previous task already covers the problem, analyze its outcome and establish the delta before drafting another plan. Reuse an explicit owner report and the investigation under TD-063; ask what should be solved differently only when the delta remains unresolved.

Allocate IDs in one sequence shared by backend and frontend, starting from `T001` and taking the number after the highest existing ID across both directories and this index. Preserve historical IDs and never reuse gaps. Keep one row per task, ordered numerically, with a relative link prefixed by `backend/` or `frontend/` and a one-line description. Do not create separate indexes or put task files directly in this directory.

Determine ownership from confirmed scope. Ask the owner when placement is unclear; do not guess or duplicate a task in both directories.

Under [TD-063](../../tdrs/021-task-lifecycle-and-completion.md), Ready permits initial implementation; In Progress records execution; Blocked records an essential decision/prerequisite/access/evidence blocker; In Review awaits actual independent review. The agent automatically sets Completed in the original task and this index after acceptance criteria, required checks, documentation and independent review pass, with no final owner approval. Required failed/skipped/unavailable gates prevent completion. Review changes return the task to In Progress for correction and re-review. Resume started work from its actual execution phase with revalidation and recorded Ready entry; do not require Ready throughout execution.

Retain completed/superseded history. A subsequently reported problem follows a new plan-task cycle and then implement-task once Ready, using a focused linked task and next global ID; preserve the earlier task's status/date/evidence. Reuse an already-clear reported delta and ask only about actual unresolved differences.

Before marking a task Ready, synchronize affected PRDs/TDRs, decision registers, and current design documents with any approved changed decisions. Record the updated paths and decision references in the task; preserve superseded history. Unresolved documentation conflicts keep the task Blocked.

Backend foundation planning was approved on 2026-11-29. The plans below do not mean an application has been generated or tested.

| ID | Task | Status | One-line description |
| --- | --- | --- | --- |
| T001 | [backend/Backend workspace and scaffold](backend/T001-backend-workspace-scaffold.md) | Completed | Establish an officially generated Express/ESM backend with reproducible workspace build/run/tests. |
| T002 | [backend/Validated runtime configuration](backend/T002-backend-runtime-configuration.md) | Blocked | Load and validate runtime settings before listening; blocked solely on undelivered T001, with planning choices settled. |
