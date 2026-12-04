# T003 — Enforce backend lint and formatting rules

Created: 2026-12-01
Status: Completed
Delivery: Merged

## What

### Problem

The [root manifest](../../../../package.json) and [backend manifest](../../../../apps/backend/package.json) expose build/test scripts but no lint/format tools. The owner needs automated quality gates and enforcement of the new Nest-first boundary before further scaffolding.

### Current and desired behavior

Current: T001 deliberately omitted unapproved optional lint/format tools. Desired: approved ESLint flat config, typescript-eslint and Prettier in Nest style, workspace scripts, the 500-line limit and restricted Express imports. This is planned, not installed.

### Example

Illustrative fixture: a feature file imports `Request` from `express`. Today there is no lint gate to reject it. After T003, `pnpm lint` rejects that import outside `src/platform/http/`; a 501-line source fixture also fails, and a formatting-only deviation fails `pnpm format:check`. These outcomes follow TD-064/TD-065 and the owner answer, 2026-12-01 conversation.

### Scope

- Included: tooling, workspace scripts, narrowly necessary formatting and rule compliance, rule fixtures and setup guidance.
- Excluded: runtime refactoring, bootstrap cleanup, feature implementation, unrelated dependency upgrades and security certification.

## Why

The owner requested completion of backend scaffolding before business logic starts. Enforcing the Nest-first rule first prevents new integrations from adopting platform-specific feature APIs.

## How

### Architecture consultation

TD-064/TD-065 were explicitly approved (owner answer, 2026-12-01 conversation). Preserve Clean Architecture and TD-048 named-only Nest module imports; this rule does not ban ordinary ES default imports. Prefer Nest decorators, contexts, adapter host, exceptions, logger interface, ConfigService, APP_* providers, lifecycle hooks and testing tools. Platform APIs/types are allowed only when Nest has no equivalent and only inside planned `apps/backend/src/platform/http/`, never feature modules.

### Database impact

Classification: None.

Tooling does not add connections, queries, schema, migrations, transactions, backfills or persisted semantics. TD-055 remains unchanged.

### Technical steps

Construction-order rationale under TD-062: owner-approved chain is T003 → T004 → T005 → T006 → T007 → T008 → T009 (owner answer, 2026-12-01 conversation). Establish enforcement before writing the new platform boundaries. Within this tooling slice, prove rule behavior, wire commands, then normalize only covered files so formatting cannot obscure runtime changes.

1. Revalidate the delivered T001/T002 baseline and verify latest stable compatible ESLint, typescript-eslint and Prettier releases under TD-058, respecting the existing TypeScript exception. Record pins/peers at implementation; this plan selects no versions.
2. Plan root `eslint.config.mjs`, `.prettierrc.json` and `.prettierignore`; configure Nest-style TypeScript/decorator/ESM handling without introducing an alternative compiler. Use a focused executable rule harness (planned `apps/backend/test/lint-rules.e2e-spec.ts`) with synthetic valid/invalid files, not delivered feature placeholders.
3. Drive `max-lines: 500` and `no-restricted-imports` for `express` (including type imports and subpaths) outside `apps/backend/src/platform/http/` through meaningful failing fixtures. Do not grant blanket platform exemptions or generated-source exemptions; Nest-first remains a review requirement even within HTTP. Keep meaningful service/operation JSDoc under TD-018.
4. Plan root `lint`, `format` and `format:check` scripts in the manifests. Prove lint rejects rule violations and format check detects noncompliance before wiring the passing behavior. Limit normalizations to the approved tooling scope; do not rewrite unrelated documents or dirty files.
5. Update the [setup record](../../setup/backend-scaffold.md) and backend instructions at implementation with commands, coverage and rule examples. No new runtime setting or environment-example change is needed.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Code standards](../../../tdrs/005-clean-architecture-and-code-standards.md), [technical register](../../../tdrs/decisions.md) | TD-064/TD-065 | Updated: Nest-first and lint/format approval, preserving earlier unapproved-tool history. |
| [Foundation](../../../tdrs/020-backend-foundation-setup.md), [TDR index](../../../tdrs/README.md), [architecture](../../architecture/002-backend-architecture.md), [Engineering](../../README.md) | Foundation continuation | Updated: approved-planned phases and boundaries, not implementation claims. |
| [PRD index](../../../prds/README.md), [product register](../../../prds/decisions.md), PRD-001–005 | Product scope | No updates required: tooling changes no accounts, catalog, circulation, fines or localization behavior. |
| [Testing](../../../tdrs/010-testing-strategy.md), [versions](../../../tdrs/019-dependency-version-policy.md), [setup record](../../setup/backend-scaffold.md) | TD-061/TD-058; delivery history | No updates required now: existing policies apply; actual installation/check evidence belongs to implementation. |

