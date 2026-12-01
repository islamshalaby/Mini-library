# T004 — Isolate bootstrap and remove the generator greeting

Created: 2026-12-01
Status: Blocked

## What

### Problem

After Completed T002, the owner reported that the [entry file](../../../../apps/backend/src/main.ts) contains orchestration unfit for a core entry point: dynamic import, manual Logger buffer/override/flush manipulation, stderr/exitCode handling and binding-state branching. The generated greeting remains wired into [AppModule](../../../../apps/backend/src/app.module.ts).

### Current and desired behavior

Current: one entry file owns safe startup and listening; [AppController](../../../../apps/backend/src/app.controller.ts) and [AppService](../../../../apps/backend/src/app.service.ts) serve `Hello World!`. Desired: main only invokes a named bootstrap function; tested platform bootstrap owns orchestration and unchanged TD-060 safety. Remove the starter controller/service and greeting-specific tests, not configuration/boot coverage.

### Example

Today `GET /` returns the generated greeting and importing main executes all startup logic. After this task, main imports and invokes the named bootstrap function in a few lines, `GET /` no longer returns the greeting (404), and illustrative `PORT=SENTINEL_9f3k` still fails before listening with no supplied value in diagnostics. Sources: [main](../../../../apps/backend/src/main.ts), [startup tests](../../../../apps/backend/test/startup.e2e-spec.ts), TD-060/TD-066. Delivery of T003 is the only prerequisite blocker; desired behavior is settled.

### Scope

- Included: entry-point cleanup, tested bootstrap boundary with JSDoc, removal of generator greeting and its dedicated tests, retained startup/configuration coverage.
- Excluded: changing TD-060 rules, installing logging early, business endpoints, HTTP policy/security/database/health implementation.

## Why

The owner explicitly reported this new maintainability problem after T002 completion while requesting a clean foundation for business logic. TD-063 requires a new linked task, not modification of T002's Completed record.

## How

### Architecture consultation

Owner answer, 2026-12-01 conversation approves TD-066: planned `apps/backend/src/platform/bootstrap/bootstrap.ts` owns startup, with safe-failure helpers/tests split by responsibility. Main contains only import/invocation. Use Nest APIs under TD-064; ConfigService supplies validated settings, lifecycle hooks/`enableShutdownHooks` handle lifecycle, and global enhancers belong to owning modules as APP_* providers. T005 later adopts official nestjs-pino `bufferLogs` + `app.useLogger(app.get(Logger))`; T004 must not pretend that dependency is already available. Low-level process failure handling, where necessary, is isolated and tested rather than left in main; HTTP-platform escape hatches stay in platform/http.

### Database impact

Classification: None.

This is startup/refactoring and starter removal only: no connection, query, schema, data, migration, transaction or retention change. Database startup dependency begins in T008, not here.

### Technical steps

Construction-order rationale under TD-062: reuse owner-approved T003 → T004 → T005 → T006 → T007 → T008 → T009. T003 establishes enforcement; preserve safety with characterization before moving the entry boundary, then remove the greeting so later HTTP tests do not depend on generator behavior.

