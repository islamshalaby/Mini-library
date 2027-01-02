# T026 — Remove the unused CORS setting

Created: 2027-01-01
Status: Completed
Depends on: —
Blocked by: —
Delivery: Merged
Base branch: main
Branch: chore/T026-remove-cors-setting
Target branch: main
PR: #13 (https://github.com/islamshalaby/Mini-library/pull/13)
Merged commit: 3cce5f240b546eca412dde0aeebc31b768f0d338
Merged at: 2027-01-02T15:26:28Z

## What

### Problem

The backend has a setting, `CORS_ORIGINS`, for sites whose pages may call it straight from a browser. Under TD-079 no page does that: the browser talks to the frontend server, and the frontend server talks to the backend. The setting has no use, and it reads like the place for the frontend's address.

### Current and desired behavior

Current: [runtime-config.validation.ts](../../../../apps/backend/src/platform/config/runtime-config.validation.ts) validates the list and `cors-options.ts` turns it into CORS options. Without the setting the backend sends no CORS headers. With it, the listed sites get them.

Desired: the setting and its code are gone. The backend never sends CORS headers, whatever the environment holds.

### Example

- Starting state (illustrative): `CORS_ORIGINS=https://reader.example` is set.
- Action: a page on `https://reader.example` requests a backend route.
- Current behavior: the response carries `Access-Control-Allow-Origin: https://reader.example` (shown by `http-security-cors.e2e-spec.ts` at planning).
- Approved desired outcome: the response carries no CORS header, so the browser does not let that page read it (TD-085). Security headers stay as they are.

### Scope

- Included: the setting, its validation and message, the CORS options, their tests, and the current documents that describe them.
- Excluded: security headers, body limits, every other setting, the source check on writes (T024), and the record of T007, which stays as it was completed.

## Why

The owner asked to remove it now, while the reason is fresh. An unused setting that grants access is a risk if someone fills it by mistake.

## How

### Architecture consultation

Code is only removed; there is no new module or package. [configureHttp](../../../../apps/backend/src/platform/http/configure-http.ts) keeps its order without the `enableCors` step: request logging, security headers, body parsers, prefix and versioning.

With an empty list the `cors` package only passes the request on, so removing the call keeps today's default behavior, including the 404 for `OPTIONS`. A leftover `CORS_ORIGINS` is ignored like any other undeclared variable ([TDR-020](../../../tdrs/020-backend-foundation-setup.md)).

If a browser ever has to call the backend directly, such as from another site, that is a new decision.

### Database impact

Classification: None.

Only HTTP setup and settings change. No query or table is involved.

### Technical steps

Under TD-062 the owner approved this order on 2027-01-01: behavior first, so the tests prove the change before the code around it goes. Each authored behavior change follows TD-061's test-first cycle.

1. Change the HTTP tests to expect no CORS header and a 404 for `OPTIONS` while the variable lists the calling site. They fail on today's code. Then remove the `enableCors` call and `cors-options.ts`.
2. Change the settings tests to expect that any value of the variable, a malformed one included, is ignored: startup succeeds and the validated settings do not contain it. Cover values from `.env` and from the process environment. They fail on today's code. Then remove the schema entry, its message, and the three helpers that only it uses.
3. Remove the tests of the old list and the variable from the other suites' setup. Keep the security header, error response and request logging checks that share a file with them, and rename that file to `http-security.e2e-spec.ts`.
4. Update `.env.example`, both READMEs, the [setup record](../../setup/backend-scaffold.md), and the "until T026" notes in the decision documents.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Decision register](../../../tdrs/decisions.md) | TD-085, TD-069 | Updated on 2027-01-01: TD-085 added; the CORS part of TD-069 superseded, its body limit part unchanged |
| [Security and rate limiting](../../../tdrs/008-security-and-rate-limiting.md) | TD-085 | Updated on 2027-01-01; the old rules are marked as history |
| [Backend foundation](../../../tdrs/020-backend-foundation-setup.md), [Frontend foundation](../../../tdrs/022-frontend-foundation-setup.md), [TDR index](../../../tdrs/README.md) | TD-085 | Updated on 2027-01-01 |
| [Backend architecture](../../architecture/002-backend-architecture.md) | TD-085 | Updated on 2027-01-01 |
| [OWASP coverage](../../../tdrs/014-owasp-security-coverage.md) | TD-085 | No updates required: it only says that CORS does not replace the request-forgery check |
| [PRDs](../../../prds/README.md) and [ERD](../../database/database.md) | — | No updates required: no product rule or table changes |

