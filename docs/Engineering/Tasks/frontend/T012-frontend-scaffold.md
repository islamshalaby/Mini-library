# T012 — Create a frontend workspace that serves server-rendered pages

Created: 2026-12-29
Status: Ready
Delivery: —

## What

### Problem

The project has no frontend. `apps/frontend` does not exist, and nothing can show a page to a visitor or run a frontend test.

### Current and desired behavior

Current: the workspace holds only the [backend](../../../../apps/backend/package.json). It returns JSON, not pages. The lint and format commands in the [root manifest](../../../../package.json) cover only `apps/backend`.

Desired: `apps/frontend` is an officially generated React Router application with strict TypeScript. Its own small server sends a complete HTML page in the first response, both in development and from the built application. The repository's code rules and tests cover it.

### Example

- Starting state: a fresh clone with dependencies installed. The backend is not needed.
- Action: run `pnpm frontend:build` and `pnpm frontend:start`, then request `http://127.0.0.1:5173/`.
- Current behavior: the commands do not exist.
- Approved desired outcome: a 200 response whose HTML already contains the page's text, before any JavaScript runs. With `PORT=abc`, the server stops before listening and its message names `PORT` without repeating `abc`.
- Sources: [TDR-022](../../../tdrs/022-frontend-foundation-setup.md#server-and-runtime-settings--td-074); owner answers, 2026-12-29 conversation.

### Scope

- Included: official generation, exact version pins, the server with its settings and safe failures, test setup, lint and format coverage, workspace commands, and setup documentation.
- Excluded: languages and the final `/` redirect (T013), design tokens and components (T014), shell and error pages (T016), security headers (T017), backend calls, `packages/contracts/`, React Hook Form, sessions, access logs and deployment images.

## Why

Every later frontend task needs a running, tested application. The owner chose the frontend foundation as the next area (owner answer, 2026-12-29 conversation). Server-side rendering is needed because book pages must appear in search engines from version one (D-028).

## How

### Architecture consultation

React Router Framework with server-side rendering is approved in TD-014, and the frontend stays a separate application (TD-041). TD-074 adds the server choice: our own Express server from the official `node-custom-server` template, instead of `react-router-serve`.

The template has two parts that run differently, and this must be kept:

| Part | Runs through | Consequence |
| --- | --- | --- |
| Launcher, planned `apps/frontend/server/main.ts` with its settings module | Node directly, which removes TypeScript types itself | Use explicit `.ts` import extensions, type-only imports and `erasableSyntaxOnly`; no path aliases |
| Request handler, planned `apps/frontend/server/app.ts` | Vite, because it imports the virtual React Router server build | Bundled into the build output; the launcher loads it from there, or through Vite in development |

Other rules:

- **Mode:** `frontend:dev` runs development and `frontend:start` runs the built application. The launcher receives the mode from the command and sets `NODE_ENV` before React loads. An explicit conflicting `NODE_ENV` stops startup with a message that names the conflict. Development keeps Node's `development` export condition, as the template does.
- **Settings:** `HOST` and `PORT` as listed in TDR-022, validated with Zod in a server-only module.
- **Failures:** an invalid setting, a busy port or a failed bind ends the process with exit code 1 and one fixed message.
- **Errors while running:** React Router logs raw errors by default, and Express has its own error page. Replace both, and also handle errors during streaming. Log fixed text only, and send no message or stack to the visitor. T016 designs the visible error pages.
- **Missing static files:** a missing file under `/assets` gets a plain 404 and never reaches page rendering.

### Database impact

Classification: None.

The frontend has no database access (TD-013, [frontend architecture](../../architecture/003-frontend-architecture.md)). This task calls no backend endpoint.

### Technical steps

The owner approved this order on 2026-12-29 (TD-062). Test tools come before authored behavior, so each change can start with a failing test.

1. Recheck current stable versions and compatibility, and record them. Versions reviewed on 2026-12-29: React Router packages 8.5.5, React 19.3.1, Vite 8.4.6, Tailwind CSS 4.3.5, Vitest 5.1.2, React Testing Library 16.3.3, `eslint-plugin-react-hooks` 7.1.1.
2. Activate the pinned Node with `nvm use` first: the generator needs Node 22.22.0 or later, and the default shell uses Node 20. Generate `apps/frontend` with `create-react-router` and the `node-custom-server` template, without installation, Git or agent skills. Record the exact command. Name the package `frontend`, pin exact versions, use TypeScript 6.0.3, and install with pnpm (TD-042) into the one root lockfile. Leave no npm lockfile or npm command behind. Remove the template's `Dockerfile`, which runs npm, and its `.dockerignore`; both belong to the excluded deployment images. Move the two output entries of its own `.gitignore` to the root file and remove it.
3. Enable Vitest, with a browser-like environment for components and the Node environment for server files. Confirm that the generated application builds, starts and renders. Generated output may pass at once under TD-061. `frontend:typecheck` also covers the test files and the Vitest configuration, which the template's two TypeScript projects leave out.
4. Remove the template's demo content, Google Fonts links and dark-mode styles, each behind a failing check on the served page. Leave one plain page. Replace the development script and remove `cross-env` in the same step, then check both start commands and the manifest. Until step 6 replaces the template's `server.js`, the development script sets `NODE_ENV` directly in the shell.
5. Build the settings module test-first: defaults, valid values, each invalid form, conflicting `NODE_ENV`, and messages without values.
6. Build the server test-first: startup, bind failure, static files, missing files, safe error handling, and removal of `morgan`. `server/main.ts` replaces `server.js`. It and the settings module move to the Node TypeScript project and leave the Vite one, which includes all of `server/` in the template. `server/app.ts` stays in the Vite project.
7. Extend [eslint.config.mjs](../../../../eslint.config.mjs), the root `lint`, `format` and `format:check` commands, [.prettierignore](../../../../.prettierignore) and [.gitignore](../../../../.gitignore). Lint covers `.ts` and `.tsx`; formatting also covers `.json` and `.css`. `eslint-plugin-react-hooks` is a root development dependency, applied to `apps/frontend` only. The output paths are anchored to `apps/frontend/`. Add frontend cases to the existing [lint-rule tests](../../../../apps/backend/test/lint-rules.e2e-spec.ts), and update their assertions on the exact command text: Express allowed in `apps/frontend/server/` only, Hooks misuse rejected, the 500-line limit, and only `build/` and `.react-router/` ignored.
8. Add the root commands `frontend:dev`, `frontend:build`, `frontend:start`, `frontend:typecheck`, `frontend:test` and `frontend:test:e2e`. Here `frontend:test:e2e` means HTTP tests against the built server; T013 adds the browser.
9. Write the frontend setup record at `docs/Engineering/setup/frontend-scaffold.md`, `apps/frontend/README.md`, and the root README commands.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [TDR-022](../../../tdrs/022-frontend-foundation-setup.md) | TD-074 | Created: server, settings, lint scope and order |
| [Technical register](../../../tdrs/decisions.md) | TD-058, TD-064, TD-065, TD-074 | Updated: refinements, new decision and history |
| [TDR-003](../../../tdrs/003-logging-and-audit.md) | TD-074 | Updated: no request URLs in frontend logs |
| [TDR-005](../../../tdrs/005-clean-architecture-and-code-standards.md#frontend-coverage) | TD-064, TD-065 | Updated: frontend coverage and Express boundary |
| [TDR-019](../../../tdrs/019-dependency-version-policy.md#approved-frontend-exception) | TD-058 | Updated: TypeScript exception for the frontend |
| [Frontend architecture](../../architecture/003-frontend-architecture.md), [overview](../../architecture/001-project-overview.md) | TD-074 | Updated: `server/` path and the second process |
| PRDs and their register | D-028 | No updates required: the requirement is unchanged |

### Verification

Follow TD-061. Unit tests cover settings and error handling. HTTP tests start the real built server as a child process on a free port. Vitest sets `NODE_ENV=test`, which the server would reject as a conflict, so the test helper removes it from the child environment, as the backend's [built-app.ts](../../../../apps/backend/test/built-app.ts) does. Do not loosen the rule for the tests. They prove that:

- The first HTML response contains the page text, and an asset it references loads.
- An unknown page gives 404. A missing asset gives a plain 404 without HTML.
- Each invalid setting and a busy port end the process with exit code 1 and a safe message.
- A unique marker placed in a query string, a header and a thrown error never appears in the server output, on success and on failure. The marker of the thrown error never appears in the response either. The thrown error comes from a test-only handler or build. No failure route is added to the application or its production build.
- The page and its styles contain no remote font address.
- `frontend:dev` starts and serves the same page.

Commands: `pnpm lint`, `pnpm format:check`, `pnpm frontend:typecheck`, `pnpm frontend:build`, `pnpm frontend:test`, `pnpm frontend:test:e2e`, and the backend lint-rule tests. These are planned commands, not executed results.

## Acceptance Criteria

- `apps/frontend` comes from the official template, with exact pins in the one root lockfile and the generation command on record.
- The first response from both the development and the built server contains the page's text.
- `HOST` and `PORT` follow the rules in TDR-022, including safe failure for invalid values and a busy port.
- Logs contain no request URLs, header values or raw errors. Responses expose no sensitive diagnostics.
- Lint, format, 500-line and type checks cover the frontend, and Express imports fail outside `apps/frontend/server/`.
- All commands under Verification pass, and existing backend checks still pass.

## Sources and Related Tasks

- [TDR-022](../../../tdrs/022-frontend-foundation-setup.md), [TDR-004](../../../tdrs/004-frontend.md), [frontend architecture](../../architecture/003-frontend-architecture.md).
- [React Router custom-server template](https://github.com/remix-run/react-router-templates/tree/main/node-custom-server) and [TypeScript in Node](https://nodejs.org/download/release/v26.15.1/docs/api/typescript.html).
- Previous-task review: no earlier task covers a frontend. [T001](../backend/T001-backend-workspace-scaffold.md) and [T003](../backend/T003-lint-format.md) did the same work for the backend and stay unchanged.
- Dependencies: [T011](../backend/T011-node-runtime-upgrade.md), Completed and Merged (PR #6, 2026-12-30).

## Planning Advisor

- Selection: 2026-12-29T08:54:03Z, `gpt-6.3-astra` with high reasoning effort, through the OpenAI Codex CLI.
- Consultation: settings verified for every round on 2026-12-29. The Advisor recommended the own server over the planner's first preference for `react-router-serve`; after checking the source, the planner agreed. It also corrected the two execution parts, the mode selection and the error handling. Joint recommendation. It also reviewed the saved file; its corrections are applied: the `cross-env` cleanup and the log and response checks, and the startup rules went back to the owner as Q1.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Next area | Frontend foundation, all tasks planned now | owner answer, 2026-12-29 conversation; TD-074 |
| Server | Own Express server from the official template | owner answer, 2026-12-29 conversation; TD-074 |
| Package manager | pnpm, in the existing workspace | TD-042, already approved for both applications |
| Compiler and lint | TypeScript 6.0.3 with `eslint-plugin-react-hooks` | owner answer, 2026-12-29 conversation; TD-058, TD-065 |
| Startup rules (Q1) | Backend-style startup validation (loopback by default; an invalid setting or a busy port stops startup safely) with an additional frontend rule rejecting a conflicting `NODE_ENV` | owner answer, 2026-12-29 conversation; TD-074 |
| Port and logs | Port 5173, no visitor URLs in logs | owner approval of the plan, 2026-12-29 conversation; TD-074 |
| Order | Template, tests, cleanup, settings, server, code checks | owner approval of the plan, 2026-12-29 conversation; TD-062 |

## Open Questions

None — all planning decisions resolved. The former sole blocker, delivery of T011, was cleared on 2026-12-30.

## Grooming Review

Reviewed: 2026-12-30 (Africa/Cairo)
Conclusion: Current, after corrections within the approved scope

### Grooming Advisor

- Selection: 2026-12-30T06:01:57Z (recorded just after the answer), `gemini-4-neon-high` with high reasoning effort, Google, through the Antigravity CLI (owner answer, 2026-12-30 conversation).
- Consultation: one batch in two rounds on 2026-12-30, read-only on a disposable clone; model and effort verified in the run records. The Advisor accepted the readiness conclusion and added the test type check, the style-file formatting, the test-only failure and the nested `.gitignore`. It first proposed moving the `cross-env` removal to step 6. The groomer kept the approved step 4 and clarified its temporary script, and the Advisor agreed. It could not reach npm or GitHub, so the groomer alone checked those facts. Joint conclusion: Ready, no owner question. This is not an owner approval.

### Evidence and baseline

Reviewed against TDR-003, TDR-004, TDR-005, TDR-010, TDR-019, TDR-021, TDR-022, the technical register, the frontend architecture, T011, T013, T016 and the workspace configuration on `main` (`f7445bc`). The npm registry and the [official template](https://github.com/remix-run/react-router-templates/tree/main/node-custom-server) (last changed 2026-11-17, `338a991`) were read on 2026-12-30. Every version listed in step 1 is still the latest stable, and `typescript-eslint` 8.79.0 still requires TypeScript below 6.1.0. Step 1 still repeats this check at implementation. Nothing was generated, installed, started or tested.

### Product and technical differences

| Finding | Original plan | Current evidence | Impact | Decision or correction |
| --- | --- | --- | --- | --- |
| Prerequisite | T011 undelivered; sole blocker | T011 Merged (PR #6); both pins are 26.15.1 | Blocker cleared | Status moved to Ready |
| Generator runtime | Not stated | `create-react-router` 8.5.5 needs Node 22.22.0 or later; the default shell uses Node 20 | Generation could fail or run on the wrong Node | Step 2 |
| Extra template files | No npm command may remain | The template has an npm `Dockerfile`, `.dockerignore` and its own `.gitignore` | Leftovers outside the scope | Step 2 |
| TypeScript projects | Launcher rules, without the project that applies them | The template's Vite project includes all of `server/`; neither project includes tests | Launcher checked under browser rules; tests unchecked | Steps 3 and 6 |
| Development script | `cross-env` removed in step 4, launcher built in step 6 | The template selects development only through `NODE_ENV` | Step 4 did not say how development starts meanwhile | Step 4; order unchanged |
| Lint and format | Commands extended | The lint-rule tests assert the exact command text; the globs know only `.ts` and `.json` | Tests would fail; `.tsx` and `.css` would be missed | Step 7 |
| Thrown error check | Source of the error not stated | Step 4 leaves one plain page; T016 forbids a failure route in the production build | A test route could ship | Verification |

### Current codebase impact

- **Workspace:** the root manifest, lockfile, `eslint.config.mjs`, `.prettierignore` and `.gitignore`; `pnpm-workspace.yaml` already includes `apps/*`.
- **Tests:** the backend lint-rule tests gain frontend cases and new command text. Backend application code does not change.
- **Not applicable:** backend endpoints, contracts and data; this task calls no backend.
- **Related plans:** T013 and T016 agree with these corrections and need no change.

### Decisions and questions

No decision changed and no question was needed. The [Decisions](#decisions) above still apply.

### Documentation synchronization

No updates required for PRDs, TDRs or the architecture: the corrections apply TD-058, TD-064, TD-065 and TD-074 as written. The [task index](../README.md) was updated for the T012 status and the stale T011 delivery text.

### Readiness

`Status: Ready`, `Delivery: —`. The prerequisite is delivered, no question is open and the affected documents agree. Implementation, its checks and independent review remain future work.
