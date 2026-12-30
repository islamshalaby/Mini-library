---
name: submit-task
description: >-
  Commit, push, and open a Pull Request for a specifically selected Completed
  Mini-library task on its isolated task branch against its approved target
  branch under TD-073. Use only when the owner explicitly asks to submit,
  commit, push, open a PR, or reconcile delivery metadata for a Completed task
  after implement-task finishes. Validates Completed status and zero unresolved
  essential blockers/open questions, treats GitHub as authoritative for PR state
  (reconciling retries without duplicate PRs and never overwriting Merged with
  PR Open), inspects staged/unstaged/untracked/full-diff/per-commit patches for
  scope and secrets, pushes verified task commits (multiple commits permitted;
  never rewrites pushed history), creates a Draft PR, records Delivery PR Open
  in both task and index plus real PR #N/URL in the task file in a bookkeeping
  commit and pushes it, then marks the PR Ready. Newly authored work and
  bookkeeping commits carry concise Before:/After: bodies; PR descriptions carry
  aggregate Before/After, verification/review evidence, applied decisions,
  non-blocking observations/deferred items, and a grounded Mermaid diagram when
  materially helpful. Never auto-merges PRs or force-pushes.
---

# Submit Task

Deliver or reconcile one verified `Completed` task by pushing its isolated task branch, opening a Draft Pull Request against its approved target branch, recording the real PR `#N`/URL as `Delivery: PR Open`, and marking the PR Ready for review under [TD-073](../../docs/tdrs/021-task-lifecycle-and-completion.md#task-git-branching-delivery-tracking-submit-task-and-merge-automation--td-073).

## Boundaries and companion workflow

- Read applicable `AGENTS.md` instructions first. Identify the specifically selected task by ID or path. If unspecified or ambiguous, inspect `docs/Engineering/Tasks/README.md`, list `Completed` tasks that still need submission or delivery reconciliation, and ask; do not guess or submit the first task automatically.
- Creating this skill never authorizes submitting any real task. When explicitly invoked by the owner for a selected task, that instruction authorizes scoped commits, pushes, PR creation, PR-ready transition, and delivery-metadata reconciliation for that task only.
- Preserve task ID, ownership/path, `Created` date, `Status: Completed`, original `Base branch` provenance, and recorded implementation/review history. Never silently modify implemented application behavior during submission; any substantive code, test, or requirement change requires returning through `implement-task` / `plan-task` with fresh verification and independent review under TD-063.
- Write task/index delivery updates, commit messages, and PR descriptions in English; discuss questions or blockers in the user's preferred language.
- Never commit directly to `main`, auto-merge PRs, force-push, rewrite pushed history, push unrelated branches, deploy, or run production/database commands without separate explicit owner authorization.

## 1. Enforce Completed eligibility and zero essential blockers

Read the complete task file and its exact row in `docs/Engineering/Tasks/README.md`.

- Require `Status: Completed` in **both** the task file and `docs/Engineering/Tasks/README.md`, backed by recorded passing verification checks and actual independent review under TD-063. Refuse submission for `Ready`, `In Progress`, `Blocked`, `In Review`, cancelled, or superseded tasks, or if task and index disagree.
- Inspect `Open Questions` and `Implementation Record` (`Blockers`): **refuse submission** if any essential/blocking open question or blocker remains unresolved. Distinguish blocking questions from permissible non-blocking review observations, intentionally deferred decisions, or documented limits.
- Do **not** blindly refuse re-entry solely because `Delivery` is already `PR Open` (for example, if a previous push or bookkeeping step lagged): check authoritative GitHub state first in Step 2 and reconcile without duplicating PRs. If the PR is already `Merged` on GitHub and both task and index already record `Delivery: Merged`, stop and report the verified merged state.

## 2. Verify Git branch, target base, full diff/secrets, and authoritative GitHub state

Before changing any file or creating any commit:

1. **Task branch match:** Run `git branch --show-current` and verify it matches the task's recorded `Branch` (`<type>/Txxx-<slug>`). Refuse to submit if checked out on `main`, detached `HEAD`, or a different branch; report the mismatch and ask the owner.
2. **Refresh remote state and verify target base:**
   - Verify remote configuration (`git remote -v`) and PR CLI readiness (`gh auth status`) first. If `gh` is unavailable or unauthenticated, stop and report the exact blocker.
   - Fetch current remote refs without mutating the working tree (`git fetch origin --prune`) so comparisons use current remote state.
   - Read the recorded `Base branch` (and `Target branch` if previously retargeted) from the task file. Verify `origin/<target>` exists on the remote.
   - If the target is a stacked task branch that has not been pushed to `origin` yet, or was already merged and deleted on `origin`, pause and consult the owner on whether to push the base branch first or explicitly approve retargeting (preserving original `Base branch` provenance separately from the new `Target branch`).
   - If this PR is stacked on an open parent PR whose child task merged earlier, remind the owner to ensure any pending child merge-automation bookkeeping finishes before merging the parent PR.
3. **Classify local and remote submission state before touching files:**
   - Query GitHub across **all** PR states (`gh pr list --state all --head <Branch> --json number,url,state,isDraft,baseRefName,headRefName,title,mergedAt,mergeCommit`) filtered by repository, head branch, target base, and task identity (`Txxx`).
   - Distinguish:
     - **Already `MERGED` on GitHub:** Never open a new PR and never overwrite `Merged` with `PR Open`. Reconcile local/target records or report the verified merged PR (including merge SHA/time).
     - **Already `OPEN` on GitHub (matching head + target base + task):** Reuse this PR without creating a duplicate. Reconcile any unpushed work or missing `Delivery: PR Open` bookkeeping and mark Draft → Ready once complete.
     - **`CLOSED` (unmerged) on GitHub:** Report the prior closed-unmerged PR clearly and confirm with the owner before opening a fresh PR for the same branch.
     - **No matching PR yet:** Proceed with normal submission.
   - Classify local Git state explicitly: (a) uncommitted changes only, (b) pre-existing unpushed task commits (plus optional uncommitted work), or (c) already-pushed commits awaiting PR creation or bookkeeping push.
4. **Full scope and secret inspection (mandatory before any commit or push):**
   - Inspect **all four** surfaces:
     1. Staged changes: `git diff --cached`
     2. Unstaged working-tree changes: `git diff`
     3. Untracked file contents (never only filenames)
     4. Complete outgoing PR diff (`git diff origin/<Target>...HEAD`) **and** every individual outgoing commit patch (`git log -p origin/<Target>..HEAD`) — a secret added in an earlier commit and deleted in a later commit still remains in published history.
   - Confirm every outgoing file and commit belongs to the selected task (no stray debug artifacts, secrets, `.env` files, or unrelated edits) and that verification/independent review in the task record covers the current code. Refuse to stage/push unrelated or unverified changes; consult the owner.
   - Confirm there are actual changes to submit relative to `origin/<Target>`.

## 3. Multi-commit push, Draft PR, post-creation bookkeeping, and Ready transition (TD-073)

Read [PR description template](references/pr-template.md) before authoring commits or drafting the PR body.

### Commit message and `Before:` / `After:` rule

- **Newly authored work commits:** Use a Conventional Commit subject plus a concise plain-text `Before:` / `After:` body (1–2 concrete sentences each, grounded in the actual diff; for behavior-preserving refactors explicitly note behavior is unchanged):
  ```text
  <type>(<scope>): Txxx <concise summary>

  Before: <verified behavior or structure before this commit>
  After: <behavior or structure introduced by this commit>
  ```
- **Newly authored delivery-bookkeeping commits:** Use the same short format describing **metadata changes only** (never new application behavior), generated from the actual previous values:
  ```text
  chore(tasks): record PR #N for Txxx

  Before: Task and index recorded Delivery as — with no PR reference.
  After: Task and index record Delivery: PR Open; the task records PR #N, its URL, and target <Target branch>.
  ```
- **Pre-existing commits:** Preserve verified existing commits (including unpushed ones) without mandatory squashing or rewording; never create empty commits solely to add prose, and never rewrite pushed history. Guarantee aggregate `Before / After` in every PR description regardless of older commit formatting.

### Execution sequence

1. **Commit uncommitted task work (only if present):**
   - Stage only the verified task files and create a work commit with the `Before:` / `After:` body above. Skip if working tree is already clean with verified task commit(s).
2. **Push task commits:**
   - Run `git push -u origin <Branch>`.
   - If push fails: preserve the local commit (no automatic reset), report the exact error, and stop so the push can be retried after fixing the cause.
3. **Create (or reuse) the Draft Pull Request:**
   - Re-check GitHub PR state if retrying after an earlier timeout/error so a PR created before the timeout is discovered and reused instead of duplicated.
   - If no open PR exists, create the PR as a **Draft** targeting the approved target branch (`gh pr create --draft --base <Target branch> --head <Branch> --title "<type>(<scope>): Txxx <concise summary>" --body-file <temp-body>`).
   - Ensure the PR description follows [PR description template](references/pr-template.md):
     - Task ID and explicit repository blob link.
     - Concise `What` / `Why` summary.
     - Aggregate **Before / After** relative to `<Target branch>` (excluding inherited predecessor work on stacked PRs).
     - **Change Diagram** (small fenced **Mermaid** diagram with clear Before/After labels): required for material architecture, request/data flow, state-transition, or multi-component wiring changes; optional when helpful for simpler changes; omit when it adds no explanatory value. Every node and arrow must match verified code, config, or workflow rules — never depict planned work as delivered. Keep commit messages plain text.
     - `Base branch` provenance (and `Target branch` if retargeted), `Applied Decisions`, `Verification & Independent Review` evidence, and `Non-blocking Observations, Deferred Decisions & Follow-ups` (`None` if none).
4. **Record `Delivery: PR Open` and real PR `#N`/URL after PR creation:**
   - Re-read the PR state from GitHub right before writing bookkeeping so an already-merged or closed PR is never overwritten with `PR Open`.
   - Update both the task file (`Delivery: PR Open`, `PR: #<N> (<url>)`, plus `Target branch` if different from original `Base branch`, and a concise note in `Implementation Record`) and its row in `docs/Engineering/Tasks/README.md` (`Delivery` column → `PR Open`). Preserve `Status: Completed`, `Created`, `Base branch`, `Branch`, and all historical records.
   - Stage only the task file and `docs/Engineering/Tasks/README.md`, create the bookkeeping commit (`chore(tasks): record PR #N for Txxx` with truthful `Before:` / `After:` metadata body), and push (`git push origin <Branch>`).
   - If the bookkeeping commit or its push fails: **do not** alter `Status: Completed` and **do not** invent a rollback of the real PR. Preserve the true `PR Open` state (since the PR exists on GitHub), report the real PR URL and exact pending local/remote bookkeeping state, and retry only the unfinished step without duplicating commits or PRs.
5. **Final check and mark Ready for review:**
   - Recheck the final submitted PR diff, PR description, and Mermaid diagram (if included) against actual delivered evidence.
   - Mark the Draft PR Ready (`gh pr ready <N>`).

### Authoritative failure & retry table

| Failure point | Required outcome and retry |
| --- | --- |
| Work commit succeeds; push fails | Preserve the commit (no auto-reset). Diagnose and retry `git push` only. |
| Push succeeds; `gh pr create` errors/times out | Query `gh pr list --state all` before retrying; reuse if created, else retry PR creation only. |
| PR exists; bookkeeping commit fails | Report real PR URL and pending bookkeeping; retry bookkeeping only. |
| Bookkeeping commit succeeds; push fails | Preserve `Delivery: PR Open` (it is true); report remote lag and retry `git push` without creating another commit. |
| Matching PR already exists on GitHub | Reuse it; reconcile missing bookkeeping and Draft → Ready without creating a duplicate. |
| PR merged/closed during submission | Re-read GitHub state; never overwrite `Merged` with `PR Open`. |

## 4. Report truthful delivery outcome

Conclude with:

- Task ID and title
- `Branch` → `Target branch` (and original `Base branch` provenance if retargeted or stacked)
- Work commit SHA(s) and bookkeeping commit SHA
- Remote push confirmation
- Pull Request number, URL, and verified Ready state
- Resulting task/index `Status` (`Completed`) and `Delivery` (`PR Open`)
- Summary of `Before / After`, whether a Mermaid diagram was included (or why omitted), and any non-blocking observations / deferred decisions included in the PR description (`None` if none)

Note that `.github/workflows/mark-task-merged.yml` reconciles `Delivery` to `Merged` automatically when a same-repo PR merges into its approved target branch (with manual `workflow_dispatch` fallback for missed events or failed runs). Never claim a PR is merged, CI passed, or deployment occurred without verified evidence.

Under [TD-073 automatic readiness](../../docs/tdrs/021-task-lifecycle-and-completion.md#automatic-readiness-after-dependency-delivery) (2026-12-30), preserve dependency metadata throughout submission and check that no active blocker remains. A Draft becoming ready for review does not release dependents. After a verified merge, the workflow updates eligible unstarted dependents and their index rows in the same commit. When reconciling a missed update, check both delivery and dependent readiness on the approved target. The workflow accepts a replay of the merged PR number even if delivery already says Merged. No grooming is required for a delivery-only transition.

## Approval scope

The owner approved TD-073 on 2026-12-04 (refined with high-effort Astra 6 review), extending TD-063 with task Git branching (`<type>/Txxx-<slug>`), remote-aware unmerged-task guardrails in `implement-task`, separate `Delivery` tracking (`—` / `PR Open` / `Merged` on approved target `base.ref`) in both task files and index, this multi-commit Draft → Ready `submit-task` skill (`Before:`/`After:` commits & PRs + grounded Mermaid diagrams), and same-repo GitHub Actions merge automation. `submit-task` never auto-merges PRs, force-pushes, or bypasses TD-063 completion gates.
