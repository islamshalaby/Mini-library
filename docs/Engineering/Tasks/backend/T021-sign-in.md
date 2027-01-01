# T021 — Sign in, identify the user and sign out

Created: 2027-01-01
Status: Blocked
Delivery: —
Depends on: T019, T020
Blocked by: Dependencies

## What

### Problem

A person with an account has no way to prove who they are. Every route is public, and no later feature can ask who is calling.

### Current and desired behavior

Current: the API has no business route, and the only open routes are the health probes.

Desired: a correct email and password start a session. The API says who is signed in, signing out ends the current session, and every route needs a signed-in user unless it is marked public.

### Example

- Starting state: the seeded super administrator (T019).
- Action: sign in, ask who is signed in, sign out, ask again.
- Current behavior: all three addresses answer 404.
- Approved desired outcome: the second call returns the name and role; the last one answers 401. Another browser signed in to the same account stays signed in (D-037). How lists the addresses and the text.

### Scope

- Included: the three endpoints, the session cookie, sign-in required by default, the public health probes, and the first shared contracts.
- Excluded: registration, rate limits (T022), temporary-password replacement, role permissions for library work, and every page.

## Why

This is the first point where the group gives a visible result, and the frontend tasks consume it.

## How

### Architecture consultation

Controllers and guards go to `modules/identity/presentation/http/`, and the sign-in steps to `application/` (TD-051).

Approved contract:

| Request | Success | Failure |
| --- | --- | --- |
| `POST /api/v1/auth/sign-in` with `email` and `password` | 200 with the user, and the cookie | 401 with one fixed text |
| `GET /api/v1/auth/me` | 200 with the user | 401 |
| `POST /api/v1/auth/sign-out` | 204, and the cookie is cleared, also without a session | — |

- The user has `id`, `name`, `email`, `role` and `emailVerified`. Fields are selected explicitly (TD-036).
- An unknown email, a wrong password, a stopped account and an expired temporary password get the same answer after the same work, so the answer does not reveal which accounts exist.
- Errors keep the Problem Details format (TD-068). Logs never hold the password or the cookie (TD-067).
- Second layer: `enableCsrfProtection()` and the package's own check also refuse foreign writes that reach it directly at the backend. TD-080 itself covers only the frontend server. Both read the `Sec-Fetch-Site` that T024 passes on. When a browser sent only `Origin`, T024 has already checked it and passes no source header, so this layer sees no browser request and allows it.
- Cookie: the package's `__Host-sid` with `HttpOnly`, `Secure`, `SameSite=Lax` and `Path=/`. It lasts as long as the longest session, 7 days; the server's limits decide, not the cookie. Chromium accepted it on both `localhost` and `127.0.0.1` without HTTPS (checked on 2027-01-01).
- Refusal text: `Incorrect email or password.` Sign-out is public, so it also works after a session has ended.
- `packages/contracts/` starts here with these Zod schemas (TD-043, TD-059). Both applications must be able to import it in development and in the built process.

### Database impact

Classification: Required.

Reads `users` and writes `sessions` through T020; no schema change.

### Technical steps

Under TD-062 the owner approved the order of the group's tasks on 2027-01-01. The owner approved the order of the steps below the same day: the contract comes first because every endpoint answers with it, and the guard closes all routes only after sign-in works. Each authored behavior change follows TD-061's test-first cycle.

1. Create the contracts package and prove that the built backend can import it.
2. Sign in: success, each refusal, equal answers, and a replaced session when the browser already had one.
3. Current user, then sign-out.
4. Turn on the global guard and mark the health probes public. Unknown addresses keep their 404.
5. Refuse a write that the browser marks as coming from another site.
6. Update the API notes and both READMEs.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Sessions and sign-in](../../../tdrs/023-sessions-and-sign-in.md) | TD-076 through TD-081 | Updated on 2027-01-01 with the approved decisions |
| [User accounts](../../../prds/001-user-accounts.md) | D-036 through D-042 | Updated on 2027-01-01 |
| [Repository organization](../../../tdrs/016-repository-organization.md) | TD-043, TD-059 | No change needed: the package starts with its first real contract, as approved |

### Verification

HTTP end-to-end tests on the built application with the real database: the whole example above, two browsers, every refusal, log contents, and the existing health, HTTP and startup suites. Then `pnpm lint`, `pnpm format:check` and both type checks. These are planned checks; none has run.

## Acceptance Criteria

- Sign-in, current user and sign-out work as in the example, with a cookie that page scripts cannot read.
- Refusals do not reveal whether an account exists or is stopped.
- A new route is closed unless it is marked public, and the health probes stay open.
- No password or session identifier appears in logs, errors or responses other than the cookie.

## Sources and Related Tasks

- [User accounts](../../../prds/001-user-accounts.md), [TDR-023](../../../tdrs/023-sessions-and-sign-in.md), [T006](T006-http-foundation.md) for error format.
- Previous-task review: no task covers sign-in.
- Dependencies: [T019](T019-password-hashing-and-super-admin-seed.md), [T020](T020-session-storage.md).

## Planning Advisor

- Selection: 2027-01-01T16:05:39Z (recorded just after the answer), `gpt-6.3-astra` with high reasoning effort, through the OpenAI Codex CLI.
- Consultation: model, effort and read-only access verified for every round on 2027-01-01. The Advisor split storage from the endpoints, and asked for shared contracts here and for public health probes.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Sessions per user | Several; sign-out ends the current one | owner answer, 2027-01-01 conversation; D-037 |
| Order and split | Feature by feature; this group runs T018 → T019 → T020 → T021 → T022 → T023 → T024 → T025, after T026 | owner answer, 2027-01-01 conversation; TD-062 |
| Contract and order of steps (Q1) | The addresses, returned fields, cookie and second check in How. One text for every refusal, so a stopped administrator is not told why. The steps as listed in How | owner answer, 2027-01-01 conversation; TD-062 |

## Open Questions

None — all planning decisions resolved.
