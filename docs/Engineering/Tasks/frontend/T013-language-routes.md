# T013 — Serve Arabic and English pages in the right language and direction

Created: 2026-12-29
Status: Completed
Depends on: T012
Blocked by: —
Delivery: Merged
Base branch: main
Branch: feat/T013-language-routes
Target branch: main
PR: #8 (https://github.com/islamshalaby/Mini-library/pull/8)
Merged commit: b18c9c66929654332e834e12eee858d1bf6116cd
Merged at: 2026-12-31T06:54:04Z

## What

### Problem

The interface must work in Arabic and English from version one (D-027), but the scaffold from T012 has one page in one language. Nothing decides the language, the text direction or what happens to an address without a language.

### Current and desired behavior

Current: [T012](T012-frontend-scaffold.md) delivered a single [index route](../../../../apps/frontend/app/routes.ts) at `/` with English text and no language switch. The [server tests](../../../../apps/frontend/test/server.e2e-spec.ts) cover the HTML response and the separate 404 responses for pages and assets.

Desired: `/ar` shows Arabic from right to left and `/en` shows English from left to right, already correct in the first HTML. The visitor can switch language without losing the page. Addresses without a valid language behave predictably.

### Example

Illustrative requests to the built server:

| Request | Approved desired outcome |
| --- | --- |
| `GET /` | 302 to `/ar` |
| `GET /ar` | 200, `<html lang="ar" dir="rtl">`, Arabic text |
| `GET /en` | 200, `<html lang="en" dir="ltr">`, English text |
| `GET /en/missing` | 404, page in English |
| `GET /fr` or `GET /missing` | 404, page in Arabic |
| `GET /assets/missing.js` | 404 without an HTML page |

