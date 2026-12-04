# T004 — Isolate bootstrap and remove the generator greeting

Created: 2026-12-01
Status: Completed
Delivery: Merged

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

- [Task index](../README.md); dependency: [T003](T003-lint-format.md), delivered and Completed (revalidated 2026-12-03). [T005](T005-logging.md) follows.
- Previous-task review: [T001](T001-backend-workspace-scaffold.md) delivered the starter; [T002](T002-backend-runtime-configuration.md) delivered safe configuration. New delta is the owner-reported entry structure and starter removal; neither Completed task is reopened.
- [Lifecycle](../../../tdrs/021-task-lifecycle-and-completion.md), [code standards](../../../tdrs/005-clean-architecture-and-code-standards.md).

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Entry boundary | Few-line named bootstrap invocation, tested platform/bootstrap unit, JSDoc; APP_* in owning modules | owner answer, 2026-12-01 conversation; TD-066 |
| Safety/history | TD-060 unchanged; preserve Completed T002 and use a linked task | owner answer, 2026-12-01 conversation; TD-063 |
| Starter/order | Remove generator Hello World; follow T003 and precede logging | owner answer, 2026-12-01 conversation; TD-062 |

## Open Questions

None — all planning decisions resolved. The former sole blocker (delivery of T003) was revalidated as resolved on 2026-12-03; see Implementation Record.

## Implementation Record

- Updated: 2026-12-03.
- Entry readiness: Planning baseline was Blocked solely on T003 delivery. Revalidated 2026-12-03: [T003](T003-lint-format.md) is Completed in task and index with independent review recorded and committed (working tree clean at entry); baseline `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test` and `pnpm backend:test:e2e` (6 files, 71/71) each exited 0 under Node v26.13.1. Current source matches the planned Current behavior ([main](../../../../apps/backend/src/main.ts) owns dynamic import, Logger buffer/override/flush, stderr/exitCode and binding flag; AppController/AppService serve `Hello World!`). TD-066/TD-060/TD-064 remain Approved in the [technical register](../../../tdrs/decisions.md) with no conflicting change; no open questions. Task and index set Ready (entry) and then In Progress under TD-063 on 2026-12-03.
- Progress: Implementation delivered by a delegated implementer (Codex CLI, `gpt-6.2-sol`, high effort); lead reviewed the diff and re-ran all gates.
- Changed paths: [main](../../../../apps/backend/src/main.ts) (only import + `await bootstrap()`); new [bootstrap](../../../../apps/backend/src/platform/bootstrap/bootstrap.ts) (`bootstrap`, dynamic AppModule load inside the safe boundary, `enableShutdownHooks` before listen), [startup-failure-message](../../../../apps/backend/src/platform/bootstrap/startup-failure-message.ts) (`startupFailureMessage`), [report-startup-failure](../../../../apps/backend/src/platform/bootstrap/report-startup-failure.ts) (`reportStartupFailure`) with colocated specs; [AppModule](../../../../apps/backend/src/app.module.ts) imports only RuntimeConfigModule; deleted `app.controller.ts`, `app.service.ts`, `app.controller.spec.ts`; adapted [HTTP test](../../../../apps/backend/test/app.e2e-spec.ts) (404), [bootstrap test](../../../../apps/backend/test/bootstrap.e2e-spec.ts) (exported boundary) and [startup test](../../../../apps/backend/test/startup.e2e-spec.ts) (status 404 instead of greeting).
- Acceptance evidence: main-only-delegation → structural unit test in `bootstrap.spec.ts`; TD-060 safety → `startup-failure-message.spec.ts`, `report-startup-failure.spec.ts`, `bootstrap.spec.ts` cleanup-before-diagnostic case, `bootstrap.e2e-spec.ts` never-create/never-listen and built-process invalid PORT/HOST/NODE_ENV, occupied port and invalid host cases; greeting removal → `app.e2e-spec.ts` and built-process cases assert 404 with real DI; successful startup log → SIGTERM startup-log case. All in the lead gate run below.
- Development method: TD-062 order T003 → T004 followed. Characterization Green: `bootstrap.spec.ts` bind/flush ordering and cleanup cases and `test/bootstrap.e2e-spec.ts` passed before and after extraction. Red/Green (implementer): `pnpm --filter backend exec vitest run --config vitest.config.ts src/platform/bootstrap/bootstrap.spec.ts -t 'enables Nest shutdown hooks before listening'` exit 1 (`expected "vi.fn()" to be called once, but got 0 times`) → exit 0 after adding the hook. Starter removal: the implementer's sandbox denied loopback binds (`EPERM`), so Red was observed through a temporary in-process probe through the real Nest HTTP stack (`test/t004-root-probe.e2e-spec.ts`, exit 1 `expected 200 to be 404`) → exit 0 after removal; the probe was deleted and the delivered Supertest case asserts 404.
- Validation/reviews: lead, 2026-12-03, Node v26.13.1: `pnpm lint` 0, `pnpm format:check` 0, `pnpm backend:typecheck` 0, `pnpm backend:build` 0, `pnpm backend:test` 0 (4 files, 39/39), `pnpm backend:test:e2e` 0 (6 files, 71/71), `git diff --check` 0. Independent review (separate reviewer: Antigravity CLI `gemini-4-neon-high`, high effort, read-only, no working-tree change detected) of the full current diff: APPROVED, no blocking findings; reviewer independently ran the six gates plus `git diff --check` (all exit 0; unit 4 files 39/39, E2E 6 files 71/71 including loopback binding and SIGTERM startup-log). Non-blocking: (1) initialization-failure path covered by helper specs rather than a direct `bootstrap()` rejection test — accepted, all branches tested; (2) setup-record "this sandbox" phrasing — corrected to "the implementer's sandbox" (editorial, post-review).
- Documentation: [backend guide](../../../../apps/backend/README.md), new T004 section in the [setup record](../../setup/backend-scaffold.md#bootstrap-cleanup--t004), TD-066 delivery status in [architecture](../../architecture/002-backend-architecture.md), [foundation TDR](../../../tdrs/020-backend-foundation-setup.md) and [technical register](../../../tdrs/decisions.md); decision content unchanged. No PRD, environment-example or runtime-setting change.
- Blockers: None.
- Result: Completed — acceptance criteria, required checks, synchronized documentation and independent review passed; task and index set to Completed automatically under TD-063 on 2026-12-03. Blocked planning status and Ready entry above are entry history.
