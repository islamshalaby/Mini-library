# T011 — Upgrade the shared Node runtime to the latest stable release

Created: 2026-12-29
Status: Completed
Delivery: Merged
Base branch: main
Branch: chore/T011-node-runtime-upgrade
Target branch: main
PR: #6 (https://github.com/islamshalaby/Mini-library/pull/6)
Merged commit: b0d240a630d144bff6af4f18b0cce8cc5cb02fea
Merged at: 2026-12-30T05:49:25Z

## What

### Problem

The workspace pins Node 26.13.1 in [.nvmrc](../../../../.nvmrc) and the [root manifest](../../../../package.json). Node 26.15.0 later fixed several vulnerabilities rated High, including in TLS and HTTP/2. The pinned release predates these fixes, and it is no longer the latest stable release that TD-040 asks for. Whether this application is exposed to a particular vulnerability has not been assessed.

### Current and desired behavior

Current: the workspace pins Node 26.13.1. The [backend setup record](../../setup/backend-scaffold.md) shows it as the latest release on 2026-11-30, and every recorded check used it. A shell uses the pin only after `nvm use`; on 2026-12-29 the planning shell reported v20.20.2.

Desired: the whole workspace uses the latest stable supported release, which was 26.15.1 LTS on 2026-12-29. The backend behaves exactly as before.

### Example

