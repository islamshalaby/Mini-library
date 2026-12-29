# Grooming Review Format

Use this inside the existing active task after its planning sections. Keep the original What, Why, How content order and Created metadata. This is a review record, not a replacement task or a new index.

Adapt the amount of detail to actual impact. Remove placeholders and unused rows. Preserve earlier material decision history instead of rewriting it as though the new plan had always applied.

Use real relative file links in the task. For example, write a source citation as `[predicate, line 1](../../../../src/circulation/eligibility.ts)` or cite the symbol beside the link. Do not append `:1` to that relative URL. Check actual paths and any anchors after writing.

```markdown
## Grooming Review

Reviewed: <YYYY-MM-DD in the known user's timezone>
Conclusion: <Current | Needs decisions | Already covered | Unverifiable>

### Grooming Advisor

- Selection: <original ISO 8601 UTC timestamp, owner-selected model ID and reasoning effort, provider if known>.
- Consultation: <verified model and effort for each batch, topics or Qn references, agreed recommendation or differing views, any blocker>.

### Evidence and baseline

<Task's original approved problem/approach, current authorities, inspected source symbols/contracts/tests and dependencies. State what could not be inspected or executed.>

### Product and technical differences

| Finding | Original plan | Current evidence | Impact | Decision or correction |
| --- | --- | --- | --- | --- |
| <meaningful difference> | <old rule/path/claim> | <actual source/decision reference> | <affected behavior or technical consequence> | <approved correction or Pending Qn> |

### Current codebase impact

<Actual affected entry points, logic, callers/consumers, compatibility, data/invariants, tests and documents. Distinguish source facts from unverified runtime behavior. For an intentional new component, describe current boundaries and planned future targets without pretending those files exist.>

### Decisions and questions

<Link to the task's Decisions and Open Questions. Record what the user approved, what an existing applicable approval already resolves, and actual questions asked. A proposed alternative remains labeled unapproved.>

### Documentation synchronization

<Actual affected PRD/TDR/register/current-design edits after approval, or reviewed sources and why no edit is needed. Record any blocking synchronization issue. Do not claim code was changed.>

### Readiness

<Initial Ready/Blocked state or recorded started In Progress/In Review context, alongside factual readiness, dependencies and essential questions. Apply TD-063 without declaring implementation/review complete from grooming; preserve completed history.>
```

Keep the Grooming Advisor selection distinct from actual consultations and owner decisions. Preserve dated changes of selection. Summarize each batch without copying the dialogue. If no questions or proposals required discussion, say so without claiming a run. Never overwrite the Planning Advisor or Implementation Record.

For a current plan with no drift, a short paragraph under Grooming Review can replace the table if it still records evidence, code impact, limitations, and readiness. Keep the Grooming Advisor record. For a historical completed task, preserve its history. Under TD-063, a later owner-reported issue follows a new linked plan-task/Ready implement-task cycle; reuse a confirmed reported delta and ask only for actual missing decisions.

Examples of useful questions:

- The task requires one rule, while code implements another without a recorded replacement approval. Which behavior is intended for this scope, and is the code change a regression or an intended decision?
- The planned service no longer exists; the current replacement has different consumers or data boundaries. Which technical approach should the revised task follow?
- Current implementation appears to cover the original outcome. What remaining problem or changed behavior should this task address?

These are patterns, not questions to ask mechanically. Investigate and cite the actual difference first; reuse decisions already settled by the user.
