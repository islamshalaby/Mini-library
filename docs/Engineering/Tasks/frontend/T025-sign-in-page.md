# T025 — Sign in and out from the site

Created: 2027-01-01
Status: Blocked
Delivery: —
Depends on: T022, T024
Blocked by: Dependencies

## What

### Problem

The backend can sign a person in, but the site has no page for it and never shows who is signed in.

### Current and desired behavior

Current: the site has a home page, a header with the name and the language switch, and error pages.

Desired: a visitor signs in from a page in Arabic or English, sees their name in the header on every page, and signs out from there.

### Example

- Starting state: the seeded super administrator, signed out.
- Action: open the Arabic sign-in page, enter a wrong password, then the right one, reload, and sign out.
- Current behavior: the page does not exist and answers 404.
- Approved desired outcome: the right password signs the person in, also after the reload, and signing out ends it (D-037). The typed email is kept after a refusal, and the header shows the name.

### Scope

- Included: the sign-in page, the header's signed-in state, the sign-out button, both languages, and no shared caching of personal pages.
- Excluded: registration, recovery, replacing a temporary password, the dashboard, and returning to the page the visitor came from.

## Why

It completes the first group: the owner can try sign-in in a browser.

## How

### Architecture consultation

The route module stays thin; form and parts go to `app/features/identity/` (TD-052). React Hook Form starts here (TD-020) with the shared contract from T021.

Approved with this plan:

- Addresses `/ar/sign-in` and `/en/sign-in`. After signing in, the visitor goes to the home page. Someone already signed in who opens the page goes there too.
- The header shows the name and a sign-out button, or a sign-in link.
- Every page that depends on the visitor, and the data React Router loads for it, is sent with `Cache-Control: no-store`.
- The form works once the page's JavaScript has loaded; the owner accepted this limit with `no-referrer`. Until then the button is disabled, so an early press is not refused with an error.
- Messages cover a wrong email or password, too many attempts and an unavailable service. No page needs a session yet, so a session that has ended simply brings back the sign-in link; a message for it comes with the first such page.

### Database impact

Classification: None.

No database access from the frontend.

### Technical steps

Under TD-062 the owner approved the order of the group's tasks on 2027-01-01. The owner approved the order of the steps below the same day: the header and sign-out need someone who is signed in. Each authored behavior change follows TD-061's test-first cycle.

1. Sign-in form: required fields, one submission at a time, each message, and the email kept after a refusal.
2. Header state on server-rendered pages, in both languages.
3. Sign-out, and the header after a session ends on its own.
4. Keyboard, focus on the error, screen-reader names, 320-pixel width and right-to-left layout.
5. Stories for the form's states, for the owner's visual review.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Sessions and sign-in](../../../tdrs/023-sessions-and-sign-in.md) | TD-076 through TD-081 | Updated on 2027-01-01 with the approved decisions |
| [User accounts](../../../prds/001-user-accounts.md) | D-036 through D-042 | Updated on 2027-01-01 |
| [Design system](../../design-system/README.md) | TD-056, TD-057 | No change needed: the page uses the approved components |

### Verification

Component tests, and browser tests against the real backend and test database, in both languages: the whole example, two browsers, a stopped backend and too many attempts. Then `pnpm lint`, `pnpm format:check` and both type checks. These are planned checks; none has run.

## Acceptance Criteria

- The example works in Arabic and English in a real browser with the real backend.
- A reload keeps the visitor signed in, and signing out in one browser leaves another signed in.
- HTML and data responses that depend on the visitor carry `Cache-Control: no-store`.
- The form can be used with the keyboard alone, and errors are announced.

## Sources and Related Tasks

- [User accounts](../../../prds/001-user-accounts.md), [TDR-023](../../../tdrs/023-sessions-and-sign-in.md), [T014](T014-design-tokens-components.md), [T016](T016-application-shell-error-pages.md).
- Previous-task review: T016 built the frame and left sign-in out.
- Dependencies: [T024](T024-backend-connection.md), and [T022](../backend/T022-sign-in-rate-limits.md) for the too-many-attempts case.

## Planning Advisor

- Selection: 2027-01-01T16:05:39Z (recorded just after the answer), `gpt-6.3-astra` with high reasoning effort, through the OpenAI Codex CLI.
- Consultation: model, effort and read-only access verified for every round on 2027-01-01. The Advisor asked that this page show a lasting signed-in state and sign-out.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| JavaScript | The form may need it | owner answer, 2027-01-01 conversation; TD-080 |
| Forms | React Hook Form | TD-020 |
| Order and split | Feature by feature; this group runs T018 → T019 → T020 → T021 → T022 → T023 → T024 → T025, after T026 | owner answer, 2027-01-01 conversation; TD-062 |
| Page, header and messages (Q1) | As in How. The texts are provisional and easy to change. The steps as listed in How | owner answer, 2027-01-01 conversation; TD-062 |

## Open Questions

None — all planning decisions resolved.