1. Revalidate delivered T003 and T002's actual source/tests. Characterize safe validation, pre-listen rejection, bind failure, successful logging and cleanup before protected refactoring. Do not manufacture Red for unchanged behavior.
2. Extract named bootstrap and narrow failure-handling units into planned `apps/backend/src/platform/bootstrap/`, with colocated unit tests. Preserve configuration evaluation within the safe error boundary; do not introduce an eager AppModule import that leaks validation errors before the catch. Replace main with only the named call; no dynamic import, logger juggling, raw process handling or binding flag there.
3. Keep TD-060 diagnostics value-free, fail before listening on invalid configuration and fail startup on bind errors. Exercise lifecycle cleanup and shutdown through Nest hooks. Keep source files within 500 lines and meaningful operation JSDoc; module imports remain named-only under TD-048.
4. Write a failing HTTP example for absence of the greeting, then remove AppController/AppService and dedicated starter unit assertions. Adapt [HTTP tests](../../../../apps/backend/test/app.e2e-spec.ts) to retain real AppModule/RuntimeConfigModule DI and assert 404, not add a replacement business or health route.
5. Adapt [bootstrap tests](../../../../apps/backend/test/bootstrap.e2e-spec.ts) to the exported boundary and retain never-listen proof. Replace greeting checks in built-process tests with binding/404 evidence without weakening environment precedence, secret-sentinel, close-before-output and cleanup assertions.
6. Update setup/backend instructions at implementation to describe the new entry boundary and absence of a root endpoint. No new runtime settings or environment-example entries.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Foundation](../../../tdrs/020-backend-foundation-setup.md), [architecture](../../architecture/002-backend-architecture.md), [technical register](../../../tdrs/decisions.md) | TD-066/TD-060 | Updated: main delegation and platform bootstrap; historical main ownership retained as history, safety unchanged. |
| [TDR index](../../../tdrs/README.md), [Engineering](../../README.md) | Continuation phase | Updated: new linked planning cycle and not-yet-implemented scope. |
| [PRD index](../../../prds/README.md), [product register](../../../prds/decisions.md), PRD-001–005 | Product scope | No updates required: generator greeting is not a product endpoint; no product rule changes. |
| [T002](T002-backend-runtime-configuration.md), [setup record](../../setup/backend-scaffold.md), [testing](../../../tdrs/010-testing-strategy.md) | Completed history; TD-061 | No updates required during planning: preserve T002; setup remains accurate for delivered code until implementation. |

### Verification

Planned TD-061 cycles: characterization may begin Green for safety-preserving extraction; starter-route removal and any new lifecycle behavior need meaningful Red before each change, then minimum Green/refactor. Bounded test enablement is only the minimum harness; no generator recreation or artificial failing import. Unit tests cover bootstrap outcomes, HTTP tests cover real DI/404, built-process tests retain safe invalid configuration, occupied port, invalid host, startup logs and complete output capture after close. Check main structurally for delegation only and no global enhancers.

Run `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test`, `pnpm backend:test:e2e`. These are future checks, not planning results; retain existing fixed-port/Linux test limits until legitimately addressed.

## Acceptance Criteria

- Main contains only the named bootstrap invocation and import; tested platform bootstrap has meaningful JSDoc and preserves all TD-060 safety behavior.
- AppController/AppService/greeting-specific tests are removed; real boot/config tests remain and root returns no greeting.
- Successful startup still logs; invalid configuration and bind errors cannot leak values or succeed silently.
- No premature logging/HTTP/database/health feature is added; named-only imports, Nest-first and 500-line rules hold.

## Sources and Related Tasks

- [Task index](../README.md); dependency: [T003](T003-lint-format.md), not delivered. [T005](T005-logging.md) follows.
- Previous-task review: [T001](T001-backend-workspace-scaffold.md) delivered the starter; [T002](T002-backend-runtime-configuration.md) delivered safe configuration. New delta is the owner-reported entry structure and starter removal; neither Completed task is reopened.
- [Lifecycle](../../../tdrs/021-task-lifecycle-and-completion.md), [code standards](../../../tdrs/005-clean-architecture-and-code-standards.md).

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Entry boundary | Few-line named bootstrap invocation, tested platform/bootstrap unit, JSDoc; APP_* in owning modules | owner answer, 2026-12-01 conversation; TD-066 |
| Safety/history | TD-060 unchanged; preserve Completed T002 and use a linked task | owner answer, 2026-12-01 conversation; TD-063 |
| Starter/order | Remove generator Hello World; follow T003 and precede logging | owner answer, 2026-12-01 conversation; TD-062 |

## Open Questions

None — all planning decisions resolved. Sole blocker: delivery of T003. Revalidate its delivery before setting this task and index Ready.
