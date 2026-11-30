# Mini-library

## Local skills

Follow approved TD-061 behavioral TDD: approved examples, meaningful failing test before an authored behavior change, minimum Green, refactor/repeat; use sufficient test levels and bounded generation/test enablement or disposable exploration. Follow `docs/tdrs/010-testing-strategy.md`. Under TD-062, propose construction order and rationale in each task's How for owner approval; reuse exact prior approvals. Neither method dictates a universal top-down/bottom-up order.

For implementing a specifically selected existing task, read and follow [implement-task](skills/implement-task/SKILL.md). Require Ready in both task and index for initial entry, settled essential decisions and delivered prerequisites; resume recorded started work under TD-063 after revalidation. Revalidate code and approved product/architecture/database decisions; analyze material drift and ask about unresolved choices without assumptions. Preserve task identity and creation date; record actual verification and consistent task/index status. Creating this skill does not authorize executing a real task. The local-access fallback below also applies to implement-task.

For grooming an existing task against current product decisions and code, read and follow [groom-task](skills/groom-task/SKILL.md). Use it after planning when a task may be stale or needs its product/technical impact revalidated. Preserve the original task ID and creation date; investigate first and ask about unresolved drift without assumptions. Grooming does not authorize implementation or a replacement task.

For task planning or refinement, read and follow [plan-task](skills/plan-task/SKILL.md). Apply it when planning features, business changes, bugs, technical work, or splitting/revisiting tasks. It governs investigation, user consultation, task structure, numbering, and the single index under `docs/Engineering/Tasks/`.

Use that canonical local skill directly even when `plan-task` is absent from the active skill catalog or picker. Catalog absence does not prevent local use. Do not require the owner to reinstall or repeat the planning policy before working in this project. Distinguish verified local access from account installation; never claim account installation or picker visibility without verifying it.

The same local-access fallback applies to groom-task at `skills/groom-task/SKILL.md`. Respect an explicitly named skill: plan-task establishes a plan; groom-task revalidates an existing plan. Use plan-task for new tasks or splits only after their scope is confirmed.

For broad requests to explore the project or decide where to start, begin with read-only discovery under the skill. Help establish a concrete problem before writing task plans or allocating IDs. Reuse a problem and applicable decisions already established in the conversation rather than asking the owner to choose them again.

Store backend tasks under `docs/Engineering/Tasks/backend/` and frontend tasks under `docs/Engineering/Tasks/frontend/`. Both share one global `Txxx` sequence and one index at `docs/Engineering/Tasks/README.md`. Ask when ownership is unclear.

Each new task includes `Created: YYYY-MM-DD`, recording its original first-save date in the user's known timezone. Preserve it through edits, moves, and status changes; do not invent missing historical dates.

Each new or refined task includes a concise grounded `Example` inside What after Current and desired behavior. Use a business scenario or a technical before/after example as appropriate; do not force a story or invent facts/decisions. Blocked examples identify unknowns and pending question IDs; Ready examples have an approved relevant outcome.

Planning does not authorize implementation. Keep task documents and their index in English; use the user's preferred language for discussion.

When a user-approved decision changes during planning, update all affected PRDs/TDRs, their decision registers, and related current design documents in the same planning pass. Preserve superseded-decision history and references. Do not leave current requirements stale or mark a task Ready while required decision-document synchronization is unresolved.

Follow TD-063 in `docs/tdrs/021-task-lifecycle-and-completion.md`: Ready → In Progress → In Review → Completed after actual independent review and all required checks pass; review changes return to In Progress. Update task/index automatically without final owner acceptance. Later reported defects follow a new linked plan-task/Ready implement-task cycle; preserve the prior Completed task.

## Approval scope during workflow review

The owner approved standing behavioral TDD (TD-061), task-specific construction order in How (TD-062), and execution states/independent review/automatic completion (TD-063) on 2026-11-30. Ready is required for initial entry; started work resumes with recorded entry evidence and revalidation. Automatically close only after the actual independent review and all required gates pass, without final owner acceptance. Later reported issues start a new linked plan-task/Ready implement-task cycle while completed history remains intact. Independent continuation during unresolved drift is still under consultation; do not infer that separate authority from these approvals.
