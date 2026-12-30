---
name: groom-task
description: Revalidate an existing Mini-library plan when it may be stale or needs reassessment. Delivery-only readiness is automated under TD-073. Use when the owner asks to groom or refresh a task, check for stale plans or reassess product scope and technical impact before implementation. Use the owner-selected Advisor model and reasoning effort to discuss each batch of questions and proposals before presenting it to the owner. Preserve task identity, creation date and approvals. Grooming excludes application implementation.
---

# Groom Task

Re-establish whether an existing task still solves the intended problem and whether its How fits the current codebase. A previous Ready label, recent date, approved design, or passing historical test is not a substitute for examining current evidence.

Under [TD-073 automatic readiness](../../docs/tdrs/021-task-lifecycle-and-completion.md#automatic-readiness-after-dependency-delivery) (2026-12-30), a dependency merge alone requires no grooming, Advisor selection or Grooming Review. For a missed update, verify the target and task/index evidence and use the merged PR reconciliation path. Start this skill for a requested reassessment or evidence of drift.

## Boundaries and companion workflow

- Read applicable `AGENTS.md` instructions. Identify the actual project root and the task requested by ID or path. Read the single task index and recursively check backend/frontend, legacy, archived, and related tasks. If no task is identified, show relevant existing choices and ask; do not pick the next task or allocate an ID.
- Read the current `plan-task` skill and its task template to retain the planning rules. In this project their canonical paths are `skills/plan-task/SKILL.md` and `skills/plan-task/references/task-templates.md`, relative to the project root. Do not infer a package directory from an account-generated skill ID. If needed, locate a named skill by its metadata or project instructions; report genuinely missing rules instead of inventing them.
- Use groom-task to reassess an existing plan. Use plan-task for a confirmed new problem or user-approved split. Do not create replacement, umbrella, or follow-up tasks merely because grooming found drift.
- Preserve the original task ID, path/ownership, Created date, and decision history. Ask about unclear ownership before moving a task. Preserve historical tasks without inventing missing creation dates. Grooming is not a new task and does not reset its creation date.
- Write task/document changes in English and discuss decisions in the user's preferred language. Preserve What, Why, How in that order, the grounded Example inside What, Decisions, Open Questions, and one root task index. No extra per-task README or independent grooming index.
- In task documents, use portable relative Markdown links to actual files. Put a line number or symbol in the label or adjacent text, not a `:line` suffix on a relative target; use real existing anchors for section links. Verify link targets from the containing document. App-specific absolute file links can be used in the conversation when supported, without copying that syntax into portable task links.
- Do not implement code, change schemas/migrations, install packages, generate clients, run applications, execute data changes, or mark implementation complete. Inspect relevant source/tests and existing validation evidence. Run an existing check only when its command and effects are known and appropriate to this review; distinguish inspected tests from executed results.
- This skill's creation does not authorize grooming whichever real task happens to be first in the index. When invoked, scope work to the task actually requested.

## Advisor consultation

Once the task is identified, resolve the Advisor choice after initial read-only discovery and before edits or substantive questions. Task identification and questions needed to set up or unblock the Advisor may come first.

### Select once per task for grooming

1. Check this task's Grooming Review and the current conversation for an explicit **Grooming Advisor** choice. Reuse it across sessions and later grooming of this task. Ask again only for missing or conflicting information, an unavailable setting or an owner-requested change.
2. On first grooming, ask the owner for **both model and reasoning effort** in a separate question in their language. For example, “تحب نستخدم أنهي موديل للـ Advisor في مراجعة Txxx وبمستوى جهد إيه؟” Offer this task's Planning Advisor pair first, clearly labeled as a suggestion requiring an explicit choice. Also offer the most recent explicit grooming choice across tasks if distinct, labeled with its source task. Compare selection timestamps, ignoring task numbers, reviewer runs and incidental model mentions.
3. Allow free text for any other pair. With no reliable history, ask for free text alone. Wait for both values. Selecting a complete option supplies both. If only one is given, ask for the missing value. Never infer consent from a suggestion, silence or defaults.
4. Save the selection in the active task's [Grooming Review](references/grooming-review.md). Keep the original selection time on reuse. Preserve Planning Advisor and implementation reviewer choices independently. For historical tasks, keep the choice in conversation without editing the historical record.

### Discuss each batch

Apply [Discuss before every batch](../plan-task/references/advisor.md#discuss-before-every-batch) throughout grooming. Use the original plan, current evidence, applicable approvals, actual impact and unresolved differences as context. The grooming agent leads the discussion. Reading the shared procedure does not start a new plan.

- Before sharing questions, options or proposals in chat, a question tool or the task, consult the selected Advisor in a separate read-only session. Set and verify both model and reasoning effort. Include coverage gaps, ownership, product rules, architecture, data, construction order, splits and follow-ups.
- Check the Advisor's critique against the evidence, respond and obtain confirmation of the final batch. If recommendations differ, agree on a neutral question and present both views with benefits and drawbacks. Only the owner decides. Revisit new or materially changed proposals before sharing them.
- If either setting cannot be verified or agreement on the question fails, follow the shared retry and blocker rules. Never substitute settings, simulate agreement or mark a dependent plan Ready. Reuse settled approvals without manufacturing questions or a consultation that never ran.

## 1. Establish the planned baseline

Read the full task before editing it. Extract the original problem, Why now, confirmed desired behavior, inclusions/exclusions, assumptions accidentally present, acceptance criteria, Example, approvals, architecture/database choices, dependencies, and verification claims. Read previous grooming notes and unresolved or answered questions.

Record what was actually approved and where it is evidenced. Distinguish an implementation-time verification step explicitly deferred by an applicable approval from an essential decision the plan never resolved. Do not reopen settled decisions or block a valid plan solely because intentionally deferred release selection has not happened yet.

## 2. Analyze current product logic

Read affected current PRDs, product/technical decision registers, TDRs, architecture, database design, and relevant task dependencies. Follow superseded-decision links to the current authority instead of selecting the newest-looking paragraph.

Check whether the problem still exists, who or what is affected, current business rules and eligibility/lifecycle conditions, permissions, user-visible outcomes, scope boundaries, and why the task is still relevant. Compare the Example and acceptance criteria with those rules. State an unknown business need or priority as a question rather than inventing a new Why.

Do not treat code as the source of approval. If behavior differs from an approved rule, describe both, cite evidence, and establish whether it is a regression, an approved replacement, an incomplete change, or an unresolved proposal. Age alone does not make a task stale, and code drift does not automatically change product intent.

## 3. Analyze current implementation and impact

Inspect actual files and symbols, not just the filenames in the old How. Trace the relevant entry point through validation/authorization, application/domain logic, persistence/integrations, and callers or consumers as applicable. Check current contracts, schemas/migrations, dependency/lockfile constraints, tests, and task prerequisites when they affect this task.

For each proposed or stale step, identify its present target, the current behavior supported by source, and downstream impact. Cover affected backend/frontend consumers, request/response/error compatibility, business invariants, data and transaction/concurrency effects, and tests/docs that would need to change. Mark unrelated categories not applicable with a reason; do not invent endpoints, callers, tables, or infrastructure to fill a checklist.

Separate these evidence levels:

- Verified current source/configuration facts, with paths and symbols.
- Approved intended behavior, with decision references.
- Proposed changes awaiting decisions.
- Unverified runtime/data behavior and unavailable evidence.

If expected implementation cannot be found, describe the search and limitation and ask for its location when necessary. Do not claim logic is implemented elsewhere or absent everywhere. For a task explicitly creating a new component or initial scaffold, absent future files are expected; assess its existing boundaries and dependencies without treating that absence alone as stale or blocking.

Do not silently upgrade packages or select versions while grooming. If a release/compatibility claim materially affects the plan, check current pins and official sources under the project's policy; disclose unavailable verification. Planning remains distinct from installation or runtime proof.

## Revalidate the approved development workflow

Check Mini-library TD-061/TD-062 in `docs/tdrs/010-testing-strategy.md` and `docs/tdrs/005-clean-architecture-and-code-standards.md`. The owner approved standing behavioral TDD and task-specific construction order proposed in How. Reuse these approvals and exact applicable task sequences; do not reopen the TDD choice for every task. Identify stale whole-feature-then-tests steps, missing approval for consequential ordering, or an unjustified new exception. Distinguish legitimate generation/test enablement or protected Green refactoring from authored configuration/behavior that remains test-first. Keep checks as future implementation work; grooming does not execute the cycle. TD-063 separately approves execution states, independent review and automatic closure; grooming remains plan-only and cannot satisfy the implementation/review gates.

## 4. Compare, consult, and classify findings

Read [Grooming review format](references/grooming-review.md). Build a concise comparison for meaningful differences: original plan, current evidence, product/technical impact, and the required decision or correction. Cite exact sources, not just a freshness label.

- If the plan remains valid, explain why and avoid inventing changes. Reuse applicable approvals.
- If newer explicit approvals already settle a difference for this scope, cite and apply them without asking again. Otherwise show the drift and ask the user focused questions before selecting a new product rule, architectural/database approach, scope, or outcome.
- After Advisor discussion, ask the agreed questions in chat or an available question tool. Give feasible options and tradeoffs, labeling any joint recommendation. A file-only list, Advisor agreement, silence or an unsubmitted option cannot establish owner approval.
- Reuse existing Open Question IDs; allocate the next unused Q-number for new questions, including when older questions were answered. Keep answers traceable and do not overwrite unrelated questions.
- If current code or another task already covers the problem, first analyze coverage/gaps and establish the delta; reuse an explicit owner-reported issue under TD-063 and ask what should differ only when unresolved. Do not replan duplicate work, close a task as implemented, or create a new ID without that clarification.
- If multiple independent problems emerge, propose a split and dependencies, then use plan-task only after the user confirms the new scope. Do not absorb unrelated cleanup into the groomed task.

Report a grooming conclusion such as Current, Needs decisions, Already covered, or Unverifiable. These are review conclusions, not new task lifecycle statuses. Explain the concrete reason rather than treating the label as evidence.

## 5. Refine the original plan and synchronize approved changes

For an active planned task, update verified facts, broken references, meaningful review findings, and Open Questions in place within the authorized scope. Label the old unconfirmed approach as requiring review rather than silently replacing it with your preferred solution. A proposed alternative belongs in consultation notes until approved; it must not look like executable approved How steps.

When an essential scope/design decision, prerequisite, or required evidence remains unresolved, report that the active plan is not implementation-ready and document exactly what blocks it, preserving settled decisions. Apply TD-063 to record an actual essential blocker in task/index; restore initial Ready only when the plan is eligible, or preserve the started task's execution context for revalidation by implement-task. Do not silently resolve the missing decision. An explicit runtime-evidence limitation need not block an otherwise settled plan under plan-task.

For Completed, archived or superseded historical tasks, preserve the recorded outcome. A later problem reported by the owner follows TD-063 through plan-task and then implement-task when the new linked task is Ready; reuse an already-confirmed delta and consult only on missing facts/choices. Grooming must not reopen history, allocate a replacement itself, or declare implementation complete.

After the user approves a changed decision, update all affected current PRDs/TDRs, decision registers, indexes, and architecture/database documents in the same pass under plan-task's synchronization rules. Preserve superseded history, dates, and links. An observed source change alone does not authorize a new decision. If documents are already synchronized, record what was checked and why no update was necessary.

Update What, Why, How, the grounded Example, acceptance criteria, dependencies, Decisions, and questions to the same settled intent. Keep implementation work as future work. Flag affected related plans for review without silently replanning them. Maintain the single root task index with the same ID, correct owner-relative link, actual status, preserved `Delivery` state (TD-073), and one-line problem description.

Keep `Depends on` aligned with the verified direct dependencies and `Blocked by` aligned with the actual reasons. Mark an unstarted plan `Blocked by: Dependencies` only if its sole remaining need is delivery and Open Questions contains exactly `None — all planning decisions resolved.`. Record mixed blockers explicitly. When clear, retain the IDs and set `Blocked by: —`. Preserve implementation history and the approved readiness branch.

Record a concise Grooming Review in the active task using the bundled format, with the actual review date in the known user's timezone, Advisor selection and consultation outcomes, evidence, impact, decisions/questions, and readiness reason. This review date does not replace Created. Preserve useful prior review/decision history; do not duplicate an identical review on repeated checks or create meaningless rewrites when nothing changed.

## 6. Verify and hand back

- Confirm original ID and Created date are unchanged, task placement is valid, no unrequested task IDs were allocated, and the root index agrees with the task.
- Recheck current PRD/TDR authority, existing-code references, dependencies, affected contracts/data/tests/docs, and any approved synchronization. Confirm source/schema files were not modified and claimed checks actually ran.
- Keep the Example grounded: current observations versus Unknown, approved outcome versus Pending Qn, and applicable preconditions. Do not invent a complete solution story for a Blocked plan.
- Conclude that a plan meets readiness criteria only after essential questions, architecture/database decisions, and required documentation synchronization are resolved. Apply the owner-approved TD-063 lifecycle, keeping grooming readiness distinct from actual implementation and independent-review evidence. Current source can legitimately implement the previous behavior when the task plans an approved change; record that distinction.
- Summarize the task reviewed, evidence and limits, product/technical differences, current code impact, actual documentation edits, readiness conclusion, and any questions still requiring user input. Do not claim the task is implemented, the skill is account-installed, or a picker refreshed without verification.

## Approval scope during workflow review

The owner approved standing behavioral TDD (TD-061), task-specific construction order in How (TD-062), and execution states/independent review/automatic completion (TD-063) on 2026-11-30, and extended TD-063 with task Git branching (`<type>/Txxx-<slug>`), unmerged-task guardrails, separate `Delivery` tracking (`—` / `PR Open` / `Merged`), and dedicated `submit-task` PR delivery (TD-073) on 2026-12-04. Ready is required for initial entry; started work resumes with recorded entry evidence and revalidation. Only the implementation/review workflow may automatically close after actual independent review and all required gates pass, without final owner acceptance; grooming itself cannot satisfy these gates or submit PRs. Later reported issues start a new linked plan-task/Ready implement-task cycle while completed history remains intact. Independent continuation during unresolved drift is still under consultation; do not infer that separate authority from these approvals.
