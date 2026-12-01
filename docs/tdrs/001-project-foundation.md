# Project Foundation and Application Scaffolding

Document: TDR-001.

Last updated: 2026-11-29.

## Approved

- Separate backend/frontend applications: Node.js backend and React frontend.
- A workspace monorepo with independently built/deployed applications, pnpm, and a small internal public-contract package. Design individual contracts within that boundary.
- Zod input validation under the [validation decision](012-input-validation.md).
- Latest stable supported Node.js with security patches under the [runtime policy](015-node-runtime-version.md). Verify and pin at setup; previous review numbers are not installed project versions.
- NestJS backend scaffolded using the official terminal generator, not handwritten starter files.
- Strict TypeScript in both applications.
- One modular backend, REST API, and PostgreSQL.
- Express with ESM for the initial backend under TD-059, with build/test compatibility verified before execution.
- Scaffolding does not implicitly approve additional tools.
- Clean Architecture, the 500-line source-file limit, and JSDoc for service/operation handlers under the [code standards](005-clean-architecture-and-code-standards.md).

Latest stable releases apply to every library/tool, with compatibility verification and locking under TD-058 and the [dependency policy](019-dependency-version-policy.md).

## Approved Backend Architecture

NestJS with strict TypeScript provides one modular backend consumed through REST. Product areas include identity/email verification, catalog/copies, circulation, and fines/payments/waivers. Modules separate responsibilities and make rules testable.

Compared with plain Express, NestJS adds structure, names, and files but supplies consistent modules, dependency injection, and a request pipeline. Both are viable; NestJS is a project organization choice, not a prerequisite for a library system.

TD-050 initially defines identity, catalog, and circulation. Circulation owns loans, returns, fines, payments, and waivers. Mail/logging and other integrations receive technical modules as needed. This remains one backend; operation/storage details follow during feature design.

The approved Git organization is one repository with independently built/deployed applications and a small public transport-contract package. NestJS must still use its generator. See [repository organization](016-repository-organization.md).

## Scaffolding After Agreement

Create a new application with:

```bash
nest new backend
```

Generate parts within it, for example:

```bash
nest generate module catalog
```

These commands are illustrative and have not run. Before execution, verify framework/pnpm versions, application location, and generator options. Review optional integrations; do not silently enable external monitoring services.

## Approved Package Manager

pnpm manages backend, frontend, and workspace packages. Verify Node.js compatibility, pin its version in project/build configuration, and retain the pnpm lockfile. Earlier npm examples did not select npm as this project's package manager.

## Remaining Details

Framework, TypeScript, architecture, REST, package manager, and contract-package choices are settled. TD-059/TD-060 add the [first backend foundation scope and runtime configuration](020-backend-foundation-setup.md). Current delivery (2026-12-01): T001 is Completed and delivered, with actual versions, compatibility and generator commands in the [setup record](../Engineering/setup/backend-scaffold.md). T002's configuration is implemented; lifecycle status and review evidence are recorded in [the task](../Engineering/Tasks/backend/T002-backend-runtime-configuration.md). Contracts-package creation waits for its first real public contract. Historically, no application was created during the planning pass.

## Integration Modules

TD-048, approved on 2026-11-25, requires a named module for every backend integration needing configuration, connection, or provider registration. **Every project module**, including integration modules and project-created DynamicModules, has imports arrays containing named references only. No inline forRoot/register/registerAsync calls, configuration objects, or factories. Put registration/configuration definitions in named separate locations; consumers import the ready module by name.

This applies to database, logging, caching, mail, configuration, throttling, and analogous integrations, not only AppModule. Obtain credentials from environment/secrets through a configuration provider; never hardcode them. Pure libraries and small helpers do not need modules merely because they are used. See the [backend architecture](../Engineering/architecture/002-backend-architecture.md). TD-049 through TD-052 subsequently approved the general architecture, with implementation details deferred.

## References

Reviewed on 2026-11-24:

- [NestJS first steps and official generator](https://docs.nestjs.com/first-steps).
- [Nest CLI](https://docs.nestjs.com/cli/overview).
