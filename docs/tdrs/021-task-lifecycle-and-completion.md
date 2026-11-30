# Task Lifecycle, Independent Review, and Automatic Completion

Document: TDR-021.

Approved: 2026-11-30. Decision: TD-063.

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

## Synchronization and Scope

This approval updates the three task skills, their records/templates, project guidance, technical register/index, and the single task index's lifecycle explanation. Existing real task statuses and original creation dates are unchanged by adopting this workflow. Product requirements/decisions are unaffected; no application implementation or deployment occurred.
