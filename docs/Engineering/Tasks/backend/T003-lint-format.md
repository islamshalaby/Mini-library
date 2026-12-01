# T003 — Enforce backend lint and formatting rules

Created: 2026-12-01
Status: Ready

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
