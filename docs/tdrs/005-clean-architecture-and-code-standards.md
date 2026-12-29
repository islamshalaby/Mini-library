# Clean Architecture and Code Standards

Document: TDR-005.

Last updated: 2026-12-29.

Related decisions: TD-016, TD-017, TD-018, TD-036, TD-048, TD-051, and TD-052.

## Owner-Approved Requirements

- Apply Clean Architecture in backend and frontend.
- No source file may exceed 500 lines.
- Document every service or operation-handling function with meaningful JSDoc.
- Every database record read explicitly selects its fields, including relations, under the [data-access policy](013-data-selection-and-query-bounds.md).

These requirements are independent of NestJS/frontend-library selection and remain binding as tools are chosen. They are implementation requirements, not a completed architecture audit. Architecture approval does not mean source code has been created.

## Architecture Principle

Separate responsibilities and point dependencies toward application rules so inner logic does not depend on database, web, or presentation frameworks. File length/documentation are additional quality rules, not proof of Clean Architecture.

The responsibility map below illustrates the principle. Feature/layer organization is approved in backend/frontend architecture documents; registration and operation details follow implementation design.

| Responsibility | Backend | Frontend |
| --- | --- | --- |
| Domain | Independent loan/fine rules and models | Framework-independent models/functions where needed |
| Application | Orchestrate use cases through persistence/mail contracts | Orchestrate complex interactions when needed without duplicating backend authority |
| Tool integration | Persistence, mail, password hashing | Backend client and mappings where needed |
| Presentation | Map web requests into use-case inputs | Components/pages and routing/data/rendering integration |

### Separation Rules

- Domain rules do not import NestJS, Prisma, React, or styling/component libraries.
- Prisma models and HTTP request objects do not leak into domain contracts.
- Wire frameworks at boundaries/composition roots, not inside fine calculations or borrowing eligibility.
- Separate network calls from visible frontend components and complex handlers from rendering.
- React/TanStack Query components/hooks belong where those tools are known; importing them into a purported independent domain breaks that separation.
- Backend rules remain authoritative for loan limits, fines, and permissions even when the frontend displays eligibility.
- Add contracts/layers for real separation or testable behavior. Do not force wrappers for pure libraries, a use case per trivial read, or empty layer directories. Backend integrations needing connections/configuration/provider registration require named modules under TD-048. Every NestJS imports array, including integration modules, contains named references only; setup/registration definitions are outside it. See [backend architecture](../Engineering/architecture/002-backend-architecture.md).

## File Limit

- Approved maximum: 500 lines. Historically proposed counting included comments, documentation and blank lines; TD-065 now enforces max-lines without skip exemptions for this scope.
- Split by responsibility before exceeding the limit, with meaningful filenames.
- Do not compress formatting or arbitrarily move code into a helper merely to bypass the check.
- Approved setup enforcement from 2026-12-01: ESLint `max-lines` at 500 under TD-065; no skip-comments/skip-blank-lines exception is approved.
- Generated-code exemptions require explicit decisions; manually editing generated output is not a solution. One exemption is approved (owner answer, 2026-12-26 T008 grooming): the Prisma 8 output directory `apps/backend/src/platform/database/generated/`, holding only the generated `contract.json` and `contract.d.ts`, is excluded from ESLint and Prettier. Commit both files and regenerate them from the contract source; never edit them by hand. No other generated path is exempt.

## Function Documentation Quality

Scope includes services, use cases, request handlers, frontend operation handlers, backend-client functions, and any function handling an operation as described by the owner.

Document purpose, inputs, return value, and relevant errors, side effects, or important rules. Use `@param`, `@returns`, and `@throws` when useful rather than mechanically repeating TypeScript types or function names.

For example, handover documentation should explain that it starts the loan, checks member eligibility/copy availability, and may reject concurrent conflicts. Comments must not claim behavior the code does not enforce.