### Verification

Planned, not run: TD-061 requires a meaningful Red for each authored rule/command behavior, minimum Green, refactor/repeat. Minimum harness enablement is bounded to reaching assertions; missing packages/import failures are not behavioral Red. Pure formatting and already-correct behavior may start Green. Test valid/invalid imports inside/outside the exception, type-only/subpath imports, 500/501 lines and a formatting deviation. Audit meaningful JSDoc and named-only module imports separately.

Run exactly `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test`, and `pnpm backend:test:e2e`. Lint/format scripts become available in this task. No install or application check runs during planning.

## Acceptance Criteria

- Workspace lint/format commands exist and pass on covered files; intentional fixtures prove violations fail.
- ESLint flat config and typescript-eslint enforce 500 lines and restricted Express imports without feature exceptions.
- Prettier follows Nest style; changes preserve runtime behavior and completed-task history.
- TD-048, TD-018 and TD-064 review checks pass; actual release evidence and setup instructions are recorded.

## Sources and Related Tasks

- [Task index](../README.md), [T001](T001-backend-workspace-scaffold.md), [T002](T002-backend-runtime-configuration.md).
- Previous-task review: recursive project task discovery found only T001/T002; skill evaluation tasks are fixtures. T001 intentionally excluded these tools; this is newly approved scope, not reopening T001.
- Dependencies: no undelivered prerequisite; T001/T002 are Completed. [T004](T004-bootstrap-cleanup.md) follows this task.
- [Lifecycle](../../../tdrs/021-task-lifecycle-and-completion.md): Ready permits initial implementation, not completion.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Tooling | ESLint flat config + typescript-eslint + Prettier; workspace scripts, max-lines 500 and Express restriction | owner answer, 2026-12-01 conversation; TD-065 |
| Framework boundary | Nest-first everywhere; no-equivalent platform exception only within platform/http | owner answer, 2026-12-01 conversation; TD-064 |
| Order | Deliver enforcement first, then T004–T009 in sequence | owner answer, 2026-12-01 conversation; TD-062 |

## Open Questions

None — all planning decisions resolved. No undelivered prerequisite blocks initial entry. Release compatibility is verified at implementation, not assumed from this plan.

## Implementation Record

