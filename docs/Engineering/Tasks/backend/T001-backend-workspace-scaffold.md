# T001 — Establish a runnable backend workspace and scaffold

Created: 2026-11-29
Status: Ready

## What

### Problem

The workspace contains approved product/engineering documents and local skills/agent metadata but no backend application or application/workspace package manifests; package manifests under skill evaluation fixtures are not the project backend. Backend development has no runnable starting point, reproducible installation, build, or executable testing setup.

### Current and desired behavior

Current: recursive discovery found no project-root/backend `package.json`, `pnpm-workspace.yaml`, lockfile, Nest application, or project application source/tests. The `package.json` and source/test matches under `skills/*/evals/` are evaluation fixtures, not delivered backend code. Documentation defines future paths; it is not runtime evidence.

Desired: a pnpm workspace can install reproducibly, run the officially generated Express/ESM NestJS backend, check strict TypeScript, build, and run unit/HTTP tests independently of a frontend or database. Runtime configuration hardening follows in T002.

### Example

Illustrative technical workflow: a developer starts from the current documentation-only tree and follows the backend setup instructions. Today there is no package/application command to invoke. After implementation, the documented root-level install, backend build, tests, and development/start commands operate on `apps/backend/`; the built process also starts without a frontend or database. This is the owner-approved foundation outcome, not a claim that those commands exist today. Sources: [foundation scope](../../../tdrs/020-backend-foundation-setup.md) and the 2026-11-29 conversation approvals.

### Scope

- Included: minimum root workspace/package configuration, one backend application, verified release pins and one lockfile, documented commands, unit/HTTP smoke coverage, and build/start verification.
- Excluded: frontend, shared-contract package creation, database/Prisma setup, business features, empty future feature/layer directories, logging/security/cache/mail integrations, deployment/CI infrastructure, and host-wide runtime changes.

## Why

The owner requested backend scaffolding now and explicitly selected a basic runnable foundation on 2026-11-29. This establishes the development/build/test entry point needed before real library features; unrelated integrations are deliberately planned separately.

## How

### Architecture consultation

Preserve the approved monorepo layout in TD-041/TD-049 and the backend's single modular REST application. The owner selected Express with ESM after consultation; TD-059 records that choice. Contracts remain approved but creation is deferred until a real public contract, as explicitly selected in this conversation. No frontend or business architecture changes are required. Keep named-only NestJS imports, strict TypeScript, meaningful service/handler JSDoc, and the 500-line limit.

### Database impact

Classification: None.

This task introduces build/run/test infrastructure and the generated starter only. It has no database client, schema, reads/writes, migrations, backfills, or persisted semantics. TD-055's ERD remains unchanged; its implementation is outside this scope. No assumption is made about external database contents.

### Technical steps

