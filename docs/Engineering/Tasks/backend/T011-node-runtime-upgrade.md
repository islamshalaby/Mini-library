# T011 — Upgrade the shared Node runtime to the latest stable release

Created: 2026-12-29
Status: Ready
Delivery: —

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