- Updated: 2026-12-03.
- Entry readiness: task and index were both Ready on 2026-12-03 (Africa/Cairo); T001/T002 Completed; no open questions. Baseline under Node 26.13.1/pnpm 12.23.0: `pnpm backend:typecheck` passed, `pnpm backend:build` passed, `pnpm backend:test` 32/32 passed, `pnpm backend:test:e2e` 24/24 passed. No source file imports `express`. Registry on 2026-12-03: eslint 10.16.0, @eslint/js 10.0.1, typescript-eslint 8.74.0 (peers eslint ^10, typescript >=4.8.4 <6.1.0, compatible with pinned 6.0.3), prettier 3.10.1. Task and index set to In Progress.
- Progress: implemented the approved tooling slice on 2026-12-03; no runtime logic or T004–T009 behavior changed. Lead-owned lifecycle status and index are unchanged by this worker. The worker's initial install failed with `ERR_PNPM_STORE_DIR_OPEN_OPERATION_LOCK` (sandbox read-only pnpm store); the lead performed the root installation on 2026-12-03 (exit 0). Worker did not retry installation and confirmed `pnpm backend:typecheck` still passed afterward. Root pins are eslint 10.16.0, @eslint/js 10.0.1, typescript-eslint 8.74.0 and prettier 3.10.1; existing dependency versions, including TypeScript 6.0.3, are unchanged. pnpm's engines formatting and Nest CLI/schematics optional Prettier peer suffix changes are retained.
- Changed paths: new [ESLint config](../../../../eslint.config.mjs), [Prettier config](../../../../.prettierrc.json), [Prettier ignores](../../../../.prettierignore) and [rule harness](../../../../apps/backend/test/lint-rules.e2e-spec.ts); root [manifest](../../../../package.json) scripts and lead-installed [lockfile](../../../../pnpm-lock.yaml); Prettier-only normalization of [main](../../../../apps/backend/src/main.ts), [loader](../../../../apps/backend/src/platform/config/runtime-config.loader.ts), [registration](../../../../apps/backend/src/platform/config/runtime-config.registration.ts), [validation](../../../../apps/backend/src/platform/config/runtime-config.validation.ts), [validation tests](../../../../apps/backend/src/platform/config/runtime-config.validation.spec.ts), [HTTP tests](../../../../apps/backend/test/app.e2e-spec.ts), [bootstrap tests](../../../../apps/backend/test/bootstrap.e2e-spec.ts), [child-close helper](../../../../apps/backend/test/child-process-output.ts), [helper tests](../../../../apps/backend/test/child-process-output.e2e-spec.ts), [config integration tests](../../../../apps/backend/test/runtime-config.e2e-spec.ts), [startup tests](../../../../apps/backend/test/startup.e2e-spec.ts) and [test compiler configuration](../../../../apps/backend/vitest.compiler.ts). Documentation paths are listed below.
- Acceptance evidence: recommended ESLint/TypeScript flat config parses ESM/decorators; `max-lines` counts every line with no test/generated/HTTP exception; root/type-only/subpath Express imports fail outside HTTP, including features and other platform directories; all three pass inside HTTP. The 500/501 boundary is proven in feature, HTTP/generated and test/generated virtual paths. Prettier rejects double quotes and accepts formatted single quotes. Ignore and command-wiring tests cover approved scope. All covered files pass lint/format. TD-048 audit of production/test Nest module imports found named references only, with registrations outside arrays. TD-018 audit found meaningful JSDoc in starter service/controller, bootstrap and configuration operations; no audit corrections were necessary. TD-064 remains a semantic review requirement even inside HTTP.
- Development method: followed TD-062's approved enforcement → commands → normalization order and TD-061 small Red/Green cycles. Exact focused command for every cycle: `pnpm --filter backend exec vitest run --config vitest.config.e2e.ts test/lint-rules.e2e-spec.ts` from root, always prefixed by `export PATH=$HOME/.nvm/versions/node/v26.13.1/bin:$PATH;`. Initial parser-only fallback enabled assertions before the real config existed; it was removed as soon as the real config was written. No missing-package/import/config error counted as Red.