Construction-order rationale (existing approval, not a new sequence): inspect compatibility and establish the workspace before official generation so the backend lands in the approved package boundary; review generated dependencies before installation, then expose commands and prove DI/HTTP and compiled startup before recording actual setup evidence. This isolates generator/toolchain failures before T002 adds authored runtime behavior. Under TD-061, only official generation and minimum test enablement use bounded bootstrap, exiting with build/start/DI/smoke evidence; authored observable configuration/command behavior still requires meaningful failing checks before its change, not a blanket configuration waiver. Reuse the sequence approved in [TDR-020](../../../tdrs/020-backend-foundation-setup.md#tooling-and-verification).

1. Reinspect the target tree and applicable instructions before implementation. Preserve owner changes and stop on generation collisions; do not overwrite existing application files. Verify latest stable compatible Node.js, pnpm, NestJS/CLI, TypeScript, Vitest, and HTTP-test releases against official sources and engines/peer requirements under TD-040/TD-058. Resolve actual incompatibilities before installing; do not silently downgrade or change the host runtime.
2. Create the minimum root `package.json` and `pnpm-workspace.yaml` for the approved application/package layout, pin the package manager/runtime in project configuration, and retain one root `pnpm-lock.yaml`. Do not create unused frontend/contracts directories or enable Nx/Turborepo/Nest multi-application mode.
3. Inspect the pinned Nest CLI's help/template and invoke its official standard generator targeting `apps/backend/`: TypeScript, ESM, pnpm, strict mode, tests retained, nested Git skipped, and installation deferred until dependency review. Record the actual command/options. Disable optional monitoring and skill installation; preserve project instructions. Do not handwrite a replacement application skeleton or rely on unreviewed CLI defaults.
4. Review generated dependencies/configuration; pin direct dependencies exactly and install through the root workspace. Keep the Express adapter. Retain only selected application/build/test support; do not adopt optional lint/format/monitoring tools implicitly. Document compiler/test transformers needed for decorator metadata/ESM compatibility. If an additional tool choice is necessary, obtain the missing decision before adding it.
5. Provide root backend-specific development, build, production-start, type-check, unit-test, and HTTP-E2E commands, forwarding to the backend package. Their concrete names must be documented consistently in both manifests and the setup record. Separate unit and HTTP test discovery so neither suite silently skips or double-runs the other.
6. Verify the generator's starter through Vitest, `@nestjs/testing`, and Supertest. Exercise real module boot, constructor injection, and an HTTP response; do not introduce business endpoints or claim a smoke route checks database readiness. Keep any retained starter service/handler properly documented and within the approved source-file limit. Do not create empty feature layers for future work.
7. Create the planned setup record at `docs/Engineering/setup/backend-scaffold.md`, covering actual versions/sources/date, compatibility, exact generator command, environment prerequisites, root/app commands, built entrypoint, and actual validation results. Verify development startup and the compiled application's startup, then stop processes cleanly. Document that T002 and later integrations remain separate and that the scaffold is not deployment readiness.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Technical register](../../../tdrs/decisions.md) and [foundation setup](../../../tdrs/020-backend-foundation-setup.md) | TD-059; first-phase scope | Updated during planning: Express/ESM, basic scope, contracts timing, and explicit design/implementation distinction. |
| [Foundation](../../../tdrs/001-project-foundation.md), [repository organization](../../../tdrs/016-repository-organization.md), [TDR index](../../../tdrs/README.md) | TD-004/TD-041/TD-043/TD-049/TD-059 | Updated current summaries and references without changing approved future app/package paths. |
| [Overview](../../architecture/001-project-overview.md), [backend architecture](../../architecture/002-backend-architecture.md), [Engineering index](../../README.md) | TD-048 through TD-051; TD-059 | Updated phase/adapter/module-system details; existing responsibility boundaries retained. |
| [Security](../../../tdrs/008-security-and-rate-limiting.md) | TD-059; Open Decisions | Updated adapter status to Express; security mechanisms/policies remain unresolved and outside this task. |
| [Testing](../../../tdrs/010-testing-strategy.md), [code standards](../../../tdrs/005-clean-architecture-and-code-standards.md), [version policy](../../../tdrs/019-dependency-version-policy.md), [runtime policy](../../../tdrs/015-node-runtime-version.md) | TD-017/TD-018/TD-033/TD-040/TD-058 | No updates required: existing tools, quality rules, and setup-time verification/pinning remain applicable. No release number is selected by this plan. |
| [Product index/register](../../../prds/README.md), [product decisions](../../../prds/decisions.md), PRD-001 through PRD-005 | Existing accounts/catalog/loans/fines/localization requirements | No updates required: this foundation changes no product behavior or approved ERD. |

### Verification

Approved method update, 2026-11-30: [TD-061](../../../tdrs/010-testing-strategy.md#approved-development-method--td-061). Official generation and minimum test enablement use the bounded bootstrap provision, followed by actual approved build/start/DI/smoke verification. Do not manufacture Red for correct generated code. Authored behavior then uses the normal small Red–Green–Refactor loop. These are future execution requirements, not executed test results. Under [TD-062](../../../tdrs/005-clean-architecture-and-code-standards.md#task-specific-construction-order--td-062), reuse the task's already-approved technical sequence; this update does not select a universal direction.

All commands below describe checks to implement, not checks already available or executed. Confirm root installation with a frozen lockfile; strict type checking; backend build; unit and HTTP tests; and successful startup of the actual compiled entrypoint. Confirm no frontend/database dependency is required, no nested Git root/second lockfile was created, and direct versions/runtime/package manager are pinned. Inspect module imports, dependency direction, service/handler JSDoc, and source lengths. Deferred counting/lint enforcement policy is not silently settled by this task.

## Acceptance Criteria

- The backend was created by the recorded official Nest CLI command in `apps/backend/`, using Express, ESM, and strict TypeScript.
- Root backend commands and setup documentation agree and work without a frontend, contracts package, or database.
- One workspace lockfile supports a frozen installation; exact direct dependency/tool/runtime choices and compatibility evidence are recorded under TDR-019.
- Vitest unit and HTTP-E2E checks execute successfully, including real module DI and HTTP startup; the built application starts successfully too.
- Existing project instructions are preserved; no nested repository, unapproved optional tools/services, empty feature scaffolds, or out-of-scope integrations are introduced.
- Source/module/JSDoc constraints are respected; any discovered release/tool conflict is reported rather than bypassed.

## Sources and Related Tasks

- [Task index](../README.md).
- [Project foundation](../../../tdrs/001-project-foundation.md), [repository organization](../../../tdrs/016-repository-organization.md), and [backend architecture](../../architecture/002-backend-architecture.md): approved tooling/layout/boundaries.
- [Foundation setup](../../../tdrs/020-backend-foundation-setup.md): new explicit scope/adapter/module-system decisions and official references reviewed on 2026-11-29.
- Previous-task review: recursively inspected all files under `docs/Engineering/Tasks/` before allocation; only the empty single index existed, with no backend/frontend/legacy/archive tasks or historical ID rows. No duplicate scaffold plan found. Application discovery found no project application manifests/source/tests (skill evaluation fixtures are separate); no runtime claim was inferred from documentation.
- Dependencies: None. [T002](T002-backend-runtime-configuration.md) depends on this task for an existing application.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| First-phase scope | Runnable foundation; integrations follow later. | Owner's first scope answer, 2026-11-29 conversation. |
| Contracts timing | Defer package creation until the first real public contract. | Owner's contracts answer, 2026-11-29 conversation; TD-059. |
| Framework/layout | Official Nest CLI; pnpm workspace; `apps/backend/`; strict TypeScript. | Existing TD-004/TD-012/TD-041/TD-042/TD-049. |
| HTTP/module system | Express with ESM; verify build/test compatibility. | Owner's architecture answer, 2026-11-29 conversation; TD-059. |
| Tests/releases | Vitest, Nest testing, Supertest; verify/pin latest stable compatible versions at implementation. | Existing TD-033/TD-040/TD-058. |

TD-061/TD-062 were explicitly approved in the 2026-11-30 conversation. The testing strategy, code standards, technical register/index and task skills were synchronized in this policy pass. Prior synchronization rows retain their original planning-review context. Original Created date, task identity, scope, prerequisites, settings and status are unchanged. Subsequent TD-063 approval requires actual independent review and automatic completion after all gates pass, with no final owner acceptance. Adopting the workflow does not change this still-unimplemented task's Ready status.

## Open Questions

None — all planning decisions resolved. Release verification and execution remain implementation work; newly discovered incompatibilities require consultation rather than silent exceptions.

## Grooming Review

Reviewed: 2026-11-30 (Africa/Cairo)
Conclusion: Current.

- Evidence and baseline: reviewed the full task/index, canonical grooming/planning guidance, current PRD-001–005 and product register/index, relevant technical register/TDRs, architecture and approved database design. [TD-059/TDR-020](../../../tdrs/020-backend-foundation-setup.md), [TD-061](../../../tdrs/010-testing-strategy.md#approved-development-method--td-061), [TD-062](../../../tdrs/005-clean-architecture-and-code-standards.md#task-specific-construction-order--td-062), and [TD-063](../../../tdrs/021-task-lifecycle-and-completion.md) retain authority. Recursive discovery across the workspace, including legacy/archive task candidates, found only T001/T002 as real project tasks; other task/source/test/manifest matches belong to skill evaluation fixtures. No project application, workspace manifest or lockfile is delivered.
- Differences and impact: corrected the blanket no-manifests claim to exclude fixtures. The approved official Nest/Express/ESM pnpm scaffold remains needed; missing future files are its intended output, not a blocker. Planned root manifests, `apps/backend/` and setup documentation remain future targets. There are no current application symbols, callers, API contracts, persistence, transactions or migrations to modify; database impact remains None. Future unit/HTTP/DI/build/start checks establish the base for T002 without adding features or integrations.
- Decisions/questions: existing scope, order and TDD approvals remain settled; the rationale above explains rather than changes the approved sequence. No new question, tool choice or release selection. Compatibility verification remains implementation work under [TDR-019](../../../tdrs/019-dependency-version-policy.md).
- Documentation synchronization: No updates required to product requirements/register, technical decisions/register, architecture or ERD: no business, schema, module-boundary or tooling decision changed. Updated this task, the [current task index](../README.md), [Engineering summary](../../README.md), and [TDR-020 current readiness summary](../../../tdrs/020-backend-foundation-setup.md#planning-versus-implementation); T002 records its missing prerequisite. Dated planning/policy approval records retain their historical status context, not current implementation evidence.
- Readiness and limits: remains Ready under TD-063; no essential prerequisite or decision gap was found. This is planning only, not implementation/review completion. No installs, generation, runtime/build/tests or release verification ran. `git status --short` failed with exit 128 (`not a git repository`); `.git` is empty, so no Git baseline or clean-tree claim is available and no repair was attempted.
