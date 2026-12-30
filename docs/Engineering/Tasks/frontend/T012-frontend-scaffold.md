# T012 — Create a frontend workspace that serves server-rendered pages

Created: 2026-12-29
Status: Completed
Delivery: Merged
Base branch: main
Branch: feat/T012-frontend-scaffold
Target branch: main
PR: #7 (https://github.com/islamshalaby/Mini-library/pull/7)
Merged commit: d6bc3dd13cb386603400f738db300749b10584df
Merged at: 2026-12-30T07:17:22Z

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

## Implementation Record

- Updated: 2026-12-30.
- Entry readiness: task file and index showed `Status: Ready`, `Delivery: —` at entry, with no open question and prerequisite T011 `Completed` / `Merged` (PR #6; `.nvmrc` and root `package.json` `engines.node` both `26.15.1`).
- Reviewer selection: 2026-12-30T06:20:31Z, `claude-opus-5-6` with `high` reasoning effort, Anthropic (owner answer, 2026-12-30 conversation; invoked via `claude` CLI `2.1.322` with `--effort high`, verified `loggedIn: true` and `canonicalModel: "claude-opus-5-6"` after owner re-authenticated). Note: `claude-delegate`'s `relay.mjs` does not expose `--effort`, so independent review invokes `claude -p --model claude-opus-5-6 --effort high` directly.
- Git / Delivery: `Base branch`: `main` (`b73ad72`); `Branch`: `feat/T012-frontend-scaffold`; `Delivery`: `—`. TD-073 guardrails passed before branching: `git status --porcelain` empty, `git fetch origin --prune` succeeded, `main` matched `origin/main`, and `git branch -a --no-merged HEAD` was empty.
- Progress: Completed — all TD-062 steps (1–9) delivered, all acceptance criteria and verification gates passed, and independent review approved in round 3 (`claude-opus-5-6`, `high` effort).
- Changed paths:
  - Root: [package.json](../../../../package.json), `pnpm-lock.yaml`, [eslint.config.mjs](../../../../eslint.config.mjs), [.gitignore](../../../../.gitignore), [.prettierignore](../../../../.prettierignore), [README.md](../../../../README.md).
  - Frontend manifest/configs: [apps/frontend/package.json](../../../../apps/frontend/package.json), [tsconfig.json](../../../../apps/frontend/tsconfig.json), [tsconfig.node.json](../../../../apps/frontend/tsconfig.node.json), [tsconfig.vite.json](../../../../apps/frontend/tsconfig.vite.json), [vite.config.ts](../../../../apps/frontend/vite.config.ts), [vitest.config.ts](../../../../apps/frontend/vitest.config.ts), [vitest.config.e2e.ts](../../../../apps/frontend/vitest.config.e2e.ts), [react-router.config.ts](../../../../apps/frontend/react-router.config.ts).
  - Frontend server: [server/config.ts](../../../../apps/frontend/server/config.ts), [server/config.spec.ts](../../../../apps/frontend/server/config.spec.ts), [server/main.ts](../../../../apps/frontend/server/main.ts), [server/main.spec.ts](../../../../apps/frontend/server/main.spec.ts), [server/app.ts](../../../../apps/frontend/server/app.ts).
  - Frontend app & tests: [app/entry.server.tsx](../../../../apps/frontend/app/entry.server.tsx), [app/entry.server.spec.tsx](../../../../apps/frontend/app/entry.server.spec.tsx), [app/root.tsx](../../../../apps/frontend/app/root.tsx), [app/app.css](../../../../apps/frontend/app/app.css), [app/routes.ts](../../../../apps/frontend/app/routes.ts), [app/routes/home.tsx](../../../../apps/frontend/app/routes/home.tsx), [app/routes/home.spec.tsx](../../../../apps/frontend/app/routes/home.spec.tsx), [test/setup.ts](../../../../apps/frontend/test/setup.ts), [test/built-server.ts](../../../../apps/frontend/test/built-server.ts), [test/server.e2e-spec.ts](../../../../apps/frontend/test/server.e2e-spec.ts), `apps/frontend/public/favicon.ico`.
  - Backend test (tooling rules only): [lint-rules.e2e-spec.ts](../../../../apps/backend/test/lint-rules.e2e-spec.ts).
  - Docs: [frontend-scaffold.md](../../setup/frontend-scaffold.md), [apps/frontend/README.md](../../../../apps/frontend/README.md).
  - Removed template extras: `apps/frontend/Dockerfile`, `.dockerignore`, `.gitignore`, `server.js`, `app/welcome/`, `app/context.ts`, `cross-env`, `morgan`, `@types/morgan`.
  - Lockfile note: `pnpm-workspace.yaml` is unchanged. Installing frontend dependencies in the shared root lockfile updated peer resolution (`@types/express-serve-static-core` `5.1.3 → 5.1.5` and added `@types/react@19.3.4`/`jsdom@31.3.0` peer entries, including on backend workspace peer signatures); `pnpm backend:typecheck`, `pnpm backend:test` (359/359), and `lint-rules.e2e-spec.ts` (79/79) all pass.
- Acceptance evidence:
  - Official template, exact pins, one lockfile, command recorded → generated with `create-react-router@8.5.5 --template remix-run/react-router-templates/node-custom-server --no-install --no-git-init --no-agent-skills --yes --react-router-version 8.5.5 --no-color --no-motion`; command and versions recorded in [frontend-scaffold.md](../../setup/frontend-scaffold.md); `isbot@5.2.10` pinned to avoid `minimumReleaseAgeExclude` (upgrade note added). `pnpm install --frozen-lockfile --prefer-offline` exit 0.
  - Complete SSR HTML in dev and built modes → `test/server.e2e-spec.ts` (13/13 passed): `GET /` returns 200 HTML containing `Mini-library` before JS runs in both `production` and `development` modes; referenced assets return 200; no remote font URLs or dark-mode styles.
  - `HOST`/`PORT` rules, mode conflict rejection, safe bind failure, no second dev listener → `server/config.spec.ts` (27/27) and `test/server.e2e-spec.ts`: defaults `127.0.0.1:5173`, canonical decimal `PORT`, nonempty `HOST` without control chars, conflicting `NODE_ENV` rejected, occupied port exits `1` with fixed message; Vite HMR attaches to the launcher's HTTP server (`server: { middlewareMode: true, ws: { server } }`), verified nothing binds port `24678`.
  - No request URLs, headers, or raw errors in logs; safe responses → `server/main.spec.ts` (11/11), `app/entry.server.spec.tsx` (3/3), and `test/server.e2e-spec.ts`: `rejectMalformedPaths` rejects malformed percent-encoded paths and `/__manifest?paths=...` with plain `400` before React Router's `decodePath`; `x-powered-by` disabled in both `server/main.ts` and `server/app.ts`; missing `/assets/*` returns plain `404` without HTML; `handleError` skips routine 404s and aborted requests and logs fixed text only; streaming `onError` logs fixed text only; production React probe confirmed `$RX("B:0")` omits error messages/stacks; Express 4-arg error middleware logs fixed text and destroys responses if headers were sent. No failure route exists in the app or build.
  - Lint, format, 500-line, type checks, Express boundary → `pnpm lint` 0, `pnpm format:check` 0, `pnpm frontend:typecheck` 0 (`tsconfig.node.json` covers `server/main.ts`, `server/config.ts`, `react-router.config.ts`, Vite/Vitest configs, `server/**/*.spec.ts`, `test/**/*.ts`), `lint-rules.e2e-spec.ts` 79/79.
  - Verification commands & backend checks → all pass below.
- Development method: TD-062 approved order (steps 1–9). TD-061 behavioral Red → Green:
  - Step 3 (bounded generation/test enablement): generated app built, type-checked, and served 200 HTML with `Hello from Express` and Google Fonts.
  - Step 4 (cleanup): E2E failed 3/3 (missing `Mini-library`, Google Fonts present, `cross-env` 10.0.0 present) and `home.spec.tsx` failed 1/1 → cleaned → Green (unit 1/1, E2E 3/3).
  - Step 5 (settings): `server/config.spec.ts` failed 27/27 against minimal skeleton → implemented Zod validator → Green (27/27).
  - Step 6 (server & streaming errors): `server/main.spec.ts` failed 11/11 and `app/entry.server.spec.tsx` failed 2/2 (including raw `Error: STREAMING_RENDER_SENTINEL_789` logged) → implemented `server/main.ts`, `entry.server.tsx`, and disabled `x-powered-by` in `server/app.ts` after initial E2E caught `X-Powered-By: Express` → Green (unit 41/41, E2E 11/11).
  - Round 1 fixes (B1, B2, Note 7): `app/entry.server.spec.tsx` failed 2/2 (404 logged; dev React `$RX` embeds debug text under `NODE_ENV=test`) and `test/server.e2e-spec.ts` failed 2/2 (`GET /activate/...%E0` returned 404 instead of 400; `probe.listen(24678, '127.0.0.1')` failed with `EADDRINUSE`) → implemented `rejectMalformedPaths`, attached Vite `ws: { server }`, skipped routine 404 logging, verified production React omits `$RX` message/stack via `NODE_ENV=production node -e` probe → Green (unit 42/42, E2E 12/12).
  - Round 2 fixes (R1, R2): raw `node:http` dot-segment test using real manifest version `34e46c89` reproduced R1 live (`GET /x/../__manifest?version=34e46c89&paths=/a%0AE2E_DOTSEG_BYPASS_77e%25E0` returned `200` instead of `400`) → updated `rejectMalformedPaths` to parse `new URL(\`http://localhost${req.originalUrl}\`)` and validate `parsedUrl.pathname` and `parsedUrl.searchParams.getAll('paths')` (plus raw query `paths`) → Green (E2E 13/13). Started `postgres-test` and ran full `pnpm backend:test:e2e` (13 files, 234/234 passed).
- Validation/reviews:
  - Executed on Node `26.15.1` (`nvm use`), pnpm `12.23.0`, 2026-12-30 after round 2 fixes (all exit `0`):
    - `pnpm format` (exit 0, before round 2 R1 edit; `pnpm format:check` re-run after R1 edit)
    - `pnpm install --frozen-lockfile --prefer-offline` (exit 0)
    - `pnpm lint` (exit 0, re-run after R1 edit)
    - `pnpm format:check` (exit 0, re-run after R1 edit)
    - `pnpm frontend:typecheck` (exit 0, re-run after R1 edit)
    - `pnpm frontend:test` (4 files, 42/42 passed, re-run after R1 edit)
    - `pnpm frontend:test:e2e` (builds client + SSR, 1 file, 13/13 passed, re-run after R1 edit)
    - `pnpm backend:typecheck` (exit 0)
    - `pnpm backend:test` (17 files, 359/359 passed)
    - `docker compose up -d --wait postgres-test` (Healthy) and `pnpm backend:test:e2e` (13 files, 234/234 passed, including `lint-rules.e2e-spec.ts` 79/79)
    - `NODE_ENV=production node -e` streaming probe from `apps/frontend`: `PROD_HAS_SENTINEL: false` (output emitted `$RX("B:0")` only).
  - Independent review round 1: 2026-12-30T06:26:46Z to 2026-12-30T06:30:07Z, `claude-opus-5-6` with `high` reasoning effort, Anthropic (`claude` CLI `2.1.322`, session `84faf558-4af6-4229-aa64-7009b73d8320`, `modelUsage: ["claude-opus-5-6"]`, read-only permissions, cost `$2.08`). Outcome: `REQUEST_CHANGES`. Blocking: B1 (malformed URL paths logged via React Router `decodePath` `console.warn`), B2 (Vite dev opened a second HMR listener on port `24678` on all interfaces), B3 (stale Implementation Record with no verification evidence). Non-blocking notes: (1) dev `/assets` wording, (2) e2e timeout mismatch & `dispose()` safety, (3) streaming response sentinel check + wider font check, (4) post-startup server `error` listener removal, (5) symlink-safe main-module check, (6) `react-router.config.ts` outside tsconfig, (7) routine 404 logging in `handleError`, (8) dev diagnostics exception note, (9) unused `@testing-library/user-event` (kept per T012/TDR-010 test baseline for upcoming T013/T014), (10) `isbot` upgrade path note. All blocking findings (B1–B3) and non-blocking notes 1, 2, 3 (response + font checks), 5, 6, 7, 10 were fixed; reviewer could not execute commands in read-only mode.
  - Independent review round 2: 2026-12-30T06:32:28Z to 2026-12-30T06:34:06Z, same session (`84faf558-4af6-4229-aa64-7009b73d8320`), `claude-opus-5-6` with `high` reasoning effort (`modelUsage: ["claude-opus-5-6"]`, cost `$2.86`). Outcome: `REQUEST_CHANGES`. B2, B3, and notes 1, 2, 5, 6, 7, 10 resolved. Blocking: R1 (dot segments such as `/x/../__manifest` bypassed the raw-path manifest guard because `@react-router/express` normalizes `originalUrl` with `new URL(...)`), R2 (`pnpm backend:test:e2e` had not been run after shared lockfile changes). Non-blocking: `NODE_ENV === 'production'` guard in `entry.server.spec.tsx` never executes under Vitest, port `24678` check is machine-dependent, broken relative link to `lint-rules.e2e-spec.ts` (fixed), open round 1 notes 4 & 8. Both R1 and R2 and the broken link are now fixed.
  - Independent review round 3: 2026-12-30T06:35:46Z to 2026-12-30T06:36:14Z, same session (`84faf558-4af6-4229-aa64-7009b73d8320`), `claude-opus-5-6` with `high` reasoning effort (`modelUsage: ["claude-opus-5-6"]`, cumulative session cost `$3.24`). Outcome: `APPROVE` — R1, R2, and the broken link resolved, all six acceptance criteria met, no blocking findings. Non-blocking observations: (1) stale `12/12` count in Acceptance evidence (corrected to `13/13` during closure), (2) `NODE_ENV === 'production'` streaming assertion in `entry.server.spec.tsx` is a candidate for automated coverage in T016, (3) port `24678` probe is machine-dependent if another Vite process occupies that port, (4) open round 1 notes on post-startup server `error` listener removal and documenting Vite dev diagnostics exemption in TDR-022, (5) raw query loop in `rejectMalformedPaths` is stricter than required alongside `searchParams`. Reviewer could not run commands in read-only mode.
- Documentation: created [frontend-scaffold.md](../../setup/frontend-scaffold.md), rewrote [apps/frontend/README.md](../../../../apps/frontend/README.md), and updated root [README.md](../../../../README.md). PRDs, TDRs, and architecture docs needed no change beyond the planning-time synchronization already recorded in How.
- Blockers: None.
- Result: Completed — acceptance criteria, required checks, documentation, and independent review (`claude-opus-5-6`, `high` effort) all passed on 2026-12-30. Task and index automatically set to `Status: Completed` (`Delivery: —`) under TD-063; Ready status above is entry history. Submitted the same day at the owner's request: work commit `3ad1278` was pushed and [PR #7](https://github.com/islamshalaby/Mini-library/pull/7) targets `main`. `Delivery` is now `PR Open`; the `—` above records the value during implementation.
