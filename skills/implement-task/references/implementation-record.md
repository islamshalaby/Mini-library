# Implementation Record and Consultation

Append or update `## Implementation Record` in the original selected task. Keep What, Why, How as the first three content sections. Preserve Created and decision history; create no additional task or index. Keep useful execution history without duplicating identical notes.

Use only supported fields and remove template guidance:

```markdown
## Implementation Record

- Updated: <actual YYYY-MM-DD in the user's known timezone>.
- Entry readiness: <initial task/index Ready evidence, approvals/dependencies, or recorded entry plus current resumption validation>.
- Reviewer selection: <UTC timestamp, owner-selected model ID and reasoning effort, provider if known>.
- Git / Delivery: <`Base branch` (original provenance), `Branch` (`<type>/Txxx-<slug>`), `Delivery` (`—` during implementation/local completion; `PR Open` + `PR` `#N`/URL and optional retargeted `Target branch` once submitted via `submit-task`; `Merged` + `Merged commit`/`Merged at` once integrated into approved target), and any TD-073 unmerged-task, remote-limit, or non-default-base consultation outcome>.
- Progress: <delivered scope and remaining work, separate from lifecycle status>.
- Changed paths: <portable relative links and relevant symbols>.
- Acceptance evidence: <criterion → delivered behavior → command/result or other evidence>.
- Development method: <TD-061 meaningful Red/Green results, protected Green coverage/refactoring, or bounded bootstrap/exploration scope and exit evidence; TD-062 approved construction order>.
- Validation/reviews: <exact commands/results and unavailable checks>.
  - Independent review: <UTC timestamp, verified model ID, reasoning effort and provider, reviewed changes, outcome/findings and evidence for this round>.
- Documentation: <actual approved updates, or reviewed sources and why no updates are required>.
- Blockers: <actual unresolved items and Qn references, or None when verified>.
- Result: <task/index status and concrete reason>.
```

## Reviewer history

Keep the owner's selection and each actual review as separate entries in this task. Append replacements and re-reviews in order, preserving earlier evidence. Use ISO 8601 UTC timestamps for ordering across tasks. Record a selection when work starts and an independent review only when it actually runs.

Use the single task index and inspect other backend and frontend Implementation Records. Include accessible task branches and linked worktrees when their records are newer or absent from the current checkout. Ignore planning and grooming reviews, task numbers, file modification times and PR bookkeeping when determining recency.

- **Last actual reviewer** — Compare actual review times across tasks. For older records, accept explicit implementation review evidence such as a dated review round or a review tied to a dated completion. If the evidence cannot establish a single latest model and effort, disclose the uncertainty and offer the supported candidates. Label missing historical effort as unknown and ask for it if the owner chooses that model.
- **Latest selection** — Check the most recent owner selection across tasks. Include it separately only if the selected pair has yet to review that task since selection and differs from the last actual review in model or effort. A newer selection supersedes older choices. If there is only a pending selection, label it as such.

For example, offer “A · medium — راجع تنفيذ T004” and “A · high — اتختار لـ T006 ولسه ما راجعهاش” plus free text. If both use A at medium effort, offer that pair once.

## Consultation

For a material issue or drift, establish and present:

1. Task requirement and its approval/source.
2. Current source/document evidence, symbols, and decision references.
3. Impact on behavior, architecture, data, consumers, or verification.
4. The exact unresolved decision, feasible options/tradeoffs, and optional labeled recommendation.
5. Paused work, partial edits, and whether the owner has authorized any independent continuation; do not assume the pending continuation policy.

Ask the actual question in chat or a question tool. Record essential questions under the original Open Questions with the next unused Q-number; preserve answered IDs/answers. Record actual blockers in task/index under TD-063. After resolution, record the answer/source, synchronize approved changes, revalidate eligibility/progress and resume the appropriate phase without duplicate lifecycle permission. Do not insert unapproved alternatives as executable How steps.

Use relative Markdown links resolved from the task, with line numbers/symbols in labels/prose rather than `:line` in targets. A proposed command is not an executed pass.

Examples:

- Task/index disagreement: inspect and report both; ask about the intended state rather than picking Ready.
- An approved change to the current loan boundary: expected work. A newly approved conflicting product limit: material planning conflict requiring resolution.
- An absent new module: expected for a creation task. A missing delivered prerequisite: investigate and consult rather than implicitly implementing it.
- A migration file: record artifact creation separately from applying it; do not claim the database changed.
- A failing required test: fix a clear in-scope defect. Unresolved intended behavior or unavailable required environment: expose the blocker and keep completion pending.

TD-063 authorizes automatic Completed in task/index after criteria, required checks, documentation and independent review using the selected model and effort all pass. No final owner approval is required. Failed/skipped/unavailable required gates block completion. Later issues follow a new linked plan-task/Ready implement-task cycle while the old Completed record remains intact.

At closure, distinguish original planning/Ready-entry history from the actual delivered state. Recording a genuine passing review and applying the approved Completed bookkeeping does not require an endless additional review; substantive later changes still require appropriate verification/re-review.
