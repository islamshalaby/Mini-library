# T002 — Validate backend runtime settings before listening

Created: 2026-11-29
Status: Ready

## What

### Problem

The planned backend needs one authoritative configuration boundary so startup cannot silently use malformed settings or inconsistent environment sources. No executable configuration module exists in the current documentation-only tree.

### Current and desired behavior

Current: no backend/application runtime exists; actual configuration/startup behavior is unavailable. T001 plans the generated runnable base and does not establish validated settings.

Desired: a backend-owned configuration provider loads the optional application `.env` plus higher-priority process variables, applies approved missing-value defaults, validates explicit values with Zod, and prevents listening on invalid configuration with safe diagnostics.

### Example

Illustrative inputs: with no declared runtime values, the future backend starts on `127.0.0.1:3000` in `development`. If its `.env` specifies port `3001` and the process specifies `PORT=4000`, it uses `4000`. If the process instead specifies `PORT=abc`, startup fails before listening and names `PORT` without printing its supplied value or the environment. Today this cannot be observed because application/configuration source is absent. These desired outcomes were explicitly approved in the runtime-settings answer on 2026-11-29; see [TDR-020](../../../tdrs/020-backend-foundation-setup.md#runtime-configuration).

### Scope

- Included: runtime configuration module/provider, Zod validation, approved settings/defaults/loading precedence, bootstrap consumption, safe startup failure, example environment/documentation, and focused tests.
- Excluded: public request/response schemas, shared-contract package, database/mail/cache/logging/security integrations or credentials, business rules, production deployment/network policy, and environment-file secrets management services.

## Why

The owner explicitly included environment setup in the first runnable foundation and approved early validation through `@nestjs/config` with Zod on 2026-11-29. Establishing this before later integrations gives them a consistent configuration boundary while keeping the initial backend independent of external services.

## How

### Architecture consultation

TD-060 approves a backend-private `RuntimeConfigModule` using `@nestjs/config` and Zod. TD-048 requires separate registration and named-only references in every imports array. The owner approved the concrete loading/default/validation rules after consultation; no domain or transport contract changes are needed. Configuration code stays under planned `apps/backend/src/platform/config/`; main owns startup, not integration construction.

### Database impact

Classification: None.

This task loads process/file settings and starts HTTP. It creates no database settings, connection, schema, queries, migrations, records, or persisted business semantics. No external database contents or availability are assumed.

### Technical steps

1. After T001, inspect its real package/ESM/bootstrap/test configuration. Verify latest stable compatible `@nestjs/config` and Zod against official metadata and NestJS/TypeScript/runtime constraints; pin additions exactly and update the single workspace lockfile/setup record under TD-058. Do not replace Zod or add class-validator/Joi.
2. Use the official Nest generator for `platform/config` module creation, recording the actual command. Adapt the generated class to `RuntimeConfigModule`. Planned supporting files are `runtime-config.registration.ts` and `runtime-config.validation.ts`; keep each responsibility separate and within the source/JSDoc constraints.
3. Define the approved schema: absent `PORT` becomes 3000; an explicit port must be a decimal integer from 1 through 65535. Absent `HOST` becomes `127.0.0.1`; explicit empty host is invalid. Absent `NODE_ENV` becomes `development`; explicit values are limited to `development`, `test`, and `production`. Do not replace explicitly empty/invalid settings with defaults or reject unrelated operating-system variables.
4. Configure optional `apps/backend/.env` loading consistently for root/application commands and compiled startup. Process variables override file entries. Declare registration outside all imports arrays, consume it by name inside the owning module, and export the necessary validated provider. Use the selected release's supported Zod/custom-validation integration, preserving the approved behavior rather than copying inline documentation examples.
5. Import `RuntimeConfigModule` by name in AppModule. Read the validated host/port through the provider in bootstrap; do not duplicate raw environment reads/defaults in main. Validate before opening the listener. Reject startup on validation or binding failure; print safe setting names/reasons without configuration values, environment/file dumps, or credentials.
6. Add planned `apps/backend/.env.example` with the three approved nonsecret settings. Ensure real environment files are ignored. Update the T001 setup record and backend instructions with file location, process precedence, defaults, accepted values, root/app launch examples, and explicit host override. Do not add future credential placeholders or frontend/contracts code.
7. Add focused Vitest checks for defaults, valid overrides, malformed/empty/fractional/out-of-range ports, unknown environment values, empty host, and unrelated OS variables. Add application/startup checks proving file/process precedence, validated values reach the listener, invalid settings prevent listening/nonzero process failure, and safe output excludes illustrative sensitive sentinel values. Isolate environment/file fixtures and close applications/listeners so tests do not contaminate each other.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Foundation setup](../../../tdrs/020-backend-foundation-setup.md), [technical register](../../../tdrs/decisions.md), [TDR index](../../../tdrs/README.md) | TD-060 | Updated during planning: selected package/module, exact setting rules/defaults/precedence, failure behavior, and approval source. |
| [Foundation](../../../tdrs/001-project-foundation.md), [backend architecture](../../architecture/002-backend-architecture.md), [validation](../../../tdrs/012-input-validation.md) | TD-048/TD-060 | Updated current configuration guidance and private-schema boundary; the module rule remains unchanged. |
| [Testing](../../../tdrs/010-testing-strategy.md), [code standards](../../../tdrs/005-clean-architecture-and-code-standards.md), [version policy](../../../tdrs/019-dependency-version-policy.md) | TD-017/TD-018/TD-033/TD-058 | No updates required: existing tool, quality, and version policies cover this task. |
| [Security](../../../tdrs/008-security-and-rate-limiting.md), [logging](../../../tdrs/003-logging-and-audit.md), [product index](../../../prds/README.md), [product register](../../../prds/decisions.md), PRD-001 through PRD-005 | Existing requirements | No configuration-driven business/security/logger change: later integrations remain separate. Adapter status is synchronized by T001's planning changes; safe startup diagnostics do not implement Pino or business audit. No product-document updates required. |