| Cycle | Actual Red (exit 1) | Minimum Green (exit 0) |
| --- | --- | --- |
| Value Express import | 1 assertion failed: received no restriction diagnostic | 1/1 after root import restriction |
| Subpaths and narrow HTTP exception | 3 assertions failed: outside subpath allowed; inside root/value and type imports rejected | 7/7 after `express/*` pattern and HTTP-only exception; outside type import was already Green under core rule |
| 500/501 lines, including comments/blanks | 3 assertions failed: 501 lines accepted in feature, HTTP/generated and test/generated paths | 10/10 after max-lines 500 with both skip options false |
| Nest-style formatting | 1 assertion failed: double quotes passed default Prettier check | 11/11 after real singleQuote/trailingComma config |
| Workspace command wiring | 3 assertions failed: missing scripts yielded undefined instead of required executable command/mode/coverage | 14/14 after adding lint/format/format:check; these assert wiring, while actual command runs below prove execution |
| Formatting exclusions | 10 assertions failed: docs, skills, agent/cloud metadata, Markdown, lockfile, dist and coverage not ignored | 24/24 after ignore file; temporary absent-ignore fallback removed |

- Development method (refactor/coverage): removed harness fallbacks, formatted only covered files, added protected-Green decorator parsing/output ignores and expanded outside-directory coverage. Final harness has 29 cases and remains below 500 lines. No synthetic files were written into feature directories. A verification script compared each of the 12 changed existing TypeScript files to `prettier.format` of its Git baseline: all exactly matched, proving formatting-only changes; it also verified all pre-existing root script strings were unchanged.
- Validation/reviews: all commands below ran from root with the exact Node PATH prefix above. Worker ran no install after the lead's successful installation. A separate read-only reviewer inspected config, coverage, docs and TD-048/TD-018; found no static correctness blocker, requested this missing implementation evidence, and noted that script assertions are wiring checks rather than retained CLI execution tests. This record resolves that evidence gap; final independent review and lifecycle transitions remain with the lead.

| Exact command | Actual result |
| --- | --- |
| `pnpm lint` | Exit 0 |
| `pnpm format` | Exit 0; normalized 14 files initially (12 existing TS, new harness and new ESLint config); subsequent run left existing files unchanged |
| `pnpm format:check` | Initial exit 1 identified 14 formatting deviations before normalization; final exit 0 |
| `pnpm backend:typecheck` | Exit 0 after lead installation, and exit 0 after implementation |
| `pnpm backend:build` | Exit 0 |
| `pnpm backend:test` | Exit 0; 2 files, 32/32 tests |
| `pnpm backend:test:e2e` | Exit 0; 6 files, 53/53 tests (original 24 plus 29 tooling cases), builds first |
| `git diff --check` | Exit 0 |
| `git status --short` | Worker docs edits limited to setup record, this task record and the TD-065-related lines in two TDRs; pre-existing lead index change preserved |
| `printf "import express from 'express';\nexport { express };\n" \| pnpm lint --stdin --stdin-filename apps/backend/src/modules/x/x.controller.ts` | Intentional exit 1 with `no-restricted-imports` error, no fixture file |
| `printf 'export const message = "hello";\n' \| pnpm exec prettier --check --stdin-filepath apps/backend/src/probe.ts` | Intentional exit 1 for synthetic formatting deviation, no fixture file; Prettier positional file globs ignore stdin, so this direct CLI probe omits them and the retained regression uses its API |

