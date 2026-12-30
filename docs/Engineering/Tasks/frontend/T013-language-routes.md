# T013 — Serve Arabic and English pages in the right language and direction

Created: 2026-12-29
Status: Ready
Delivery: —
Depends on: T012
Blocked by: —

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