### Verification

The changed HTTP and settings tests, then every backend unit and end-to-end suite, `pnpm lint`, `pnpm format:check` and the backend type check. Search the code for `CORS_ORIGINS` and `enableCors`: only the tests that prove the variable is ignored may still name it. These are planned checks; none has run.

## Acceptance Criteria

- No response carries a CORS header, for any calling site and any value of the old variable.
- `OPTIONS` on an existing route still gets the 404 error response with its request ID, and is logged once.
- Security headers, body limits and the messages of the other settings are unchanged.
- No current document or example tells a developer to set `CORS_ORIGINS`.

## Sources and Related Tasks

- [T007](T007-security-cors.md) added the setting before the connection between the two servers was decided. This task removes that part and keeps its security headers.
- [T024](../frontend/T024-backend-connection.md) adds the frontend's own setting for the backend address.
- Previous-task review: no other task changes the CORS setting.
- Dependencies: none. T007 is merged.

## Planning Advisor

- Selection: 2027-01-01T16:05:39Z (recorded just after the answer), `gpt-6.3-astra` with high reasoning effort, through the OpenAI Codex CLI.
- Consultation: model, effort and read-only access verified on 2027-01-01. The Advisor agreed with the removal and the steps. It asked for cases from both `.env` and the process environment, and for T018 to depend on this task so that the order is enforced.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Removal | Remove `CORS_ORIGINS` now instead of keeping it empty | owner answer, 2027-01-01 conversation; TD-085 |
| Order (Q1) | This task runs before T018. The steps as listed in How | owner answer, 2027-01-01 conversation; TD-062 |

## Open Questions

None — all planning decisions resolved.

## Implementation Record

