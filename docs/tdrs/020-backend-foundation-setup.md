# Backend Foundation Setup

Document: TDR-020.

Approved: 2026-11-29.

Related decisions: TD-059 and TD-060; existing TD-004, TD-012, TD-033, TD-038, TD-041 through TD-043, TD-048 through TD-051, and TD-058 remain binding.

## Approved First Phase

Establish a runnable backend: pnpm workspace configuration, an officially generated NestJS application in `apps/backend/`, strict TypeScript, development/build/start commands, unit and HTTP end-to-end tests, and validated runtime configuration.

Use the Express HTTP adapter and ESM. The owner approved these choices on 2026-11-29 after the alternatives were explained. Verify the selected releases' build/test compatibility before generating/installing the application.

The workspace/contract-package architecture remains approved. Defer creating `packages/contracts/` until the first actual public transport contract requires it. Do not create a placeholder package or frontend application for this phase.

Database connectivity/schema/migrations, Pino integration, security integrations/policies, caching, mail, authentication, and library operations belong to subsequent work. Their existing requirements and approved tools remain in force. This foundation is a local development baseline, not evidence of deployment readiness.

## Runtime Configuration

Use `@nestjs/config` with Zod in a backend-owned `RuntimeConfigModule`, under `apps/backend/src/platform/config/`. Environment schemas stay private to the backend; they are not public transport contracts.

| Setting | Missing value | Accepted explicit values |
| --- | --- | --- |
| `PORT` | `3000` | Canonical decimal form `^[1-9][0-9]*$`, fully matched, from 1 through 65535; leading zeros rejected (clarified by owner 2026-12-01) |
| `HOST` | `127.0.0.1` | A nonempty host binding value; actual binding must succeed |
| `NODE_ENV` | `development` | `development`, `test`, or `production` |

Load the optional `.env` in `apps/backend/`. Process environment variables take priority over file values. Resolve the file location consistently from documented workspace and application commands. Do not require an `.env` file when process variables/defaults suffice.

Apply defaults only when a setting is absent. Reject an explicitly empty/invalid value instead of silently replacing it. Validate the declared application settings without rejecting unrelated operating-system environment variables. Do not use broad coercion that accepts malformed port strings, fractions, or out-of-range values.

Reject invalid configuration before opening the HTTP listener. Report failing setting names and safe validation reasons without dumping input values, the environment, or file contents. A binding failure must also fail startup; schema validation does not guarantee a host/port is available.

The loopback default supports local development. A different binding can be configured explicitly; deployment/network policy remains outside this phase. Do not add database/mail credentials or invent deployment settings now.

## Module and Bootstrap Boundaries

- Generate application/modules with the official Nest CLI under TD-004.
- AppModule imports `RuntimeConfigModule` by name. The integration module also imports named references only, under TD-048.
- Define library registration outside imports arrays, in a separate named registration file. Keep validation schema/function separate from composition when useful.
- Main owns startup/lifecycle wiring and reads validated configuration through the provider; it does not duplicate schema/defaults or compose integrations inline.
- Do not create empty identity/catalog/circulation layer trees. TD-050/TD-051 continue to define where real feature work will belong.

## Tooling and Verification

Follow [TD-061](010-testing-strategy.md#approved-development-method--td-061), approved on 2026-11-30. T001 permits approved-scope official generation and minimum test enablement followed by actual build/start/DI/smoke checks. T002's authored defaults, validation, precedence, and failure-before-listening are test-first. [TD-062](005-clean-architecture-and-code-standards.md#task-specific-construction-order--td-062) reuses the already-approved task-specific sequences; no new universal build direction or runtime value is selected.

Use the selected Vitest, `@nestjs/testing`, and Supertest tools. Verify NestJS dependency injection/decorator metadata and ESM resolution in actual tests and in the built application. A successful TypeScript compile alone is insufficient.

At implementation, verify latest stable compatible releases from official sources, pin direct dependencies/runtime/package manager, retain one workspace lockfile, and record versions, engines/peers, generator command/options, and check results under TDR-019. This planning approval selects no unverified release number.

Use the generator's standard application layout with tests. Inspect version-specific flags before execution. Skip nested Git initialization and automatic installation until workspace dependencies/pins are reviewed. Decline optional monitoring setup and automatic agent-skill installation; preserve existing project instructions. Do not add an unapproved linter/formatter merely because a generator offers it. Required compiler/test integration dependencies must be recorded with their purpose.

Meaningful verification covers reproducible installation, strict type checking, build, isolated unit tests, HTTP boot/DI tests, built-process startup, default/custom runtime settings, precedence, invalid settings, and safe failure output. No database is needed for these checks.

## Planning Versus Implementation

The owner requested a basic foundation and approved the technical choices in this conversation on 2026-11-29. This document synchronizes those decisions during planning. No application, package installation, runtime upgrade, or executable configuration was created by writing it.

The two focused plans are [T001](../Engineering/Tasks/backend/T001-backend-workspace-scaffold.md) and [T002](../Engineering/Tasks/backend/T002-backend-runtime-configuration.md). Both were recorded Ready when their planning was approved on 2026-11-29; that historical label is not delivery evidence. Historically, grooming on 2026-11-30 (Africa/Cairo) retained T001 as Ready and recorded T002 as Blocked solely because T001 had to be implemented first and no project backend existed yet. All approved scope/settings/order choices remain settled. Under [TD-063](021-task-lifecycle-and-completion.md), current Ready requires resolved planning and delivered prerequisites permitting initial implementation, not completed implementation. Skill evaluation manifests/source were fixtures, not the project application; release verification was then deferred to implementation.

Current delivery (2026-12-01): T001 is Completed and delivered; the [setup record](../Engineering/setup/backend-scaffold.md) records actual generation, installation, versions and verification. T002's configuration is implemented; its lifecycle status and review evidence are recorded in [the task](../Engineering/Tasks/backend/T002-backend-runtime-configuration.md). This does not claim T002 is Completed or that later integrations are delivered.

## Official References

Reviewed on 2026-11-29; recheck against the actual selected releases at implementation:

- [Nest CLI usage](https://docs.nestjs.com/cli/usages): standard layout, ESM/test selection, destination, skip/install/Git/optional setup flags.
- [NestJS Vitest/SWC guidance](https://docs.nestjs.com/recipes/swc#vitest): supported testing integration and compilation considerations.
- [NestJS configuration](https://docs.nestjs.com/techniques/configuration): configuration loading, process precedence, schema/custom validation, and provider access.

Framework documentation examples with inline registration do not override the project's named-only imports rule.