- Starting state: `.nvmrc` and `engines.node` both say `26.13.1`.
- Action: run `nvm use` in the repository after this task.
- Current behavior: Node 26.13.1 is selected, without the 26.15.0 security fixes.
- Approved desired outcome: the selected release is active, 26.15.1 if it is still the latest, and every backend check passes as it did before.
- Sources: [TDR-015](../../../tdrs/015-node-runtime-version.md#approved-upgrade-2026-12-29), [26.15.0 release notes](https://nodejs.org/en/blog/release/v26.15.0), [release list](https://nodejs.org/dist/index.json).

### Scope

- Included: the two runtime pins, compatibility review of installed packages, full backend verification on the new release, and the current instructions that name the version.
- Excluded: upgrades of pnpm or any package; application code; the Node 22 used by [mark-task-merged.yml](../../../../.github/workflows/mark-task-merged.yml), which is a separate automation runtime; deployment images; versions quoted in Completed tasks or dated evidence.

## Why

TD-040 asks for the latest stable release with its security patches, and the pin is now two releases behind a security release. The owner chose to upgrade now, before the frontend adds a second program on the same runtime (owner answer, 2026-12-29 conversation).

## How

### Architecture consultation

No architecture change. Node stays the approved runtime (TD-002) and one version serves the whole workspace (TDR-015). The upgrade stays within major version 26, which is Active LTS.

### Database impact

Classification: None.

No schema, data, migration or query changes. The end-to-end checks use only the isolated `postgres-test` service, which keeps no data.

### Technical steps

The owner approved this order on 2026-12-29 (TD-062). A baseline comes first, so a later failure can be traced to the runtime.

1. Recheck the official release list and select the latest stable supported release. If the latest stable release is not LTS on that day, stop and ask the owner, as TDR-015 requires.
2. Activate 26.13.1 with `nvm use` and confirm it with `node --version`. Run every command under Verification and record the results as the baseline.
3. Check the `engines` of the installed packages against the selected release. Check that `@types/node` 26.6.11 still fits; do not upgrade it here. An incompatibility blocks the task until the owner decides.
4. Install the selected release with nvm, and pnpm 12.23.0 under it, because global packages belong to one Node version.
5. Run a consistency check that compares `.nvmrc`, `engines.node` and `process.version` with the selected release. It must fail before the change. Update both pins, then run it again.
6. Run `pnpm install --frozen-lockfile`. [pnpm-lock.yaml](../../../../pnpm-lock.yaml) must not change.
7. Repeat every check on the new release, including a real start of the built backend.
8. Update the current instructions in the [root README](../../../../README.md), the [backend README](../../../../apps/backend/README.md) and the setup record, and add the delivered version to TDR-015. Keep dated evidence unchanged.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [TDR-015](../../../tdrs/015-node-runtime-version.md) | TD-040 | Updated: approved upgrade and release evidence, 2026-12-29 |
| [Technical register](../../../tdrs/decisions.md) | TD-040 | Updated: refinement and history entry |
| [Engineering index](../../README.md) | TD-074 order | Updated: this task precedes the frontend tasks |
| PRDs and their register | None | No updates required: no product rule changes |
| Root README, backend README, setup record | Version text | Not changed in planning: they describe the installed version, which changes with step 8 |

### Verification

Run `docker compose up -d --wait postgres-test` first. Then run these before and after the change:

- `pnpm lint`
- `pnpm format:check`
- `pnpm backend:typecheck`
- `pnpm backend:build`
- `pnpm backend:test`
- `pnpm backend:test:e2e`

The consistency check in step 5 is the failing evidence for the pin change under TD-061. The application behavior already works, so do not invent a failing application test. These are planned commands, not executed results.

## Acceptance Criteria

- `.nvmrc`, `engines.node` and the running Node agree on the selected release, and it is the latest stable supported release on the day of the change.
- `pnpm install --frozen-lockfile` succeeds on the new release and leaves the lockfile unchanged.
- Every command under Verification passes on the new release, with the same test counts as the baseline.
- The built backend starts and answers `/health/live` and `/health/ready` with 200.
- Current instructions name the new version, and dated evidence still names the old one.

## Sources and Related Tasks

- [TDR-015](../../../tdrs/015-node-runtime-version.md): runtime policy and approval.
- [TDR-019](../../../tdrs/019-dependency-version-policy.md): how to review upgrades.
- [T001](T001-backend-workspace-scaffold.md): pinned 26.13.1 when it was the latest release. This task changes the version, not T001's result. No other task covers a runtime upgrade.
- Next: [T012](../frontend/T012-frontend-scaffold.md) waits for this task.
- Dependencies: none. T001–T010 are merged.

## Planning Advisor

- Selection: 2026-12-29T08:54:03Z, `gpt-6.3-astra` with high reasoning effort, through the OpenAI Codex CLI.
- Consultation: model, effort and read-only access were verified in the session record for every round on 2026-12-29. The Advisor raised the runtime gap and recommended a separate upgrade first. Joint recommendation, accepted by the owner. It also corrected the order (baseline first), the handling of `@types/node` and the exclusion of the workflow runtime. It also reviewed the saved file; its corrections are applied: the wording of the current runtime state and of the vulnerability impact.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Timing | Upgrade before the frontend, in its own backend task | owner answer, 2026-12-29 conversation; TD-040 |
| Version | Latest stable supported release on the day, 26.15.1 LTS when reviewed | owner answer, 2026-12-29 conversation; TD-040 |
| Order | Baseline, change, repeat checks, documentation | owner approval of the plan, 2026-12-29 conversation; TD-062 |

## Open Questions

None — all planning decisions resolved.

## Implementation Record

- Updated: 2026-12-29.
- Entry readiness: task file and index showed `Status: Ready`, `Delivery: —` at entry, with no open question and no dependency. The sections above describe the plan and its pre-implementation baseline.
- Reviewer selection: 2026-12-29T10:00:09Z, `claude-opus-5-6` with high reasoning effort, Anthropic (owner answer, 2026-12-29 conversation).
- Git / Delivery: `Base branch`: `main` (`dfb5487`); `Branch`: `chore/T011-node-runtime-upgrade`; `Delivery`: `—`. TD-073 guardrails passed before branching: `git status --porcelain` empty, `git ls-remote --heads origin` showed `origin/main` equal to `HEAD`, and `git branch -a --no-merged HEAD` was empty. No fetch was run.
- Progress: technical steps 1–8 delivered and reviewed; nothing remains in the task's scope.
- Changed paths:
  - Pins: [.nvmrc](../../../../.nvmrc), [root manifest](../../../../package.json) (`engines.node`).
  - Instructions: [root README](../../../../README.md), [backend README](../../../../apps/backend/README.md), [setup record](../../setup/backend-scaffold.md#node-runtime-upgrade--t011).
  - Decisions and indexes: [TDR-015](../../../tdrs/015-node-runtime-version.md), [technical register](../../../tdrs/decisions.md) (TD-040), [TDR index](../../../tdrs/README.md), [Engineering index](../../README.md), [task index](../README.md).
- Acceptance evidence:
  - Pins and running Node agree on 26.15.1: the consistency check passed after `nvm use`. 26.15.1 (2026-12-17, LTS) was the newest non-prerelease entry in the official release list on 2026-12-29.
  - Frozen install: `pnpm install --frozen-lockfile --store-dir node_modules/.pnpm-store` exited 0, and again from an empty `node_modules` in a temporary copy of the manifests and lockfile. `pnpm-lock.yaml` kept SHA-256 `3f64d099…842853ea6`. `--store-dir` keeps pnpm on the store the existing `node_modules` is linked from.
  - Same results as the baseline: see Validation.
  - Built backend: `node dist/main.js` on 26.15.1 (confirmed from the process executable) against `postgres-test` answered `/health/live` and `/health/ready` with 200 and ended on `SIGTERM` with status 143. The same start on 26.13.1 gave the same answers, status and log, apart from timestamps, process IDs, request IDs, client ports and response times.
  - Current instructions name 26.15.1; dated evidence still names 26.13.1. Review round 1 found one missed instruction, the T003 command block of the setup record; it now uses `nvm use`.
- Development method: TD-062 approved order. TD-061 evidence for the pin change is a one-off consistency check comparing `.nvmrc`, `engines.node` and `process.version` with 26.15.1. Red on 26.15.1 before the change: the two pins read 26.13.1 and the assertion failed. Green after it. The check was not added to the repository. No application test was added or changed.
- Validation/reviews: from the repository root on 2026-12-29, `docker compose up -d --wait postgres-test`, then `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test` and `pnpm backend:test:e2e`. All exit 0 on 26.13.1 (baseline) and on 26.15.1, each time with 359 unit tests (17 files) and 217 end-to-end tests (13 files).
  - Compatibility review: all 616 installed packages were read; none of the 368 `engines.node` ranges excludes 26.15.1, and `pnpm peers check` found no issue. `@types/node` 26.6.11 stays (26.6.12 exists; upgrading it is out of scope). The 26.14.0 and 26.15.0 changelog summaries were read, and the commit list of 26.15.1, which has no summary and includes HTTP, `net`, stream and TLS changes. The backend serves plain HTTP/1.1 through Express and creates no HTTP/2 or TLS server. Its only TLS path is `pg` when the connection enables TLS, which the local database does not exercise; the reviewer tested it against a fake TLS PostgreSQL server with the same results on both versions. Shutdown on `SIGTERM` behaved the same. No incompatibility was found.
  - Host changes: Node 26.15.1 was installed user-level with nvm, and pnpm 12.23.0 under it. The nvm default stayed Node 20. A first global install ran under Node 20 by mistake, because `nvm install` ran inside a pipe and did not switch the shell. It replaced that Node's global pnpm with 12.23.0. It was restored to 10.34.3, the version inferred from the npm cache and the previous launcher files.
  - Independent review round 1: 2026-12-29T10:12:16Z to 10:20:43Z, `claude-opus-5-6` with high reasoning effort, Anthropic, a separate read-only agent; model and effort verified in its session record. Outcome: changes requested. Blocking: one current command block in the setup record still selected 26.13.1. Non-blocking: state the compatibility conclusion, describe the 26.15.1 changelog accurately, name `--store-dir`, complete the list of log differences, and tell the owner about the Node 20 pnpm incident (done in the conversation). The reviewer reproduced the version selection, the frozen install, all six checks on both versions and the health probes. All findings were fixed.
  - Independent review round 2: 2026-12-29T10:21:25Z to 10:21:45Z, the same reviewer agent, `claude-opus-5-6` with high reasoning effort, verified in its session record. Reviewed the documentation fixes; no pin, code or lockfile had changed since round 1, so the suites were not rerun. Outcome: PASS, all acceptance criteria met, no blocking findings. Two optional wording and placement notes were applied afterwards: the TLS condition in the compatibility review and the position of these review entries. Not verified by the reviewer: the failing run of the consistency check, Node 20's earlier pnpm version, the install without `--store-dir` in the checkout, and TLS against a real PostgreSQL server.
- Documentation: updated as listed above. No updates required for PRDs, the product register or the ERD: no product behavior or schema changed.
- Blockers: None.
- Result: task and index moved automatically to `Status: Completed` (`Delivery: —`) under TD-063 on 2026-12-29, after the acceptance criteria, required checks, documentation and independent review passed; nothing was committed or pushed at that point. Submitted on 2026-12-30 at the owner's request: work commit `12ce32d` was pushed and [PR #6](https://github.com/islamshalaby/Mini-library/pull/6) targets `main`. `Delivery` is now `PR Open`; the `—` above is the value during implementation.
