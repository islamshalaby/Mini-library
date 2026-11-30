# T001 — Establish a runnable backend workspace and scaffold

Created: 2026-11-29
Status: Ready

## What

### Problem

The workspace contains approved product/engineering documents but no application or package manifests. Backend development has no runnable starting point, reproducible installation, build, or executable testing setup.

### Current and desired behavior

Current: recursive discovery found no `package.json`, `pnpm-workspace.yaml`, Nest application, source, or application tests. Documentation defines future paths; it is not runtime evidence.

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
- Previous-task review: recursively inspected all files under `docs/Engineering/Tasks/` before allocation; only the empty single index existed, with no backend/frontend/legacy/archive tasks or historical ID rows. No duplicate scaffold plan found. Application discovery found no manifests/source/tests; no runtime claim was inferred from documentation.
- Dependencies: None. [T002](T002-backend-runtime-configuration.md) depends on this task for an existing application.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| First-phase scope | Runnable foundation; integrations follow later. | Owner's first scope answer, 2026-11-29 conversation. |
| Contracts timing | Defer package creation until the first real public contract. | Owner's contracts answer, 2026-11-29 conversation; TD-059. |
| Framework/layout | Official Nest CLI; pnpm workspace; `apps/backend/`; strict TypeScript. | Existing TD-004/TD-012/TD-041/TD-042/TD-049. |
| HTTP/module system | Express with ESM; verify build/test compatibility. | Owner's architecture answer, 2026-11-29 conversation; TD-059. |
| Tests/releases | Vitest, Nest testing, Supertest; verify/pin latest stable compatible versions at implementation. | Existing TD-033/TD-040/TD-058. |

## Open Questions

None — all planning decisions resolved. Release verification and execution remain implementation work; newly discovered incompatibilities require consultation rather than silent exceptions.
