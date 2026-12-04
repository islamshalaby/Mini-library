# Pull Request Description Template (`submit-task`)

Use this structure when opening a PR via `submit-task` under TD-073. Ground every line in verified task records, Git diffs, and actual executed checks/reviews. Remove template guidance before creating the PR.

````markdown
## Task

- **ID:** `Txxx` — [`<task title>`](https://github.com/<owner>/<repo>/blob/<head-branch>/docs/Engineering/Tasks/<backend|frontend>/Txxx-short-title.md)
- **Original base branch (provenance):** `<Base branch>`
- **Approved target branch:** `<Target branch>` *(if stacked on a non-`main` branch, add: `— stacked on <Target branch>`; if retargeted from `<Base branch>`, note the retargeting explicitly)*
- **Task branch:** `<type>/Txxx-<slug>`

## Summary (What & Why)

<Concise summary of the approved problem, delivered behavior, and why this change was made.>

## Before / After

- **Before:** <Verified behavior, structure, or workflow before this task's changes relative to `<Target branch>`. Exclude inherited predecessor work on stacked PRs.>
- **After:** <Delivered behavior, structure, or workflow introduced by this task. Explicitly state when existing behavior is intentionally unchanged (e.g., behavior-preserving refactor).>

## Change Diagram

<!-- Include a small fenced Mermaid diagram with clear Before/After labels for material architecture, request/data flow, state-transition, or multi-component wiring changes. Optional for simpler changes when helpful. Remove this entire section when a diagram adds no explanatory value (e.g., routine copy/metadata edits). Every node and arrow must match verified files/symbols/rules; distinguish documented policy from implemented automation and never depict planned work as delivered. -->

```mermaid
flowchart LR
  Before["Before: <verified state/component>"] --> After["After: <delivered state/component>"]
```

## Key Changes

- <Material changed path/symbol and concise description of what changed.>

## Applied Decisions

- <List governing `TD-xxx` / `PD-xxx` decision references from the task, or `None beyond existing project baseline`.>

## Verification & Independent Review

- **Checks run:**
  - `<exact command>` — `<actual observed result>`
- **Independent review:** <Concise summary of the actual separate reviewer outcome and any resolved findings under TD-063.>
- **Documentation synchronized/checked:** <Updated or verified docs.>

## Non-blocking Observations, Deferred Decisions & Follow-ups

- <List every non-blocking review observation, intentionally deferred decision, documented limit, or follow-up item recorded in the task. Write `None` if there are none. Never submit a task with unresolved essential/blocking Open Questions.>
````