Switching to English on `/ar?x=1` opens `/en?x=1`. Current behavior: `/` serves the English page with status 200. Neither language prefix has a route. Missing assets already return a plain 404. Sources: TD-047, [TDR-022](../../../tdrs/022-frontend-foundation-setup.md#language-routes), [PRD-005](../../../prds/005-localization-and-seo.md).

### Scope

- Included: language routes, redirect and 404 rules, translated interface text, `lang` and `dir`, the language switch, per-request isolation, and browser tests.
- Excluded: book and category translations (catalog feature), browser-language detection, canonical addresses and language tags, the digit family for Arabic, tokens and components (T014), and shell styling (T016).

## Why

Direction affects every component, shadow and icon, so it has to work before the design system is built. Fixing it later would mean reworking each component. The owner approved this position in the order (owner approval, 2026-12-29 conversation).

## How

### Architecture consultation

TD-046 already selects `i18next` and `react-i18next`, and TD-047 the `/ar` and `/en` routes with Arabic as the default. TDR-022 adds the exact redirect and 404 rules. Planned locations follow the [frontend architecture](../../architecture/003-frontend-architecture.md):

| Planned path under `apps/frontend/` | Responsibility |
| --- | --- |
| `app/platform/i18n/` | Supported languages, direction per language, i18next setup, translation files |
| `app/routes.ts`, `app/routes/` | Redirect, language layout, not-found route |
| `app/root.tsx` | `<html lang dir>` from the route |
| `test/browser/` | Playwright tests |

- **Isolation:** the server creates one i18next instance per request. A shared instance could mix the languages of two visitors.
- **Matching start:** the browser starts with the language of the address before React takes over the page, so nothing changes on screen.
- **Translations:** typed files inside the application, one shared group of texts at first. Features add their own later.
- **Switch:** a normal link to the same path and query under the other language.
- **Non-page requests:** static files and React Router data requests keep their own 404 responses.

### Database impact

Classification: None.

The text belongs to the interface and lives in files. No backend or database call is made.

### Technical steps

The owner approved this order on 2026-12-29 (TD-062). Server behavior comes first because plain HTTP tests can prove it. The browser tools arrive just before the first behavior that needs a browser.

1. Define the supported languages, their direction and the validation of a language prefix.
2. Add the routes: redirect from `/`, the language layout, and the 404 rules in the table above.
3. Add the translation files and the per-request i18next instance.
4. Set `lang` and `dir` in the first HTML.
5. Add Playwright with Chromium, running against the built server. Extend `frontend:test:e2e` to include it, or add a separate command and document it.
6. Start the browser side with the same language, proven by a page load without a hydration error.
7. Add the language switch and check it in the browser together with the not-found pages.
8. Run every HTTP and browser test again, and update the setup record and README.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [TDR-022](../../../tdrs/022-frontend-foundation-setup.md#language-routes) | TD-047 | Created: redirect, 404, switch and isolation rules |
| [TDR-004](../../../tdrs/004-frontend.md) | TD-047 | Updated: `/` redirects to `/ar` |
| [TDR-010](../../../tdrs/010-testing-strategy.md) | TD-033 | Updated: Playwright starts with Chromium |
| [Technical register](../../../tdrs/decisions.md) | TD-047 | Updated: refinement |
| [PRD-005](../../../prds/005-localization-and-seo.md) | D-027 | No updates required: it already sets Arabic as the default and the route language as binding |

### Verification

Follow TD-061 with these levels:

- Unit: language validation and direction; both translation files have the same keys and no empty text.
- HTTP against the built server: every row of the Example table; `/ar` and `/en` requested many times in parallel never mix languages.
- Browser: both pages load without hydration errors; direction is visibly correct; the switch keeps path and query, works with the keyboard and updates `lang` and `dir`; Back returns to the earlier language.

Browser tests fail on unexpected console errors. The network error that a deliberate 404 creates is expected and must be named in that test, not ignored everywhere. These are planned checks, not executed results.

## Acceptance Criteria

- Every row of the Example table holds on the built server.
- `lang`, `dir` and the text are correct in the first HTML, before JavaScript runs, and do not change after it runs.
- The language switch keeps path and query in both directions.
- Parallel Arabic and English requests never receive each other's language.
- A missing or empty translation fails a test.
- Browser tests run with one documented command.

## Sources and Related Tasks

- [PRD-005](../../../prds/005-localization-and-seo.md), [TDR-004](../../../tdrs/004-frontend.md), [visual principles](../../design-system/001-principles.md#language-and-direction).
- Previous-task review: no earlier task covers interface languages.
- Dependencies: [T012](T012-frontend-scaffold.md) delivered on `main` in [PR #7](https://github.com/islamshalaby/Mini-library/pull/7) on 2026-12-30 (merge `d6bc3dd`).
- Next: [T014](T014-design-tokens-components.md).

## Planning Advisor

- Selection: 2026-12-29T08:54:03Z, `gpt-6.3-astra` with high reasoning effort, through the OpenAI Codex CLI.
- Consultation: settings verified for every round on 2026-12-29. Joint recommendation on the redirect and on using the approved i18n packages directly. The Advisor added the separation of page and non-page requests and the handling of expected 404 errors in browser tests. It also reviewed the saved file and asked for no change here.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Address without a language | 302 to `/ar`; no browser detection | owner approval of the plan, 2026-12-29 conversation; TD-047 |
| Unknown pages | 404 in the route language, or Arabic without a valid one | owner approval of the plan, 2026-12-29 conversation; TD-047 |
| Packages | `i18next` with `react-i18next`, no detection package | TD-046; TDR-022 |
| Order | Routes, text, direction, browser tests, switch | owner approval of the plan, 2026-12-29 conversation; TD-062 |

## Open Questions

None — all planning decisions resolved.

## Implementation Record

- Updated: 2026-12-30.
- Entry readiness: task file and index showed `Status: Ready`, `Delivery: —` at entry, with no open question and prerequisite T012 `Completed` / `Merged` (PR #7). Its server, routes and tests are present on `main`. The Ready and Delivery statements above this record are planning history.
- Reviewer selection: 2026-12-30T10:54:05Z, `claude-opus-5-6` with `high` reasoning effort, Anthropic (owner answer, 2026-12-30 conversation).
- Git / Delivery: `Base branch`: `main` (`769e61c`); `Branch`: `feat/T013-language-routes`; `Delivery`: `—`. TD-073 guardrails passed before branching: `git status --porcelain` empty, `git fetch origin --prune` succeeded, `main` matched `origin/main`, and `git branch -a --no-merged HEAD` was empty.
- Progress: Completed — TD-062 steps 1–8 delivered, all acceptance criteria and gates passed, and independent review approved.
- Changed paths:
  - App: [root.tsx](../../../../apps/frontend/app/root.tsx) (`loader`, `Layout`, `ErrorBoundary`), [routes.ts](../../../../apps/frontend/app/routes.ts), [root-redirect.tsx](../../../../apps/frontend/app/routes/root-redirect.tsx), [language-layout.tsx](../../../../apps/frontend/app/routes/language-layout.tsx), [not-found.tsx](../../../../apps/frontend/app/routes/not-found.tsx), [home.tsx](../../../../apps/frontend/app/routes/home.tsx), [platform/i18n/](../../../../apps/frontend/app/platform/i18n/languages.ts) (`languages`, `i18n`, `locales`, `language-switch`, `raw-search`, type augmentation and specs).
  - Tests and configuration: [language-routes.e2e-spec.ts](../../../../apps/frontend/test/language-routes.e2e-spec.ts), [test/browser/](../../../../apps/frontend/test/browser/fixtures.ts), [server.e2e-spec.ts](../../../../apps/frontend/test/server.e2e-spec.ts), [home.spec.tsx](../../../../apps/frontend/app/routes/home.spec.tsx), [playwright.config.ts](../../../../apps/frontend/playwright.config.ts), [package.json](../../../../apps/frontend/package.json), [tsconfig.node.json](../../../../apps/frontend/tsconfig.node.json), `pnpm-lock.yaml`, [.gitignore](../../../../.gitignore), [.prettierignore](../../../../.prettierignore).
- Intended changes to T012 tests: `GET /` now redirects, so the server tests request `/ar` and expect the Arabic name; the Home test covers both languages. No assertion was removed.
- Acceptance evidence:
  - Every Example row on the built server → `language-routes.e2e-spec.ts`: `/` 302 to `/ar` without reading `Accept-Language`; `/ar` and `/en` 200; `/en/missing`, `/fr`, `/missing`, `/AR` and `/%65n` 404 in the stated language; missing asset plain 404; data requests keep their 404 without HTML.
  - `lang`, `dir` and text correct before JavaScript and unchanged after → HTTP assertions on the first HTML; `first-load.spec.ts` compares the page without JavaScript with the hydrated page on `/ar`, `/en`, `/en/missing` and `/fr`.
  - Switch keeps path and query both ways → HTTP `href` cases and `language-switch.spec.ts` (click, keyboard, Back, not-found pages, link `lang`/`hreflang`/`dir`, position by direction).
  - Parallel requests never mix → each call of `createI18n` returns its own instance, checked by `i18n.spec.ts`. The HTTP test with 100 interleaved `/ar` and `/en` requests is only a regression guard: with one instance temporarily shared between requests it still passed, because the render is synchronous, while `i18n.spec.ts` failed. The file was restored.
  - Missing or empty translation fails a test → `i18n.spec.ts` key and empty-text checks; `ar.ts` is also typed by `en.ts`.
  - One documented command → `pnpm frontend:test:e2e` (README, setup record).
- Development method: TD-062 approved order. TD-061 Red → Green:
  - Step 1: 7 assertion failures against a skeleton → 60/60 unit.
  - Step 2: 6 status failures (`/`, `/ar`, `/en`) → 30/30 HTTP. The 404 and asset rows already held and started Green.
  - Step 3: 6 unit and 6 HTTP failures → 66/66 unit. The parallel-request test failed here only because the text did not exist yet, so this is not isolation evidence.
  - Step 4: 6 `lang`/`dir` failures → 45/45 HTTP.
  - Steps 5–6: Playwright added as test enablement. The four first-load tests started Green, because step 3 already creates the instance from the address. Sensitivity was checked by temporarily starting the browser in English: `/ar` and `/fr` failed with React error #418, then the file was restored. No `entry.client.tsx` was needed.
  - Step 7: 7 unit and 9 browser failures → switch added. One browser test then failed on a real defect: the server rewrote `%20` as `+`. Three HTTP cases and four `rawSearch` cases failed first → root loader → Green.
- Implementation decisions within the approved scope: the switch is a plain `<a>` with a full page load; `/` redirects to exactly `/ar`, without its query; a path without a valid prefix switches to `/en` plus that path. The 404, error and switch-label texts are provisional copy written during implementation, beyond the approved name and introduction.
- Validation/reviews:
  - Executed on Node `26.15.1`, pnpm `12.23.0`, 2026-12-30, all exit `0`: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check` (after formatting one test file), `pnpm frontend:typecheck`, `pnpm frontend:test` (8 files, 80 tests), `pnpm frontend:test:e2e` (52 HTTP, 13 browser; the added `/?x=1` redirect assertion started Green), `pnpm backend:typecheck`, `pnpm backend:test` (359), `pnpm backend:test:e2e` (234, with `postgres-test`).
  - Development mode check: `/ar`, `/en`, `/en/missing` and `/fr` in headless Chromium showed no hydration warning or error other than the expected 404 message; screenshots showed Arabic from the right and English from the left.
  - Independent review round 1: 2026-12-30T11:19:18Z to 2026-12-30T11:21:53Z, `claude-opus-5-6` with `high` reasoning effort, Anthropic (`claude` CLI `2.1.322`, session `b737cbfd-406d-4921-8487-6947f23e0f70`, tools limited to Read, Grep and Glob, cost `$1.69`; model and effort verified in its session record; working tree unchanged by the run). Reviewed the uncommitted changes against `main`. Outcome: `APPROVE`, no blocking findings. Non-blocking observations: (1) if the root loader does not run, for example a `POST` answering 405, the switch link falls back to the re-encoded query; no current page submits a form; (2) a visitor's own `_routes` parameter is dropped from the switch link, so "exact query" in the README is slightly too strong; (3) a missing static file outside `/assets`, such as `/robots.txt`, gets the Arabic HTML 404, as in T012, while TDR-022 reads more broadly; (4) `/ar.data` and `/en.data` have no success test; add one with client-side navigation; (5) 404 pages have no `<title>`, which T016 covers; (6) status lines in TDR-004, TDR-022 and the frontend architecture still say the application does not exist. The reviewer ran no commands, so gate and Red/Green results rest on the implementer's runs.
- Documentation: updated [apps/frontend/README.md](../../../../apps/frontend/README.md), the root [README.md](../../../../README.md) and the [setup record](../../setup/frontend-scaffold.md). PRDs, TDRs and registers need no change: behavior matches TD-047 and TDR-022.
- Blockers: None.
- Result: Completed — acceptance criteria, required checks, documentation and independent review (`claude-opus-5-6`, `high` effort) all passed on 2026-12-30. Task and index automatically set to `Status: Completed` (`Delivery: —`) under TD-063. Submitted on 2026-12-31 at the owner's request: work commit `6b00617` was pushed and [PR #8](https://github.com/islamshalaby/Mini-library/pull/8) targets `main`. `Delivery` is now `PR Open`; the `—` above records the value during implementation.