### Verification

The checks are planned, not run during planning. Run type checking, build, relevant unit/HTTP suites, and real built-process startup with default/custom/invalid settings. Test precedence using isolated file/process fixtures; confirm invalid configuration produces no listening service and terminates unsuccessfully. Confirm source modules import named references only, environment schemas are backend-private, actual `.env` files are ignored, and failure output omits input values/sentinels. Exercise occupied/invalid binding failure through the actual startup path without claiming schema validation proves reachability.

## Acceptance Criteria

- `RuntimeConfigModule` owns `@nestjs/config`/Zod configuration with separate registration and named-only imports; bootstrap consumes validated provider values.
- Missing-value defaults, allowed settings, optional app-local file loading, and process precedence match TD-060/TDR-020.
- Explicit invalid/empty settings fail before listening with safe setting-specific diagnostics; unrelated OS variables do not prevent startup.
- Development/root/app/compiled commands resolve configuration consistently, and bind failures fail startup.
- Tests demonstrate defaults, overrides, precedence, invalid settings, safe output, and actual startup behavior with isolated fixtures and cleanup.
- The example file/setup record are accurate, real environment files are ignored, versions are pinned/recorded, and no external integration or public contract package is introduced.

## Sources and Related Tasks

- [Task index](../README.md).
- Dependency: [T001 — Backend workspace/scaffold](T001-backend-workspace-scaffold.md), which must be implemented before adding configuration code.
- [TDR-020](../../../tdrs/020-backend-foundation-setup.md), especially Runtime Configuration/Module and Bootstrap Boundaries: explicit approved design and official references.
- [Backend architecture](../../architecture/002-backend-architecture.md), TD-048/TD-051: integration ownership, separate setup, and bootstrap boundary.
- Previous-task review: recursively checked the empty task tree/index before allocation. No earlier configuration plan or implementation existed. T001 supplies the executable base; this task addresses validated settings and does not duplicate generator/build ownership.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Integration | Backend-private `RuntimeConfigModule` using `@nestjs/config` with Zod; stop on invalid settings. | Owner's configuration-method answer, 2026-11-29 conversation; TD-060. |
| Settings/loading | PORT 3000/integer 1–65535; HOST 127.0.0.1; NODE_ENV development/test/production, default development; optional app `.env`, process priority. | Owner's runtime-settings answer, 2026-11-29 conversation; TD-060. |
| Boundaries | Runtime settings only; later integrations supply their own reviewed settings. | Owner's first-phase and configuration answers, 2026-11-29 conversation. |
| Quality/releases | Existing strict TypeScript, JSDoc, file limit, test tools, named-only imports, and verified latest stable pins remain. | TD-012/TD-017/TD-018/TD-033/TD-048/TD-058. |

## Open Questions

None — all planning decisions resolved. Actual release compatibility must still be verified before implementation; any new conflict must be consulted on rather than bypassed.