- Updated: 2027-01-02.
- Entry readiness: task and index were `Ready` on `main` (`7fa8fee`) with no dependency or blocker. Code and documents were revalidated against the plan before branching; no material drift.
- Reviewer selection: 2027-01-02T14:12:25Z (recorded just after the answer), `claude-opus-5-6` with `xhigh` reasoning effort, Anthropic (owner answer "claude opus 5.6 extra high", 2027-01-02 conversation; `xhigh` is the CLI name of that level).
- Git / Delivery: `Base branch`: `main` (`7fa8fee`); `Branch`: `chore/T026-remove-cors-setting`; `Delivery`: `—`. TD-073 guardrails passed before branching: `git status --porcelain` empty, `git fetch origin --prune` succeeded, `main` matched `origin/main`, and `git branch -a --no-merged HEAD` was empty.
- History: the current behavior in What and Example, "planned checks; none has run" in Verification and "none has run" statements describe the state at planning. `cors-options.ts` no longer exists and `http-security-cors.e2e-spec.ts` is now [http-security.e2e-spec.ts](../../../../apps/backend/test/http-security.e2e-spec.ts).
- Progress: Completed — How steps 1–4 delivered, gates passed and independent review approved.
- Changed paths: [configure-http.ts](../../../../apps/backend/src/platform/http/configure-http.ts) (`configureHttp` without `enableCors`); `cors-options.ts` deleted; [runtime-config.validation.ts](../../../../apps/backend/src/platform/config/runtime-config.validation.ts) (schema entry, message and `parseCorsOrigins`, `hasControlCharacter`, `EXACT_HTTP_ORIGIN` removed); tests under [apps/backend/test](../../../../apps/backend/test/) and the backend unit specs; [.env.example](../../../../apps/backend/.env.example), [backend README](../../../../apps/backend/README.md), root [README](../../../../README.md), [setup record](../../setup/backend-scaffold.md#cors-setting-removal--t026), TDR-008, TDR-020, the [decision register](../../../tdrs/decisions.md) and the [backend architecture](../../architecture/002-backend-architecture.md).
- Development method (TD-061, TD-062 order as approved): baseline before any change was 359 unit and 234 end-to-end tests, all passing.
  - Step 1 Red: 3 of 6 HTTP tests failed on the old code, each with the removed setting listing the caller (`access-control-*` headers present; preflight `204` instead of `404`). The 3 others started Green. Green: 6 of 6 after removing the call and `cors-options.ts`.
  - Step 2 Red: 7 unit tests and 21 end-to-end tests failed (13 in the settings suite, 3 of them changed tests, then 4 bootstrap and 4 built-process cases: setting still present in the settings, or startup refused a malformed value). The third changed test, on provider defaults, lost its `CORS_ORIGINS` assertion again in step 3; the unit and settings tests cover absence. Green: 323 unit and 64 targeted end-to-end tests.
  - Step 3: setup cleanup and the rename, with the suites staying Green.
- Acceptance evidence:
  - No CORS header for any site or value: `http-security.e2e-spec.ts` rejects every `access-control-*` header and `Vary: Origin` across 200, 400, 404, 413, 500 and `OPTIONS`; the settings and startup tests cover valid, empty and malformed values from `.env` and the process.
  - `OPTIONS` gets the correlated 404, logged once: the preflight cases in the same file.
  - Security headers, body limits and other messages unchanged: the 12 header assertions and the unchanged `PORT`, `BODY_LIMIT`, `LOG_LEVEL` and `DATABASE_URL` tests pass.
  - No current document or example tells a developer to set `CORS_ORIGINS`: the documents listed under Changed paths; remaining mentions are history.
- Validation: on 2027-01-02 with Node 26.15.1 and pnpm 12.23.0, `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:test` (323 tests, 17 files), `pnpm backend:test:e2e` (235 tests, 13 files) and `git diff --check` passed. `CORS_ORIGINS`, `enableCors`, `createCorsOptions` and `cors-options` appear in backend code only in tests proving the variable is ignored.
  - Independent review round 1: 2027-01-02T14:18:26Z to 14:20:24Z, `claude-opus-5-6` with `xhigh` reasoning effort, Anthropic (`claude` CLI `2.1.322`, session `2a226dc9-f7fd-462a-89fd-830c568a524b`, tools limited to Read, Grep and Glob; model and effort verified in its session record; working tree unchanged by the run). Reviewed the uncommitted changes against `main`, deleted and renamed files included. Outcome: `REQUEST_CHANGES`. Blocking: TDR-020 still said every row of the settings table is current. Non-blocking: a stale `Ready` sentence in the task index, the step 2 end-to-end failure count (confirmed as 21, breakdown added above), outdated test totals in the root README, two "Last updated" dates and the links in T007's record. The sentence in TDR-020, the index sentence and the dates were corrected.
  - Independent review round 2: 2027-01-02T14:20:53Z to 14:21:24Z, same session, `claude-opus-5-6` with `xhigh` reasoning effort (verified in its session record; working tree unchanged by the run). Reviewed the document corrections and the updated diff. Outcome: `APPROVE`, no blocking findings. It confirmed that no code, test or package changed since round 1. Its one actionable note, a blank line at the end of this file, was removed and `git diff --check` and `pnpm format:check` then passed.
  - Limits of both rounds: the reviewer ran no commands, so gate results and Red/Green history rest on the implementer's runs.
- Non-blocking observations: the root README still reports older test totals (554: 357 unit, 197 end to end); it was already stale before this task. Two links in [T007](T007-security-cors.md)'s completed record point to the removed `cors-options.ts` and the old test file name; that record is out of scope.
- Documentation: updated as listed under Changed paths. No updates required for PRDs or the ERD: no product rule or table changed.
- Blockers: None.
- Result: Completed — acceptance criteria, required checks, documentation and independent review (`claude-opus-5-6`, `xhigh` effort) passed on 2027-01-02. Task and index set to `Status: Completed` (`Delivery: —`) under TD-063. Nothing is committed or pushed.
- After completion: on the owner's answer (2027-01-02 conversation), the outdated test totals were removed from the root README before submission. It is a wording change only; no code or test changed, so no new review round was run.
- Submission: on 2027-01-02 at the owner's request, work commit `19e8967` was pushed and [PR #13](https://github.com/islamshalaby/Mini-library/pull/13) targets `main`. `Delivery` is now `PR Open`; the `—` above records the value during implementation.