- Documentation: updated [setup record](../../setup/backend-scaffold.md#lint-and-formatting--t003) with installed versions/date, registry/peer evidence, commands, coverage, examples and actual checks; updated [backend guide](../../../../apps/backend/README.md) with root-only lint/format commands and boundaries; updated only TD-065-related wording in [code standards](../../../tdrs/005-clean-architecture-and-code-standards.md) and [technical register](../../../tdrs/decisions.md), preserving unapproved-tool history. No PRD/database/runtime-setting/environment-example update is required because behavior and contracts are unchanged. The pre-existing index edit belongs to the lead and was not modified; only this task record, setup record and TD-065-related TDR lines were changed under docs by the worker.
- Blockers: none for implementation/checks. Final independent review is lead-owned and not claimed complete by the worker.
- Result: implementation and required checks delivered; task and index remain In Progress as instructed, pending lead lifecycle handling.

### Independent-review corrections

- Revalidated the recorded Ready entry and current In Progress task/index against the existing implementation. Corrected the blocking broad output ignores in [ESLint config](../../../../eslint.config.mjs) and [Prettier ignores](../../../../.prettierignore): only actual backend dist/coverage output is excluded; node_modules and tsbuildinfo exclusions remain. Synthetic source/test paths named dist/coverage now prove non-ignored status, Express rejection and the 501-line limit. Existing output-ignore cases remain Green.
- Retained five re-export forms (named, wildcard, namespace, type-only and subpath) in the [harness](../../../../apps/backend/test/lint-rules.e2e-spec.ts), rejected across five outside-HTTP paths and allowed inside HTTP. These ten added cases started Green honestly; no artificial Red. Harness: 201 lines, 47 cases; no feature fixtures written.
- TD-061 Red/Green: from repository root, every shell command below used `export PATH=$HOME/.nvm/versions/node/v26.13.1/bin:$PATH;` first. Exact focused command: `pnpm --filter backend exec vitest run --config vitest.config.e2e.ts test/lint-rules.e2e-spec.ts`. Before config changes: exit 1, eight assertion failures (`expected true to be false`, four ESLint and four Prettier source-path ignores), 39 passed. After narrowing configs: exit 0, 47/47 passed. Formatted only the edited harness with `pnpm exec prettier --write apps/backend/test/lint-rules.e2e-spec.ts` (exit 0), not unrelated dirty files.
- Documentation: corrected [setup record](../../setup/backend-scaffold.md#lint-and-formatting--t003) to distinguish no alternative compiler/additional directly selected parser from transitive `@typescript-eslint/parser`; clarified output-ignore scope there and in the [backend guide](../../../../apps/backend/README.md). No product, architecture, database or dependency decision changed.
- Final checks: `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test` (2 files, 32/32), and `pnpm backend:test:e2e` (6 files, 71/71 including 47 tooling cases) each exited 0. `git diff --check` exited 0. Exact reported reproduction: `printf "export { Router } from 'express';\n" | pnpm exec eslint --stdin --stdin-filename apps/backend/src/modules/coverage/x.ts` exited 1 with one `no-restricted-imports` error and zero warnings, as required.
- Review: separate read-only reader inspected corrected configs, retained regressions and setup/backend documentation; no concrete correction-scope blockers or correctness gaps. Final lead review/lifecycle handling remains lead-owned. Preserved all pre-existing dirty source/test/config, TDR, index, manifest and lockfile changes; no installation, manifest/lockfile edit, Status-line edit or index edit. No unresolved implementation blocker.

### Independent review and closure

- Updated: 2026-12-03.
- Independent review 1 (separate reviewer agent, read-only, TD-063): CHANGES REQUESTED — blocking: `**/dist/**`/`**/coverage/**` ignores let source directories with those names bypass lint (lead reproduced: Express re-export at `apps/backend/src/modules/coverage/x.ts` exited 0); non-blocking: missing re-export regressions and inaccurate parser wording. Task/index returned to In Progress; corrections are recorded above.
- Independent review 2 (same separate reviewer, read-only, covering the full current delivery): APPROVED — all three findings resolved, no new findings; reviewer ran the six required commands (all exit 0; unit 32/32, E2E 71/71 including 47 tooling cases), six stdin re-export probes under src/test `coverage`/`dist` (exit 1 each, as required), and confirmed 12/12 existing TypeScript changes are Prettier-only.
- Lead verification on the reviewed tree: `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test` (32/32), `pnpm backend:test:e2e` (71/71) all exited 0; `printf "export { Router } from 'express';\n" | pnpm exec eslint --stdin --stdin-filename apps/backend/src/modules/coverage/x.ts` exited 1 with `no-restricted-imports`.
- Blockers: None.
- Result: Completed — acceptance criteria, required checks, documentation and independent review passed; task and index set to Completed automatically under TD-063. Original planning text and Ready status above are entry history.
