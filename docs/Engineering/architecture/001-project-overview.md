# Project Architecture Overview

Status: General architecture approved on 2026-11-26, covering folders, backend-module boundaries, feature internals, and frontend organization. Design feature implementation in its own phase.

Updated: 2026-11-26.
Foundation planning update: 2026-11-29, TD-059/TD-060.

High-effort Astra 6 review split the combined design into this overview and separate backend/frontend documents. TD-048 previously approved integration-module organization; TD-049 through TD-052 subsequently approved all four general architecture points.

## Documents and Scope

| Document | Responsibility |
| --- | --- |
| This document | Repository, application boundaries, shared contracts |
| [Backend architecture](002-backend-architecture.md) | NestJS modules/integrations/layers/import rules |
| [Frontend architecture](003-frontend-architecture.md) | React components/state/routes/SSR |

This is design, not generated applications, installed packages, or a database. Paths describe future organization; discuss feature details before implementation. The owner approved docs/Engineering placement and general architecture.

## Approved Repository Layout

| Root-relative path | Responsibility |
| --- | --- |
| `apps/backend/` | Independent NestJS application |
| `apps/frontend/` | Independent React Router application including SSR |
| `packages/contracts/` | Public Zod transport schemas/types |
| `docs/Engineering/` | Engineering topics, each in its own directory |
| `docs/Engineering/architecture/` | Overview/backend/frontend architecture |
| `docs/prds/` | Product requirements |
| `docs/tdrs/` | Technical decisions/status |

Monorepo, pnpm workspaces, independent build/deployment, and these code/shared paths are approved. Pin compatible versions at setup.

## Application Boundaries

Backend authority covers authentication, authorization, loans, fines, payments, and database access. Frontend renders/SSR and coordinates REST API interactions. It has neither a Prisma connection nor its own authoritative operation-approval rules.

Each app owns configuration, secrets, build artifacts, and deployment. The frontend runs its own small server for server-side rendering (TD-074, planned). The frontend server does not replace backend fine calculation or borrowing authorization.

## Shared Contract Package

packages/contracts contains public request/response schemas/types, independent of NestJS/Prisma/React. Use at transport boundaries and map into application-local types as needed.

Exclude internal authentication records, secrets, database models, and business services. Form-only fields do not automatically become request-contract fields. Internal workspace use requires no external registry.

A shared commit does not ensure simultaneous rollout; maintain compatibility between deployed versions.

For the first backend foundation, the owner explicitly deferred creating this package until the first actual public transport contract (TD-059). Its approved future location and responsibilities are unchanged; do not create a placeholder package merely to scaffold the backend.

## Where Shared Code Belongs

| Reuse scope | Approved location |
| --- | --- |
| Within one feature | Inside that feature |
| Backend technical integration | `apps/backend/src/platform/`, with a named integration module |
| Backend independent general utilities | `apps/backend/src/shared/`, for actual reuse |
| Frontend general UI/helpers | `apps/frontend/app/shared/`, separating components from independent helpers |
| Public cross-app transport contracts | `packages/contracts/` |

Repeated calls within one feature do not justify moving its code to shared. Shared is not a dumping ground for files with undecided ownership.

## Debate Outcomes

- Separate backend/frontend documents suit their different frameworks.
- Every stateful/configured backend integration has an owning module; all imports arrays, including those modules, use named references.
- Frontend follows React composition/state/reuse principles and meaningful Clean Architecture separation.
- The initial backend modules are identity, catalog, circulation. Related fine/payment rules initially belong to circulation.

## Related References

- [Technical register](../../tdrs/decisions.md).
- [Clean Architecture/code standards](../../tdrs/005-clean-architecture-and-code-standards.md).
- [Repository/contracts](../../tdrs/016-repository-organization.md).
- [General decision scope](../../tdrs/018-general-decisions-review.md).

The owner approved organization on 2026-11-26. No apps were created by that approval; the backend was later delivered under T001. Versions, tables, sessions, security/cache/operations, and feature details were deferred at that stage; later approvals are recorded separately.