Proposed enforcement combines appropriate documentation linting and semantic code review; comment presence alone does not ensure quality.

## Approved Nest-first Rule and Tooling — TD-064/TD-065

Owner answer, 2026-12-01 conversation: always use NestJS abstractions when available: `@Body`, `@Param`, `@Query`, `@Headers`, `@Ip`, `createParamDecorator`, `ExecutionContext`/`ArgumentsHost`, `HttpAdapterHost`, HttpException family, Nest Logger interface, ConfigService instead of process.env, `APP_PIPE`/`APP_FILTER`/`APP_INTERCEPTOR`/`APP_GUARD`, lifecycle hooks, `enableShutdownHooks`, and `@nestjs/testing`. Keep domain/application independent of frameworks as already required; Nest-first governs framework-facing code, not adding Nest dependencies to inner rules.

Only where Nest has no equivalent may platform (Express) APIs/types be used, and only within `apps/backend/src/platform/http/`; never feature modules. There is no blanket exception for other platform directories or a substitute Express Request type in feature contracts.

[T003](../Engineering/Tasks/backend/T003-lint-format.md) implemented ESLint flat config + typescript-eslint + Prettier in Nest style, workspace lint/format scripts, `max-lines` 500 and `no-restricted-imports` for `express` (including type-only imports and all subpaths) outside platform/http on 2026-12-03; see the [setup record](../Engineering/setup/backend-scaffold.md#lint-and-formatting--t003). Meaningful JSDoc still needs semantic review. Historically, approval superseded TDR-020's earlier unapproved-tool exclusion only for this named scope; the decision itself installed no tools.

Historical enforcement questions about counting and tool choice are resolved for this scope by max-lines without skip exemptions and the named tool set. Generated-file exemptions stay limited to the Prisma output directory approved on 2026-12-26 (see [File Limit](#file-limit)); do not silently add others. T008 configured that exclusion in `eslint.config.mjs` and `.prettierignore`. No separate JSDoc plugin or security-certification claim is approved.

### Frontend coverage

Owner answers, 2026-12-29 conversation. [T012](../Engineering/Tasks/frontend/T012-frontend-scaffold.md) will extend the same ESLint, Prettier and `max-lines` 500 rules to `apps/frontend` and add `eslint-plugin-react-hooks` for it. This plugin reports misuse of React Hooks that TypeScript accepts. No accessibility lint plugin is approved.

TD-064 governs the NestJS backend. The frontend server is a separate Express program, so Express imports are also allowed in `apps/frontend/server/`, and nowhere else in the frontend. The backend boundary does not change.

`apps/frontend/build/` and `apps/frontend/.react-router/` are uncommitted build output, ignored in the same way as `apps/backend/dist/`. The rule for committed generated source stays: only the Prisma output directory is exempt. Copied shadcn/ui components are owned source and follow every rule.

## Reference

- [Robert C. Martin: Clean Architecture and dependency direction](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html), reviewed on 2026-11-24.

## Task-specific Construction Order — TD-062

Approved by the owner on 2026-11-30 after explaining question 2. Propose and explain the construction order in each task's How: which approved behavior/boundary is built first and how the remaining pieces connect. Obtain approval as part of the plan before execution. Reuse exact applicable prior approvals; do not ask again about every file/function or an already-approved task sequence.

There is no universal top-down/bottom-up default. Choose a concrete proposed order based on the problem, existing boundaries, dependencies, and verification needs, then consult the owner about unsettled consequential choices. Either order follows [TD-061 behavioral TDD](010-testing-strategy.md#approved-development-method--td-061). Construction order does not change the approved Clean Architecture dependency direction or authorize new layers, contracts, tools, or scope.

This records approval of the planning process, not blanket approval of every future proposed sequence. [TD-063](021-task-lifecycle-and-completion.md) separately approves task lifecycle, independent review and automatic completion. Independent continuation during unresolved drift remains a pending workflow question.
