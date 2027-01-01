# Backend Architecture

Status: General backend organization approved on 2026-11-26 under TD-049/TD-050/TD-051. TD-048 already approves the module/imports rule. Detailed operation/file examples are illustrative and designed with implementation.

Updated: 2026-11-26.
Foundation planning update: 2026-11-29, TD-059/TD-060.

This document covers `NestJS`. The [overview](001-project-overview.md) defines repository/contracts; [frontend architecture](003-frontend-architecture.md) covers React.

The first runnable foundation uses Express and ESM under TD-059. TD-060 selects `RuntimeConfigModule` with `@nestjs/config` and Zod, app-local optional `.env` loading, process priority, and validated runtime settings before listening. [TDR-020](../../tdrs/020-backend-foundation-setup.md) records the concrete defaults/failure rules. T001 is Completed and delivered; see the [setup record](../setup/backend-scaffold.md). T002's configuration is implemented; its lifecycle status and review evidence are recorded in [the task](../Tasks/backend/T002-backend-runtime-configuration.md). No application was generated during the historical planning pass. Logging, HTTP security headers and database connectivity are delivered. Cache, mail, the remaining security controls and business modules remain future work.

## 1. Approved Rule: Every Module

**Every project imports array contains named references to ready modules only.** This includes AppModule, feature/integration modules, and project-created DynamicModules.

Do not inline forRoot/forRootAsync/register/registerAsync calls, configuration objects, or factories in any imports array. Define integration setup in a named location; its owning module consumes that reference, and other consumers import the owning module by name.

This applies to database, logging, caching, mail, configuration, throttling, and similar setup/connection/provider-registration integrations, not only database or the root module.

This is a stricter project convention, not a NestJS restriction: official NestJS permits dynamic registration calls in imports. We separate them at the owner's direction while retaining official modules/DI mechanisms.

### Consumption Example

Illustrative only; file imports and unrelated providers are omitted. No application code was created:

```typescript
@Module({
  imports: [DatabaseModule, AppCacheModule],
})
export class CatalogModule {}
```

The same rule applies to AppModule and every other module. A shorter imports list does not justify moving configuration into another consumer.

### Where Library Setup Lives

| Proposed location | Responsibility |
| --- | --- |
| `platform/database/database.module.ts` | Register/export the database provider |
| `platform/database/database.providers.ts` | Prisma provider construction, injected configuration, connection lifecycle when separation helps |
| `platform/cache/cache.registration.ts` | Define cache-library registration outside imports arrays |
| `platform/cache/cache.module.ts` | Consume named registration and export the needed service/module |
| `platform/config/` | Runtime configuration/validation, with specialized configuration files when useful |

A registered DynamicModule can be exported as a reference such as registeredNestCacheModule and consumed as follows:

```typescript
@Module({
  imports: [registeredNestCacheModule],
  exports: [NestCacheModule],
})
export class AppCacheModule {}
```

Registration producing that reference is outside imports. Any imports arrays within it also use named references. The reference can hold a DynamicModule or library API return value; it need not be a class.

Moving registerAsync into a constant does not delay the registration call itself. Read connection settings through the injected configuration provider at actual initialization; do not connect or read credentials inside an imports-construction expression. Configuration-source bootstrap belongs to the configuration module's official mechanism.

Registration files must not import their consumer module, avoiding cycles. Final names/files follow integration implementation; named-only imports and separated responsibilities are binding.

### Configuration and Exports

- Database credentials come from environment/secrets through configuration, never hardcoded or logged.
- Integration modules export required providers/tokens or re-export imported modules as appropriate. Consumers import the module and inject its exported service.
- Importing DatabaseModule in AppModule does not automatically expose it to every feature. Each consumer imports its dependency unless an intentional justified global mechanism exists.
- Consumers do not recreate connections or Prisma Clients. Manage a shared provider per backend process.
- Pure libraries/helpers do not require modules merely for use. Historical T002 put imperative startup/lifecycle wiring in main, and historical TD-066 (delivered by T004) moved that imperative `bootstrap()` into `platform/bootstrap/bootstrap.ts`. Current **TD-072** (2026-12-03, delivered by T010) returns a concise exported `bootstrap()` to `main.ts` composed strictly of named stage calls inside an isolated safe startup boundary (`runStartupSafely`), while tested `platform/bootstrap/` owns cohesive stage functions (including reusable `configureApplication(app)`), safe failure/boundary plumbing, and direct-entrypoint detection — not feature integration setup; TD-060 safety remains unchanged.

## 2. NestJS Foundations

