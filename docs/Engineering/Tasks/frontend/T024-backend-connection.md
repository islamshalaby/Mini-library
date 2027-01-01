# T024 — Connect the frontend server to the backend safely

Created: 2027-01-01
Status: Blocked
Delivery: —
Depends on: T021, T022, T023
Blocked by: Dependencies

## What

### Problem

The frontend server never calls the backend. Before any page can show a signed-in user, requests need one safe path: the right address, only the session cookie, and no writes from other sites.

### Current and desired behavior

Current: no backend address is configured. React Router refuses a write with a foreign `Origin`, but a write with no source, or marked only as `cross-site`, reaches the page (measured on 2027-01-01).

Desired: pages read and write through one server-side client. It passes the session cookie unchanged in both directions (TD-079). The server refuses every write that is not proven to come from our own site (TD-080).

### Example

- Starting state: a browser signed in to the site.
- Action: a form on another site posts to ours.
- Current behavior: the full foreign address is refused with 400; a post without source headers is not refused.
- Approved desired outcome: both are refused before any page code or backend call. The same form on our own site works.

### Scope

- Included: the backend address setting, the backend client, passing the cookie, the source check, and passing the visitor's address.
- Excluded: the sign-in page (T025), caching, retries, and calls from the browser straight to the backend.

## Why

T025 needs it, and testing it alone shows that no other cookie or header leaks.

## How

### Architecture consultation

The client is `app/platform/http/` with a server-only file. The source check is part of `server/`, before React Router, so it also covers data requests.

Approved with this plan:

- One new setting, `BACKEND_URL`, default `http://127.0.0.1:3000`, under the TD-060 rules. The backend's `CORS_ORIGINS` was a different setting, for sites whose pages call the backend from a browser; TD-085 removes it in [T026](../backend/T026-remove-cors-setting.md).
- The source check reads `Sec-Fetch-Site` first, and when it is absent compares `Origin` with the scheme, host and port on which the server received the request. When both are present and disagree, it refuses. An `Origin` of `null` proves nothing, and React Router refuses it anyway. A refused write gets a plain 403.
- Left to deployment planning: behind an HTTPS proxy the server receives plain HTTP, so this comparison and React Router's own would refuse our forms. The public address must be configured then, before the site runs behind such a proxy.
- From the visitor's request, the client passes on only the session cookie, the request ID, `Sec-Fetch-Site` when the browser sent it, and the address as `X-Forwarded-For` for T022. It takes that address from its own connection and ignores any the browser sends. Headers that HTTP itself needs, such as `Host` and `Content-Type`, are its own. It returns only the session cookie's `Set-Cookie`.
- A call stops after a fixed time. A backend that is down gives the existing localized error page, without details.

### Database impact

Classification: None.

The frontend has no database access. Session rows change only through the backend's endpoints.

### Technical steps

Under TD-062 the owner approved the order of the group's tasks on 2027-01-01. The owner approved the order of the steps below the same day: the source check must stand before the client can carry a session, and the client needs the setting. Each authored behavior change follows TD-061's test-first cycle.

1. Validate the setting.
2. Refuse unproven writes: foreign, missing, contradictory and `null` sources, and a different port or subdomain.
3. Build the client against a small fake backend: cookie in, cookie out, cookie cleared, nothing else passed.
4. Time limit and a backend that is down.
5. Repeat the main cases against the real backend.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Sessions and sign-in](../../../tdrs/023-sessions-and-sign-in.md) | TD-076 through TD-081 | Updated on 2027-01-01 with the approved decisions |
| [Frontend architecture](../../architecture/003-frontend-architecture.md) | TD-079, TD-080 | Updated on 2027-01-01 |
| [Frontend foundation](../../../tdrs/022-frontend-foundation-setup.md) | TD-075 | Updated on 2027-01-01: `no-referrer` kept and `BACKEND_URL` added to the settings |

### Verification

Unit tests, built-server tests and a browser test with a second site. Record exactly which headers the fake backend receives. Then `pnpm lint`, `pnpm format:check` and both type checks. These are planned checks; none has run.

## Acceptance Criteria

- A write reaches page code only with proof that it came from our own site.
- Of the visitor's headers, the backend receives only the listed ones, and the browser receives only the session cookie.
- The backend address, cookie and errors never reach the page or the logs.

## Sources and Related Tasks

- [TDR-023](../../../tdrs/023-sessions-and-sign-in.md), [T012](T012-frontend-scaffold.md) for settings, [T017](T017-response-security.md) for headers.
- Previous-task review: [T016](T016-application-shell-error-pages.md) refuses submissions on pages without forms. This task refuses by source, before pages.
- Dependencies: [T021](../backend/T021-sign-in.md), [T022](../backend/T022-sign-in-rate-limits.md) for the visitor's address, and [T023](../backend/T023-expired-session-cleanup.md) for the approved order.

## Planning Advisor

- Selection: 2027-01-01T16:05:39Z (recorded just after the answer), `gpt-6.3-astra` with high reasoning effort, through the OpenAI Codex CLI.
- Consultation: model, effort and read-only access verified for every round on 2027-01-01. The Advisor first believed a form token was required; the register showed it was only a proposal, and both agreed on the source check.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Cookie | Passed unchanged by the frontend server | owner answer, 2027-01-01 conversation; TD-079 |
| Foreign writes | Refuse anything not proven to be ours | owner answer, 2027-01-01 conversation; TD-080 |
| Referrer policy | Stays `no-referrer` | owner answer, 2027-01-01 conversation |
| Order and split | Feature by feature; this group runs T018 → T019 → T020 → T021 → T022 → T023 → T024 → T025, after T026 | owner answer, 2027-01-01 conversation; TD-062 |
| Setting, refusal and passed headers (Q1) | `BACKEND_URL`, a plain 403, and only the headers listed in How. A setting for the public address waits for deployment planning. The steps as listed in How | owner answer, 2027-01-01 conversation; TD-079, TD-080, TD-062 |

## Open Questions

None — all planning decisions resolved.
