# T017 — Protect frontend responses with security headers and a content policy

Created: 2026-12-29
Status: Completed
Depends on: T016
Blocked by: —
Delivery: Merged
Base branch: main
Branch: feat/T017-response-security
Target branch: main
PR: #12 (https://github.com/islamshalaby/Mini-library/pull/12)
Merged commit: f6ee6b650481dcf362cebc54af8e45ccd33a3512
Merged at: 2026-12-31T15:19:51Z

## What

### Problem

The backend sends security headers, but the pages come from a different server that has none. If someone managed to inject a script into a page, the browser would run it.

### Current and desired behavior

Current: [T007](../backend/T007-security-cors.md) covers only backend API responses, and [TDR-008](../../../tdrs/008-security-and-rate-limiting.md) left frontend HTML as separate work. The [frontend server](../../../../apps/frontend/server/app.ts) delivered in T012 does not yet apply the TD-075 policy.

Desired: every frontend response carries the fixed headers in TD-075. Every HTML page in the built application also carries a Content-Security-Policy, a browser rule that lets only approved scripts and styles run.

### Example

- Starting state: the built application serves `/ar`.
- Action: a browser test inserts `<script>window.injected = true</script>` into the HTML response before the browser reads it.
- Current behavior: no policy exists, so nothing would stop the script.
- Approved desired outcome: the browser refuses the script and reports a policy violation, while the page's own scripts still run and the language switch still works. A second request for `/ar` carries a different nonce, the one-time value that marks approved scripts.
- Sources: [TDR-022](../../../tdrs/022-frontend-foundation-setup.md#response-security--td-075), [SEC-19](../../../tdrs/014-owasp-security-coverage.md#guide-to-project-mapping).

### Scope

- Included: the fixed headers on every response type, the policy with its nonce, and browser proof in both languages.
- Excluded: `Strict-Transport-Security` and other deployment settings; a policy for the development server or Storybook; sessions and request-forgery protection; rate limiting; backend headers; remote cover images.

## Why

The owner chose to include this in the foundation instead of leaving it until deployment (owner answer, 2026-12-29 conversation). Doing it before features exist keeps later pages inside the policy from the start. It comes last here so that it is tested against the real scripts, styles and pages.

## How

### Architecture consultation

The owner approved fixed headers on every response, a Content-Security-Policy for built HTML, and leaving that policy off during development. The owner then approved the strict policy, with any loosening returning to the owner. [TDR-022](../../../tdrs/022-frontend-foundation-setup.md#response-security--td-075) holds the exact values, so they are not copied here. Our own server (TD-074) makes this possible for static files too.

- A small module in `apps/frontend/server/` sets the fixed headers before anything else handles the request. No extra package such as Helmet is added.
- The server creates a new cryptographically random nonce for each HTML response. The same value goes to the policy header, React Router's `ServerRouter`, the React streaming renderer and Base UI's `CSPProvider`.
- A nonce does not cover `style` attributes in server-rendered HTML, and the policy forbids them. Components use classes instead. If generated markup really needs one, stop and ask the owner before loosening the policy.
- The development server sends every header except the policy.

### Database impact

Classification: None.

Response headers only; nothing is stored.

### Technical steps

The owner approved this order on 2026-12-29 (TD-062). Fixed headers are simple and independent, so they come before the policy, which touches page rendering.

1. List every response type the server can send: page, redirect, 404 page, 500 page, data request, static file, missing static file and a failure outside React Router.
2. Add the fixed headers test-first, for each type in the list.
3. Add the nonce and the policy test-first, and pass the nonce to all four places.
4. Check the generated HTML for inline scripts without a nonce and for `style` attributes. Correct their cause.
5. Prove the behavior in the browser, including the AlertDialog. No page uses the dialog yet, so render it in a test-only page that goes through the same server module and policy and stays out of the production build.
6. Update the setup record, TDR-022 and SEC-19 with the delivered evidence.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [TDR-022](../../../tdrs/022-frontend-foundation-setup.md#response-security--td-075) | TD-075 | Created: header table, policy and limits |
| [Technical register](../../../tdrs/decisions.md) | TD-075 | Added |
| [TDR-008](../../../tdrs/008-security-and-rate-limiting.md) | TD-075 | Updated: frontend policy settled, not implemented |
| [TDR-014](../../../tdrs/014-owasp-security-coverage.md) | SEC-19 | Updated: approved and planned here |
| PRDs and their register | None | No updates required: no product rule changes |

### Verification

Follow TD-061:

- HTTP against the built server: the required security headers, with exact values, for every response type in step 1; the nonce changes on every HTML response, and the header and page carry the same value.
- Browser: every page in both languages loads without a policy violation, becomes interactive, and the language switch works. The injected script in the Example does not run.
- The dialog opens, traps and returns focus under the policy.
- The development server sends the fixed headers and still reloads on change.

Storybook cannot prove this, because it does not go through the frontend server. These are planned checks, not executed results.

## Acceptance Criteria

- Every response type carries the security headers that TD-075 requires for it, and none carries `X-Powered-By`.
- Every HTML response of the built application has a new nonce that matches its policy.
- Every page works in both languages without an unexpected policy violation.
- An injected inline script does not run.
- The policy matches TDR-022 exactly, or the owner has approved a recorded change.

## Sources and Related Tasks

- [React Router security](https://reactrouter.com/how-to/security) and [Base UI CSP provider](https://base-ui.com/react/utils/csp-provider).
- Previous-task review: [T007](../backend/T007-security-cors.md) is Completed and covers the backend only. This is the frontend part it excluded, not a correction.
- Dependencies: [T016](T016-application-shell-error-pages.md) must be delivered first.

## Planning Advisor

- Selection: 2026-12-29T08:54:03Z, `gpt-6.3-astra` with high reasoning effort, through the OpenAI Codex CLI.
- Consultation: settings verified for every round on 2026-12-29. The Advisor asked for the exact header table before readiness, added the Base UI nonce, the `style` attribute limit and the test-only dialog page, and confirmed the final table and policy. It also reviewed the saved file; its corrections are applied: the acceptance wording. The owner confirmed the policy's strictness and the requirement to consult before relaxing it (Q1).

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Timing | Part of the foundation, not left for deployment | owner answer, 2026-12-29 conversation; TD-075 |
| Protection | Fixed headers on every response, a content policy for built HTML, and proof in a browser | owner approval of the plan, 2026-12-29 conversation; TD-075 |
| Strictness (Q1) | Images and fonts from our own server only; scripts from our own server or marked with the page's nonce; any loosening returns to the owner | owner answer, 2026-12-29 conversation; TD-075 |
| Development | Policy off, other headers on | owner approval of the plan, 2026-12-29 conversation; TD-075 |
| Order | Fixed headers, policy, browser proof | owner approval of the plan, 2026-12-29 conversation; TD-062 |
| Node's own responses | The empty `400`, `408`, `431` and `417` that Node sends before the application stay without the headers | owner answer, 2026-12-31 conversation; TD-075 |

## Open Questions

None — all planning decisions resolved.

## Implementation Record

- Updated: 2026-12-31.
- Entry readiness: task file and index showed `Status: Ready`, `Delivery: —` at entry (`dc37d7f`), with no open question and prerequisite T016 `Completed` / `Merged` (PR #11, merge `6911949`).
- Reviewer selection: 2026-12-31, before 12:42:35Z (the exact time of the answer was not captured), `claude-opus-5-6` with `high` reasoning effort, Anthropic (owner answer, 2026-12-31 conversation).
- Git / Delivery: `Base branch`: `main` (`dc37d7f`); `Branch`: `feat/T017-response-security`; `Delivery`: `—`. The session started on the merged `feat/T016-application-shell-error-pages` with local `main` five commits behind. On the owner's answer (2026-12-31 conversation) `main` was fast-forwarded to `origin/main` and the branch created from it. `git status --porcelain` was empty, `git fetch origin --prune` succeeded and `git branch -a --no-merged HEAD` was empty.
- History: the current behavior in What and Example, "planned checks, not executed results" in Verification, and the `Ready` statements above this record describe the state at planning and entry.
- Progress: Completed — How steps 1–6 delivered, gates passed and independent review approved.
- Changed paths, under `apps/frontend/`:
  - New: [security-headers.ts](../../../../apps/frontend/server/security-headers.ts) (`securityHeaders`), [nonce.ts](../../../../apps/frontend/app/platform/security/nonce.ts) (`cspNonceContext`), [entry.client.tsx](../../../../apps/frontend/app/entry.client.tsx), [policy.tsx](../../../../apps/frontend/test/routes/policy.tsx) (test build only).
  - Changed: [main.ts](../../../../apps/frontend/server/main.ts) (middleware first; `contentPolicy` option, off in development), [app.ts](../../../../apps/frontend/server/app.ts) (`getLoadContext`), [entry.server.tsx](../../../../apps/frontend/app/entry.server.tsx) (nonce to `ServerRouter`, renderer and `CSPProvider`; `Content-Type` set before the `HEAD` answer), [routes.ts](../../../../apps/frontend/app/routes.ts) (test-only route).
  - Checks: [security-headers.e2e-spec.ts](../../../../apps/frontend/test/security-headers.e2e-spec.ts) (new), [response-security.spec.ts](../../../../apps/frontend/test/browser/response-security.spec.ts) (new), `server/main.spec.ts`, `app/entry.server.spec.tsx`, `test/server.e2e-spec.ts`, `test/shell-pages.e2e-spec.ts`, `test/browser/fixtures.ts`.
  - Configuration: `tsconfig.browser.json` now type-checks all of `test/browser/` with DOM types, and `tsconfig.node.json` no longer does; `tsconfig.node.json` also lists the new server module. Comments only, after review: `playwright.config.ts`, `test/build-test-routes.ts`.
- Response types (How step 1), each checked on the built server unless said otherwise:

| Response | Status checked | Gets |
| --- | --- | --- |
| Page in each language; robot (whole page); `HEAD` | 200 | All headers and policy |
| 404 page, inside and outside the language route | 404 | All headers and policy |
| 500 page: failing loader, failing render, robot with a late failure; late failure as streamed | 500; 200 | All headers and policy |
| Page that refuses a submission | 405 | All headers and policy |
| Static directory redirect (`/assets`) | 301 | All headers and policy, replacing the middleware's own policy |
| Redirect of `/`; redirect of an address with a line break | 302 | Three headers |
| Data request: found, missing, failing loader; route manifest | 200, 404, 500, 204 | Three headers |
| Submission to `/` or to a data address | 405 | Three headers |
| Static file, unchanged static file | 200, 304 | Three headers |
| Missing built file; `/assets/` | 404 | Three headers |
| Malformed address; unknown method | 400; 405 | Three headers |
| Failure outside React Router (a `Host` it cannot read) | 500 | Three headers |
| Unexpected error thrown by the page handler (`main.spec.ts`, in process) | 500 | Three headers |

  "Three headers" are the ones of every response. None carries `X-Powered-By`; non-HTML responses carry no HTML-only header.
- Acceptance evidence:
  - Headers on every response type, no `X-Powered-By` → the table above, `security-headers.e2e-spec.ts`. Exception: the responses Node sends before the application, under Limits.
  - New nonce on every HTML response, matching its page → `the nonce` checks: exact policy, five responses with five nonces, every `<script>` and `<style>` marked, no `style` attribute.
  - Every page in both languages without a violation → `response-security.spec.ts`: home and not-found before and after the switch, the three failure pages, the dialog page.
  - Injected inline script does not run → `response-security.spec.ts` in `/ar` and `/en`, each with a control run without the policy where it does run.
  - Policy matches TDR-022 → the expected string in `security-headers.e2e-spec.ts` is written from the table; no value was changed.
  - Dialog opens, traps and returns focus → `response-security.spec.ts`, both languages.
  - Development server: other headers, no policy, reloads on change → `server.e2e-spec.ts` for headers. The reload was checked once with a temporary browser script that edited `locales/en.ts` and restored it: the page updated after the edit and after the restore. No retained test covers the reload.
- Development method (TD-061), approved TD-062 order:
  - Fixed headers: 21 HTTP Red → Green. Two stayed Red after the module: `HEAD` named no `Content-Type` (fixed in `entry.server.tsx`), and the `304` check itself was wrong (`fetch` asked for a fresh copy), so the check was corrected.
  - Policy and nonce: 18 HTTP Red → Green and 1 `main.spec.ts` Red → Green. The other two new `main.spec.ts` checks and the development assertions in `server.e2e-spec.ts` started Green. A default of `undefined` for the new context then broke 7 existing and new checks (`No value found for context`); the default is now `null`.
  - Existing browser checks: 7 failed under the policy because `waitForHydration` passed a string that needs `eval`; the helper now passes a function.
  - `entry.client.tsx` was written before any check of it, and the browser checks and the nonce check in `entry.server.spec.tsx` passed on their first run. Afterwards each nonce path was broken on purpose and restored: a plain renderer nonce, and no nonce on the browser's `CSPProvider`, were caught at once; no nonce on the server's `CSPProvider` was not, until the unit check also required the style's rules.
  - Added coverage of already-delivered behavior, Green at first run: `POST /`, `POST /ar.data`, failing data request, robot late failure, `/assets/`, unreadable `Host`, injected script in `/en`.
- Validation, Node `26.15.1`, pnpm `12.23.0`, 2026-12-31:
  - Baseline before any change, all exit `0`: lint, format check, type check, `frontend:test` (220), `frontend:test:e2e` (99 HTTP and build, 77 browser).
  - Delivered state, all exit `0`: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check`, `pnpm frontend:typecheck`, `pnpm frontend:test` (18 files, 229 tests), `pnpm frontend:test:e2e` (133 HTTP and build tests, 91 browser tests), `test/lint-rules.e2e-spec.ts` (79), `git diff --check`. Backend suites were not run: no backend file or dependency changed.
- Documentation: updated the [setup record](../../setup/frontend-scaffold.md#response-security--t017), [frontend README](../../../../apps/frontend/README.md), [TDR-022](../../../tdrs/022-frontend-foundation-setup.md#response-security--td-075), [TDR-008](../../../tdrs/008-security-and-rate-limiting.md), SEC-19 in [TDR-014](../../../tdrs/014-owasp-security-coverage.md), the [technical register](../../../tdrs/decisions.md) (TD-075) and the [frontend architecture](../../architecture/003-frontend-architecture.md). The last gained an `app/platform/security/` row: the folder follows the `platform` rule for technical integrations (TD-049); no separate owner decision was taken for it. PRDs and their register need no change.
- Limits:
  - Node answers an unreadable request (`400`, `431`), one that takes too long to arrive (`408`) or an unsupported `Expect` (`417`) before the application; those empty responses carry none of the headers. `400`, `431` and `417` were checked with a temporary script against the built server; `408` comes from Node's documented request timeouts.
  - Zod tries `new Function` unless `jitless` is set, which the policy would report. Only `server/config.ts` imports it today.
  - Base UI `ScrollArea` rendered on the server emits `style` attributes, which the policy blocks. No application page uses it.
  - `data:` images and fonts are blocked; Vite would inline an imported file under 4 KB. None exists today.
- Blockers: None.
- Independent review: 2026-12-31T12:58:31Z to 13:01:48Z, `claude-opus-5-6` with `high` reasoning effort, Anthropic (`claude` CLI, session `61f9e6ea-8f57-4e4c-a389-4ce8286bbcc1`, tools limited to Read, Grep and Glob; model and effort verified in its session record; working tree unchanged by the run). Reviewed the uncommitted changes against `main`, with every new file listed. Outcome: `APPROVE`, no blocking findings. It judged the headerless Node responses acceptable and asked that the owner be told.
  - Corrected with this closing update, in documents and comments only: the stale SEC-19 wording and date in TDR-014, `408` in the limits, Zod in the limits, and descriptions of the test build. Lint, format check, type check and `git diff --check` then passed again.
- Limits of the review: the reviewer ran no commands and saw no rendering, so gate results, Red/Green history, the reload check and browser enforcement rest on the implementer's runs.
- Non-blocking observations:
  - TD-075 says every response. The empty responses Node sends before the application are the exception recorded under Limits. The owner accepted it after completion (2026-12-31 conversation); the documents were updated, with no code change.
  - In development only two of the fixed headers are asserted (`X-Frame-Options`, `X-Content-Type-Options`); the code is shared by both modes.
  - The in-process check of an unexpected error does not assert the absence of `X-Powered-By` or of the HTML-only headers; the unreadable `Host` check does, through the same handler.
  - The route manifest is checked only in its empty `204` form.
  - Existing behavior: an unsatisfiable `Range` on a static file becomes a `500` instead of a `416`; it carries the three headers.
- Result: Completed — acceptance criteria, required checks, documentation and independent review (`claude-opus-5-6`, `high` effort) all passed on 2026-12-31. Task and index automatically set to `Status: Completed` (`Delivery: —`) under TD-063. Nothing was committed or pushed by `implement-task`.
- Submission (2026-12-31, owner request, `submit-task`): work commit `b35a3d7` pushed; [PR #12](https://github.com/islamshalaby/Mini-library/pull/12) opened against `main`; `Delivery`: `PR Open`. Lint, format check, type check and `frontend:test` (229) passed again before the commit.
