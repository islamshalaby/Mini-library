# T016 — Give visitors a usable site frame, home page and error pages

Created: 2026-12-29
Status: Blocked
Delivery: —

## What

### Problem

After T015 the frontend has languages and approved components, but its pages are still plain. There is no header, no home page, and a visitor who opens a wrong address or meets a failure gets an undesigned message.

### Current and desired behavior

Current: no frontend exists. T013 will deliver plain Arabic and English pages with correct 404 statuses, and T012 a safe but undesigned error response.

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

## Open Questions

None — all planning decisions resolved. The task is Blocked only until T015 is delivered.