Group related responsibilities in feature modules with explicit imports/exports and DI. Export only what consumers need; justify global modules. See [NestJS modules](https://docs.nestjs.com/modules).

The four layers and platform/shared names are project-approved responsibility organization, not folders imposed by NestJS.

## 3. Approved Backend Layout

Paths are relative to `apps/backend/`; documentation does not create them.

| Path | Responsibility |
| --- | --- |
| `src/main.ts` | Concise exported `bootstrap()` composing named `platform/bootstrap/` stage calls inside `runStartupSafely` with guarded direct execution (TD-072, delivered by T010; historical T004 delegation to `platform/bootstrap/bootstrap.ts` superseded) |
| `src/platform/bootstrap/` | Tested cohesive startup-stage functions (`createApplication`, reusable `configureApplication`, `startHttpServer`, `activateStartupLogger`), safe startup boundary/failure helpers, and entrypoint guard, with JSDoc (TD-072, delivered by T010; files `application-stages.ts`, `run-startup-safely.ts`, `run-if-main-module.ts`, `startup-failure-message.ts`, `report-startup-failure.ts`) |
| `src/platform/http/` | Planned HTTP setup, APP_PIPE/APP_FILTER and only permitted no-equivalent platform API/type bridge |
| `src/platform/health/` | Terminus liveness/readiness, using shared database provider |
| `src/app.module.ts` | Compose ready named modules |
| `src/modules/identity/` | Accounts/authentication/activation/recovery |
| `src/modules/catalog/` | Titles/authors/categories/copy definitions |
| `src/modules/circulation/` | Loans/returns/fines/payments/waivers |
| `src/platform/` | Technical integrations/modules |
| `src/shared/` | Proven reusable framework-independent types/helpers |
| `prisma/` | Multi-file schema and migration history |
| `test/` | Integration/HTTP tests and fixtures |

Loan-related money initially remains in circulation: return freezes the fine and debt influences eligibility. Reconsider independent billing only when it has a distinct responsibility.

### Integration Modules

| Under platform | Owning module | Integration |
| --- | --- | --- |
| `config/` | `RuntimeConfigModule` | Runtime settings/validation; distinguishes it from the library ConfigModule |
| `database/` | `DatabaseModule` | Prisma/PostgreSQL connection |
| `logging/` | `LoggingModule` | Pino/nestjs-pino |
| `cache/` | `AppCacheModule` | @nestjs/cache-manager/cache-manager |
| `mail/` | `MailModule` | Mail transport when designed |
| `rate-limiting/` | `RateLimitingModule` | @nestjs/throttler |
| `http/` | Planned HttpModule | Nest StandardSchemaValidationPipe APP_PIPE, Problem Details APP_FILTER, prefix/versioning, parsers, security headers and HTTP bridges |
| `health/` | `HealthModule` | @nestjs/terminus process liveness and shared DB readiness |

`RuntimeConfigModule` and its runtime-only setup are delivered under TD-060. TD-064–TD-072 approve the bootstrap responsibilities delivered by T004 and T010 and the planned HTTP, LoggingModule, DatabaseModule and HealthModule responsibilities below; cache/mail/rate-limiting wrapper details remain proposals. [TDR-023](../../tdrs/023-sessions-and-sign-in.md) approves server-side sessions with `@nestjs/authentication` and a daily `@nestjs/schedule` task (TD-076 through TD-081); neither is implemented. Redis is not approved. The mail provider and its operational configuration remain for their areas.

### Approved Foundation Continuation — TD-064–TD-072

Owner answers, 2026-12-01 and 2026-12-03 conversations: complete scaffolding in [T003 → T004 → T010 → T005 → T006 → T007 → T008 → T009 order](../Tasks/README.md). T003, T004, T010, T005 (Merged, PR #1) and T006 (Merged, PR #2, 2026-12-08) are Completed; T007 (Merged, PR #3, 2026-12-26) is also Completed; T008 was groomed on 2026-12-26 with owner-approved Prisma 8, implemented the same day and is Completed (Merged, PR #4); T009 was groomed and implemented on 2026-12-28 and is Completed (Merged, PR #5). Preserve Completed T002 and T004; T004 and T010 are linked TD-063 cycles for owner-reported issues after prior completions.

Use NestJS abstractions whenever available: route parameter decorators (`@Body`, `@Param`, `@Query`, `@Headers`, `@Ip`), createParamDecorator, ExecutionContext/ArgumentsHost, HttpAdapterHost, HttpException family, Nest Logger interface, ConfigService, APP_* providers, lifecycle hooks, enableShutdownHooks and @nestjs/testing. Only when Nest has no equivalent may platform/Express APIs or types appear, exclusively in platform/http and never feature modules. Inner domain/application code remains framework-independent. T003 enforces restricted Express imports and the 500-line rule with ESLint flat config/typescript-eslint, plus Nest-style Prettier; JSDoc remains mandatory.

Historically, T004 delivered a delegation-only `main.ts` under TD-066. On 2026-12-03, **TD-072** (delivered by T010) superseded TD-066's entry/bootstrap structure: `main.ts` defines and exports the concise `bootstrap()` composed strictly of cohesive named stage functions inside an isolated safe startup boundary (`runStartupSafely`), guarded for direct execution so tests import `bootstrap` without side effects. Tested `platform/bootstrap/` owns stage implementations (`createApplication`, reusable `configureApplication` for runtime and E2E tests, `startHttpServer`, `activateStartupLogger`), safe failure/boundary plumbing, and entrypoint detection; no raw process handling, dynamic import, `NestFactory.create` options, `ConfigService` reads, `Logger` juggling, `try/catch`, or binding flags appear in `main.ts`. Preserve configuration evaluation inside the safe boundary and TD-060 no-value diagnostics/fail-before-listen/bind-failure behavior. Once logging exists, use official nestjs-pino `bufferLogs` + `app.useLogger(app.get(Logger))`; module-owned `APP_*` providers replace global enhancer wiring in `main.ts`.

LoggingModule owns Pino registration (pretty development/JSON otherwise), validated LOG_LEVEL default info, UUID X-Request-Id acceptance/generation/echo and redaction. HTTP uses that identity in RFC 9457 errors with requestId/errors extensions, hides internal 5xx details, applies built-in Zod StandardSchemaValidationPipe and global api prefix/URI v1. Under the 2026-12-07 and 2026-12-21 refinements, LoggingModule exports its single pino-http middleware (nestjs-pino `useExisting: true`), and named HTTP setup (`configureHttp`) mounts `HTTP_LOGGING_MIDDLEWARE` → `app.useSecurityHeaders()` (no Helmet) → `app.enableCors(...)` with validated `CORS_ORIGINS` (TD-085 removes this step in [T026](../Tasks/backend/T026-remove-cors-setting.md)) → Nest `useBodyParser` for JSON/urlencoded `BODY_LIMIT` → global prefix/versioning; HttpModule adds a root `onModuleInit` 404 fallback so every unmatched path reaches the singleton Problem Details filter. New settings remain backend-private; see [TDR-020](../../tdrs/020-backend-foundation-setup.md).

DatabaseModule owns a shared Prisma 8 client with lifecycle hooks; repo Compose supplies separate dev/test PostgreSQL databases. DATABASE_URL is required secret/no default; failed connectivity prevents listening with safe diagnostics. Contract sources live in `apps/backend/prisma/` and emit into `apps/backend/src/platform/database/generated/`; they hold no business models/migrations in this phase; TD-055 is implemented with features. From T008 onward development startup needs the Compose development DB; startup tests/E2E need only the isolated Compose test DB. HealthModule reuses that client: /health/live reports process up, /health/ready pings DB and returns safe 503 when unavailable, outside api prefix and versioning. Health errors retain safe Problem Details; no internal DB details leak.

## 4. Feature Internals

### What a Feature Means

- Related capabilities for one area, such as identity, catalog, or circulation.
- Keep each feature's files together, then separate responsibilities internally.
- The recognized organization is **Feature-based Organization**.
- Its internal separation follows **Clean Architecture**.
- One application containing multiple modules is a **Modular Monolith**.

### Example: Circulation

This module owns loans, returns, fines, and payments. The following are responsibilities inside one module, not four separate modules. Create approved folders when they serve actual work.

### Domain: Business Rules

`domain/`

- Defines borrowing eligibility and due-date calculation.
- Calculates overdue days/fines under approved rules.
- Receives facts and returns results independently of web requests/storage.
- Example: due at the end of day 15, confirmed return day 18 of the same month, three overdue days, EGP 15. Fetching dates is outside this rule.

### Application: Operation Orchestration

`application/`

- Implements a use case such as confirm-return.
- Requests loan facts through an agreed storage port.
- Checks loan state/applicable rules, requests fine calculation, and requests return/fine persistence together with the required guarantees.
- Returns a result independently of SQL or web-response shape.
- Example steps: load the loan, ensure it remains open/eligible for the operation, calculate the return fine, request atomic save, return the outcome.

### Infrastructure: External Tool Implementation

`infrastructure/`

- Implements required persistence ports.
- Reads/writes database data with explicit field selection.
- Executes the transaction that preserves return/fine atomicity.
- Owns connection/query/concurrency details under the operation design.
- Prisma is the approved data-access tool.
- Example: use the shared connection provider, perform transactional persistence, and return only necessary facts to application logic.

### HTTP Presentation: Requests and Responses

`presentation/http/`

- Receives return-confirmation requests.
- Applies shape validation, authentication, and authorization at the web boundary.
- Maps requests into operation inputs, invokes confirm-return, and maps results into public responses.
- Leaves fine calculations and SQL to their owning responsibilities.
- Example handler file: `returns.controller.ts`.

### Module: Composition

`circulation.module.ts`

- Registers required pieces and binds storage ports to database adapters.
- Imports named integration modules only.
- Defines public exports.
- DatabaseModule owns the shared connection; circulation persistence uses it; the feature module wires return orchestration to that adapter.

### Ports: Required Capabilities

`application/ports/`

- Internal agreements defining the operation's data/behavior needs without coupling it to a storage library.
- Example: load a loan and save its return/fine with all-or-nothing guarantees.
- Persistence adapters satisfy these agreements.
- These internal ports are not shared backend/frontend HTTP request/response contracts.

### Illustrative Files

No source files were created and detailed operation design is not final:

| File | Responsibility |
| --- | --- |
| `domain/calculate-late-fine.ts` | Fine rule |
| `application/confirm-return.use-case.ts` | Confirm-return orchestration |
| `application/ports/loan-store.port.ts` | Required read/save agreement |
| `infrastructure/persistence/prisma-loan-store.ts` | Prisma-backed storage implementation |
| `presentation/http/returns.controller.ts` | Web input/output mapping |
| `circulation.module.ts` | Composition/DI wiring |

### Where a Change Belongs

- Fine formula: domain rules.
- Confirm-return steps: application orchestration.
- Query/save mechanics: persistence implementation.
- Request/response shape: web presentation.
- Test each responsibility's behavior and then their collaboration.

### Dependency Direction

Arrows represent imports/dependencies, not request execution order:

```mermaid
flowchart TD
    M["feature.module.ts"] --> P["presentation"]
    M --> A["application"]
    M --> I["infrastructure"]
    P --> A
    A --> D["domain"]
    I --> A
    I --> D
```

- Rules/orchestration remain independent of framework/storage libraries.
- Web transport schemas and validation stay at outer boundaries.
- Framework wiring occurs at module composition; setup definitions stay outside imports arrays.
- Layering does not require empty folders or a wrapper for every simple read.

[NestJS custom-provider wiring](https://docs.nestjs.com/fundamentals/custom-providers).

## 5. Ownership, Communication, and Shared Code

- Each business module owns its writes and exports a narrow interface. Do not bypass it through another feature's internal repositories.
- NestJS exports govern provider visibility; TypeScript import boundaries need suitable checks. Do not force broad index.ts barrels. Address cycle causes before forwardRef.
- Catalog owns registered-copy metadata; circulation owns occupancy. Availability is a composed query; an adapter can read selected fields across tables without owning their writes. Place it with catalog-flow design.
- Coupled actions such as return/fine finalization succeed/fail together. Design transactions/locks per operation; Prisma types must not leak into domain/application.
- Explicit select applies to records, relations, and returned writes. SQL names columns and safely passes values.
- Platform does not import business modules. For example, an identity adapter implements activation-mail capability using platform mail transport.
- Identity-related guards/decorators belong in identity presentation. Use cases receive needed actor facts, not NestJS Request objects.
- Shared holds genuinely reusable independent code. Fine rules stay in circulation even when multiple operations use them.
- Prisma file splitting does not require one NestJS module per schema file.

## 6. Quality and Phase Boundaries

Domain/application tests stay near source; persistence/HTTP integration tests live within the app. Approved tools remain Vitest, @nestjs/testing, Supertest, with the 500-line limit and meaningful JSDoc for service/handler functions.

Later setup uses official Nest CLI. No application/packages were created during documentation. Module boundaries, folders/layers, and imports rules are approved; illustrative filenames/implementation details follow the relevant area.

## References

External sources reviewed on 2026-11-25; pin versions at setup.

- [NestJS modules](https://docs.nestjs.com/modules).
- [Dynamic modules](https://docs.nestjs.com/fundamentals/dynamic-modules).
- [Configuration](https://docs.nestjs.com/techniques/configuration).
- [Custom providers](https://docs.nestjs.com/fundamentals/custom-providers).
- [Circular dependencies](https://docs.nestjs.com/fundamentals/circular-dependency).
- [Caching](https://docs.nestjs.com/techniques/caching).
- [Code standards](../../tdrs/005-clean-architecture-and-code-standards.md).
- [Select policy](../../tdrs/013-data-selection-and-query-bounds.md).
- [Approved fine calculation](../../tdrs/017-financial-data-and-fine-calculation.md).
