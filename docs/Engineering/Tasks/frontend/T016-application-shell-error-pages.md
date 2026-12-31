# T016 — Give visitors a usable site frame, home page and error pages

Created: 2026-12-29
Status: Completed
Depends on: T015
Blocked by: —
Delivery: Merged
Base branch: main
Branch: feat/T016-application-shell-error-pages
Target branch: main
PR: #11 (https://github.com/islamshalaby/Mini-library/pull/11)
Merged commit: 691194902dd9d4d2eeaee3240ffebfa98bd7cbd5
Merged at: 2026-12-31T11:37:17Z

## What

### Problem

After T015 the frontend has languages and approved components, but its pages are still plain. There is no header, no home page, and a visitor who opens a wrong address or meets a failure gets an undesigned message.

### Current and desired behavior

Current: T012 delivered a plain page and safe error responses. T013 adds Arabic and English pages with localized 404 responses.

Desired: every page shares one accessible frame with the library's name and the language switch. The home page introduces the library. Not-found and failure pages explain the problem in the visitor's language and offer a way back, without technical details.

### Example

- Starting state: the built server is running, and a test route throws an error whose text is `SENTINEL_FAILURE`.
- Action: a visitor opens that page in Arabic.
- Current behavior: no such page exists.
- Approved desired outcome: a response with status 500 shows a short Arabic explanation and a link to the home page inside the normal frame. `SENTINEL_FAILURE`, the stack and server file paths appear nowhere in the response. The language switch may still carry the page address, as it does on every page.
- Sources: [PRD-005](../../../prds/005-localization-and-seo.md) (errors work in both languages), [TDR-022](../../../tdrs/022-frontend-foundation-setup.md#server-and-runtime-settings--td-074).

### Scope

- Included: page frame, home page, not-found page, unexpected-error page, page titles and descriptions, in both languages.
- Excluded: links to features that do not exist yet, sign-in, search, canonical addresses and language tags, backend error mapping (first API use), and response headers (T017).

## Why

Every feature page will sit inside this frame, and PRD-005 requires navigation, messages and errors in both languages. Building the frame first means features add only their own content. The owner approved this position in the order (owner approval, 2026-12-29 conversation).

## How

### Architecture consultation

No new architecture. The frame lives in the language layout route from T013, under `app/routes/` and `app/root.tsx`, and uses the components from T014 with the values approved in T015. A part of the frame moves to `app/shared/ui/` only if a second place needs it.

Provisional copy, approved as easy to change:

| Text | Arabic | English |
| --- | --- | --- |
| Name | `المكتبة الصغيرة` | `Mini-library` |
| Introduction | `مكتبة صغيرة لاستعارة الكتب.` | `A small library for borrowing books.` |
| Skip link | `تخطَّ إلى المحتوى` | `Skip to content` |
| Navigation landmark name | `التنقل الرئيسي` | `Main navigation` |
| Not-found heading | `الصفحة غير موجودة` | `Page not found` |
| Not-found explanation (from T013) | `الصفحة المطلوبة غير موجودة.` | `The requested page could not be found.` |
| Unexpected-error heading | `حدث خطأ` | `Something went wrong` |
| Unexpected-error explanation (from T013) | `حدث خطأ غير متوقع.` | `An unexpected error occurred.` |
| Way back | `العودة إلى الصفحة الرئيسية` | `Back to the home page` |

The home page's title is the name. Every other page's title is `<heading> — <name>`, and its description is its explanation.

Error behavior:

- **Before the response starts:** the correct status is sent, 404 or 500, with the localized page.
- **After the response has started:** the status can no longer change. Show the safe error content where recovery is still possible; otherwise end the response safely. In both cases the server logs only its fixed message.
- **If the frame itself fails:** a minimal page without the frame appears. It must not depend on translations having loaded.
- Development may show technical details; the built application never does.

### Database impact

Classification: None.

The pages show fixed interface text and call no backend.

### Technical steps

The owner approved this order on 2026-12-29 (TD-062). The frame comes first because every other page uses it.

1. Frame: skip link, header with the name linking home, language switch, and one main region.
2. Home page: name, introduction, and nothing that points to a missing feature.
3. Not-found page inside the frame, replacing T013's plain text.
4. Unexpected-error page, covering the three cases above. Its test route must not exist in the production build.
5. A title and description for every page, in the page's language.
6. Browser checks in both languages, then update the setup record and README.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [TDR-022](../../../tdrs/022-frontend-foundation-setup.md#provisional-copy) | TD-074 | Created: provisional copy |
| [PRD-005](../../../prds/005-localization-and-seo.md) | D-027 | No updates required: it already requires localized functions, messages and errors, and the copy is provisional |
| [Frontend architecture](../../architecture/003-frontend-architecture.md) | TD-052 | No further updates required: existing paths are used |

### Verification

Follow TD-061:

- HTTP: home, not-found and failure pages in both languages, with exact statuses, without the sentinel text, stack or server file paths, and without the requested address in the explanation. A failure after the response has started is also covered.
- Component: the frame has one main region, one main heading per page and working landmark names.
- Browser: the skip link is the first stop and moves focus to the content; the header and switch work with the keyboard; pages hold at 320 pixels wide; moving between pages updates the title.
- Build: the failure test route is absent from the production output.

These are planned checks, not executed results.

## Acceptance Criteria

- Home, not-found and error pages share the frame and appear in the visitor's language with the correct direction, except when the frame itself fails, in which case the minimal fallback appears.
- Each page has one main heading, a title and a description in its own language.
- Statuses are 200, 404 and 500 as appropriate whenever the failure is known before the response starts.
- No page in the built application shows a raw exception message, a stack, a server file path or diagnostics that repeat the requested address. Localized explanations are expected.
- The interface contains no link to a missing feature.
- Every function on these pages works with the keyboard alone.

## Sources and Related Tasks

- [PRD-005](../../../prds/005-localization-and-seo.md), [TDR-004](../../../tdrs/004-frontend.md), [visual principles](../../design-system/001-principles.md).
- Previous-task review: [T006](../backend/T006-http-foundation.md) settled backend API errors only. This task covers what a visitor sees.
- Dependencies: [T015](T015-storybook-design-review.md) must be delivered first.
- Next: [T017](T017-response-security.md).

## Planning Advisor

- Selection: 2026-12-29T08:54:03Z, `gpt-6.3-astra` with high reasoning effort, through the OpenAI Codex CLI.
- Consultation: settings verified for every round on 2026-12-29. Agreed to place this after the design review. The Advisor added the case of a failure after the response has started and clearer wording for what an error page may show. It also reviewed the saved file; its corrections are applied: the limits of the error-page guarantees.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Copy | Provisional name and introduction above | owner approval of the plan, 2026-12-29 conversation |
| Order | Frame, home, not-found page, error page | owner approval of the plan, 2026-12-29 conversation; TD-062 |
| Page copy | The further provisional texts, title form and descriptions in the copy table above | owner answer, 2026-12-31 conversation |
| Submissions | A `POST` or similar to a page is refused with a plain `405`, so that React Router's message, which repeats the address, never enters the page | owner answer, 2026-12-31 conversation |
| Components | The not-found and unexpected-error explanations sit in a `Card`. The header and links are plain elements with the approved tokens: none of the T014 components is a link, page heading or header | owner answer, 2026-12-31 conversation |
| Addresses React Router cannot draw | An address with an encoded line break redirects to itself without it, so that it is found missing inside the frame. An unknown request method gets a plain `405` | owner answer, 2026-12-31 conversation, after review round 1 |

## Open Questions

None — all planning decisions resolved.

## Implementation Record

- Updated: 2026-12-31.
- Entry readiness: task file and index showed `Status: Ready`, `Delivery: —` at entry, with no open question and prerequisite T015 `Completed` / `Merged` (PR #10, merge `55acb0c`). Its theme, components and stories are present on `main`.
- Reviewer selection: 2026-12-31, before 10:54:38Z (the exact time of the answer was not captured), `claude-opus-5-6` with `high` reasoning effort, Anthropic (owner answer, 2026-12-31 conversation).
- Git / Delivery: `Base branch`: `main` (`f09560d`); `Branch`: `feat/T016-application-shell-error-pages`; `Delivery`: `—`. The session started on the merged `feat/T015-storybook-design-review` with local `main` four commits behind. On the owner's answer (2026-12-31 conversation) `main` was fast-forwarded to `origin/main` and the branch created from it. `git status --porcelain` was empty, `git fetch origin --prune` succeeded and `git branch -a --no-merged HEAD` was empty.
- History: the current behavior in What and the `Ready` statements above this record describe the state at planning and entry.
- Progress: Completed — How steps 1–6 delivered, gates passed and independent review approved.
- Changed paths, under `apps/frontend/`:
  - Submissions: [refuse-submission.ts](../../../../apps/frontend/app/routes/refuse-submission.ts) (new), exported as `action` by `page-boundary.tsx`, `home.tsx` and `not-found.tsx`. In `routes.ts` the frame layout now wraps the `:lang` route, so that everything a page route throws is explained inside the frame.
  - Server: [server/main.ts](../../../../apps/frontend/server/main.ts) (`answerUndrawableRequests`), the `unmatched` route in `routes.ts`, and `action` in `root.tsx` and `root-redirect.tsx`.
  - Frame and pages: [frame.tsx](../../../../apps/frontend/app/routes/frame.tsx) (`Frame`, new), [language-layout.tsx](../../../../apps/frontend/app/routes/language-layout.tsx), [page-boundary.tsx](../../../../apps/frontend/app/routes/page-boundary.tsx) (new; the language-prefix loader moved here), [home.tsx](../../../../apps/frontend/app/routes/home.tsx), [routes.ts](../../../../apps/frontend/app/routes.ts), [root.tsx](../../../../apps/frontend/app/root.tsx) (last-resort page), [entry.server.tsx](../../../../apps/frontend/app/entry.server.tsx), [language-switch.tsx](../../../../apps/frontend/app/platform/i18n/language-switch.tsx) and both locale files.
  - Failing test pages: [failure.tsx](../../../../apps/frontend/test/routes/failure.tsx), [build-test-routes.ts](../../../../apps/frontend/test/build-test-routes.ts), [test-routes-server.ts](../../../../apps/frontend/test/test-routes-server.ts).
  - Checks: `frame.spec.tsx`, `page-boundary.spec.tsx`, [root.failure.spec.tsx](../../../../apps/frontend/app/root.failure.spec.tsx), [shell-pages.e2e-spec.ts](../../../../apps/frontend/test/shell-pages.e2e-spec.ts), [shell.spec.ts](../../../../apps/frontend/test/browser/shell.spec.ts), the changed `app/entry.server.spec.tsx`, and the changed expectations in `test/browser/language-switch.spec.ts` and `fixtures.ts`.
  - Configuration: `package.json` (`frontend:test:e2e` builds the test build), `playwright.config.ts`, `react-router.config.ts`, `tsconfig.vite.json`, `.gitignore`, `.prettierignore`, `eslint.config.mjs`.
- Acceptance evidence:
  - Shared frame, language and direction, minimal fallback → `shell-pages.e2e-spec.ts` (home, not-found, failures in both languages), `frame.spec.tsx`, `root.failure.spec.tsx` (frame and translations each failing).
  - One main heading, title and description → the same files count one `<h1>`, one `<title>` and one description per response.
  - 200, 404 and 500 → `shell-pages.e2e-spec.ts`, `language-routes.e2e-spec.ts`.
  - No exception text, stack, server path or repeated address → `shell-pages.e2e-spec.ts` searches the whole body, the data requests and the server log; the not-found explanation is checked within `<main>`.
  - No link to a missing feature → `frame.spec.tsx` lists every link of the home page.
  - No diagnostics for a submission → `shell-pages.e2e-spec.ts`: `POST`, `PUT`, `PATCH` and `DELETE` to documents and data requests.
  - Keyboard alone → `shell.spec.ts`: skip link first and focus on the content, header links, way back, at 320 pixels too.
  - Test route absent from the application build → `shell-pages.e2e-spec.ts` compares `build/` with `build-test/` and gets `404`.
- Development method (TD-061), approved TD-062 order:
  - Enablement: empty `Frame` and `PageBoundary` skeletons; the second build behind `FRONTEND_TEST_ROUTES`, read only while building, so that a production server has a page that fails. Exit evidence: the build comparison above.
  - Frame: 6 Red → Green. Not-found page: 2 Red → Green. Unexpected-error page: 3 Red → Green.
  - HTTP checks: the first run had two mistakes in the checks (the link carries `data-discover`; Node's `fetch` counts as a robot, so nothing streamed). Corrected, the remaining Red was the missing error titles and descriptions → Green.
  - Found by that correction: a part that failed before the response started gave status `500` with the loading state and, for that case, no log line. Red → Green in `entry.server.tsx`.
  - Failing frame or translations: 4 Red (no title; plain text when translations failed) → Green. One check was corrected: empty addresses in its hand-made manifest caused React warnings.
  - The existing T015 build check failed once because the frame used a class reserved for the review; the class was removed.
  - Browser checks passed on their first run. They cover behavior built above; skip-link focus, 320 pixels, title change on navigation, hydration of the error pages and recovery after a late failure were first checked in a browser there.
  - Skip target: the focus frame of `<main>` was cut off at the window's sides; 2 browser Red → Green by drawing it inside.
  - Giving up a render after an early failure now also calls `abort()`; a unit check of that path was already Green before the change.
  - Submissions: 7 HTTP Red → Green. Card: 2 component Red → Green.
  - Review round 1: 22 HTTP Red → Green (extra leading slash, line breaks, unknown methods, `/.data`). Its browser check was first written with a wrong address (`//ar/books` alone names another site); corrected, it started Green.
  - Old browser expectations changed with the approved design: the first Tab stop, the side of the language switch and the `404` heading.
- Validation (How step 6), Node `26.15.1`, pnpm `12.23.0`, 2026-12-31:
  - Baseline before any change, all exit `0`: lint, format check, type check, `frontend:test` (195), `frontend:test:e2e` (54 HTTP and build, 61 browser).
  - Delivered state, all exit `0`: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check`, `pnpm frontend:typecheck`, `pnpm frontend:test` (18 files, 220 tests), `pnpm frontend:test:e2e` (99 HTTP and build tests, 77 browser tests), `test/lint-rules.e2e-spec.ts` (79), `git diff --check`. Backend suites were not run: no backend file or dependency changed.
  - Home, skip link, the page after using it, narrow not-found and error pages were also looked at in screenshots.
- Documentation: updated the [setup record](../../setup/frontend-scaffold.md#application-shell-and-error-pages--t016), [frontend README](../../../../apps/frontend/README.md) and [TDR-022](../../../tdrs/022-frontend-foundation-setup.md) (provisional copy and language routes), the [technical register](../../../tdrs/decisions.md) (TD-047) and the `test/` row of the [frontend architecture](../../architecture/003-frontend-architecture.md). PRDs and their register need no change: no product rule changed. Visual principles and TDR-004 were checked against the frame.
- Independent review round 1: 2026-12-31T11:18:01Z to 11:20:43Z, `claude-opus-5-6` with `high` reasoning effort, Anthropic (`claude` CLI `2.1.322`, session `ba475b2b-9785-4104-af51-454bd5041fdf`, tools limited to Read, Grep and Glob; model and effort verified in its session record; working tree unchanged by the run). Reviewed the uncommitted changes against `main`, with every new file listed. Outcome: `REQUEST_CHANGES`.
  - Blocking: addresses starting with `//` or holding a line break matched no route, so React Router answered outside the frame, as an unexpected error, with its message repeating the address. Reproduced, then fixed as above.
  - Non-blocking: `POST /.data` carried the same message, and `OPTIONS` also lost the frame (both fixed); a stale comment in `not-found.tsx` (fixed); the title after a late failure and the `Allow` header of the page `405` (recorded below).
- Independent review round 2: 2026-12-31T11:26:51Z to 11:28:02Z, the same session, `claude-opus-5-6` with `high` reasoning effort (verified in its session record; working tree unchanged by the run). Reviewed the fixes on the regenerated changes. Outcome: `APPROVE`, no blocking findings. Three non-blocking ones: a submission to an address with a line break gets the `302`, not a `405` (recorded below), and two places where documents lagged behind the code, whose wording was corrected with this closing update.
- Limits of the review: the reviewer ran no commands and saw no rendering, so gate results, Red/Green history and appearance rest on the implementer's runs.
- Non-blocking observations:
  - A submission to an address with an encoded line break is redirected like any other request; a browser then asks with `GET` and finds the page missing. No check covers a submission there.
  - After a part fails in the browser, the tab keeps the page's own title, in the right language; `meta` does not see render errors.
  - The `405` that a page route gives to a submission has no `Allow` header; only the server's `405` for unknown methods sends it. Response headers are otherwise T017's.
  - A page added later must export `refuseSubmission` as its `action` unless it has a form; nothing checks that it did.
  - Without JavaScript, a part that fails after the response started stays on its loading state.
  - Any part that fails on the server before the response starts now gives the error page. A component that fails there on purpose, to be drawn only in the browser, would need its own error handling; none exists.
  - The last-resort page was checked through React Router's request handler in Vitest, not on the built server or in a browser. Its text is a second copy of the locale strings.
  - Screen reader announcements were not checked. Browser checks run in Chromium only.
- Blockers: None.
- Result: Completed — acceptance criteria, required checks, documentation and independent review (`claude-opus-5-6`, `high` effort) all passed on 2026-12-31. Task and index automatically set to `Status: Completed` (`Delivery: —`) under TD-063. Nothing was committed or pushed.
- Submission: 2026-12-31, owner request. Draft [PR #11](https://github.com/islamshalaby/Mini-library/pull/11) from `feat/T016-application-shell-error-pages` to `main`, work commit `ee1f92e`, plus the index note correction `8d82585`; `Delivery: PR Open`.
