# Repository Organization and Shared Contracts

Document: TDR-016.

Last updated: 2026-11-29.

Related decision: TD-041, approved on 2026-11-25.

## Context

The owner requested the primary agent's and high-effort Astra 6 opinion on one repository versus separate backend/frontend/contracts repositories. Current requirements do not identify separate team read-access or ownership restrictions.

Package manager/validation were initially undecided. The owner later approved pnpm/Zod and a small public transport-contract package in question 7. Define individual contracts later. Earlier three-repository/private-package examples explained a possibility, not the approved layout.

## Approved Organization

One repository, with independent build/run/deployment for backend and frontend, using pnpm workspaces. Pin compatible pnpm at setup. The small internal contract package contains public transport contracts only; internal workspace use does not require an external package registry.

| Approved path | Responsibility |
| --- | --- |
| `apps/backend/` | Independent backend with domain/application/integration/web layers |
| `apps/frontend/` | React Router Framework frontend with SSR |
| `packages/contracts/` | Approved public transport-contract package; define individual contracts later |
| `docs/` | Existing requirements/decision documents |

TD-049 approved paths on 2026-11-26 with the four architecture points. Application directories and actual Git repositories were not created by documentation. Architecture documents live in docs/Engineering/architecture.

TD-059, approved on 2026-11-29, limits the first backend foundation to the workspace/backend and defers creating `packages/contracts/` until the first real public transport contract. This changes creation timing, not the approved package boundary or future layout. No placeholder contracts package or frontend application is needed for T001/T002; see [foundation setup](020-backend-foundation-setup.md).

## Alternatives

| Layout | Benefits | Costs or reasons to prefer |
| --- | --- | --- |
| Workspace monorepo | Review cross-app/contracts changes together; consistent local setup; less package-publication administration | Enforce boundaries and account for shared-change build/test impact |
| Backend, frontend, and contracts repositories | Separate read access, ownership, and releases; independent contract consumers | Package publication/access/versioning, consumer upgrades, coordinated reviews |
| Two repositories without shared package | Independent tools without managing a third package | Document/generate/test API agreement; possible repeated shape validation |

A small product at planning stage does not currently justify three-repository overhead. This is contextual engineering judgment, not a universal monorepo rule.

## Hosting and Releases

- Applications can deploy to different providers with independent commands, environments, secrets, and artifacts.
- Build context needs workspace files, lockfile, and local dependencies; copying only an app directory may omit contracts.
- Build the shared package to JavaScript/types with clear exports, or explicitly test source consumption in both applications. A local TypeScript alias does not prove deployability.
- A commit changing contracts/backend/frontend coordinates source, not simultaneous rollout. Old browser sessions and differently timed deployments remain.
- Breaking API changes need compatibility sequencing: add behavior/fields, migrate consumers, then safely remove old behavior. Repository count does not solve this alone.

## Package and Implementation Boundaries

- Public schemas/types only; no imports from applications, Prisma, or business services.
- Permissions, limits, fine calculation, and authentication records remain backend-owned. Form-only fields remain frontend-local as needed.
- No secrets in contracts. Browser-delivered code is inspectable even from a private repository/registry.
- An unpublished local package is not a privately published registry package; workspace linking needs neither registry nor download token.
- Start with pnpm workspaces. No demonstrated need for Nx/Turborepo or Nest CLI multi-application mode.
- NestJS still uses its official generator; configure workspace creation to avoid unintended nested Git roots.
- Monorepo does not imply microservices, one runtime process, or identical app dependencies. Clean Architecture still applies within each app.

## Tests and Builds

Initially recommend required checks for both applications before merging. If selective execution becomes worthwhile, use dependency impact: contracts, lockfile, or shared configuration can require checks for both even without direct app-file changes.

Each app retains an independent deployment path with reviewed change impact. A shared edit does not automatically require redeploying every service regardless of compatibility/need.

## When to Reconsider

- A collaborator must read only one application's source. Directories/CODEOWNERS organize review, not secure read isolation.
- Organizational ownership or release policies require separate repositories.
- The selected platform cannot provide the required workspace build context; review alternatives before commitment.

Separate hosting alone is insufficient reason. No such restriction is currently known. Discuss/document any new constraint with the owner before changing the decision.

## Debate and Approval

Both agents recommended one repository with independent applications, emphasizing read permissions, source commits versus rollout, package build context, and contract-change test impact. pnpm followed later; no registry or code publication occurred.

On 2026-11-25, the owner explicitly approved the monorepo. A subsequent message approved pnpm/Zod, not every proposed package. Question 7 later approved the small public contract package. It does not share database models, domain rules, or secrets.

## References

Reviewed on 2026-11-25:

- [npm workspaces and local package linking](https://docs.npmjs.com/cli/v11/using-npm/workspaces/).
- [pnpm workspaces/local dependencies](https://pnpm.io/workspaces).
- [GitHub code owners](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners).
- [GitHub Actions path/job selection](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax).
