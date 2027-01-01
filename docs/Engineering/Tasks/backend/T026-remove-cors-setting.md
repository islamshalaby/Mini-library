# T026 — Remove the unused CORS setting

Created: 2027-01-01
Status: Ready
Delivery: —
Depends on: —
Blocked by: —

## What

### Problem

The backend has a setting, `CORS_ORIGINS`, for sites whose pages may call it straight from a browser. Under TD-079 no page does that: the browser talks to the frontend server, and the frontend server talks to the backend. The setting has no use, and it reads like the place for the frontend's address.

### Current and desired behavior

Current: [runtime-config.validation.ts](../../../../apps/backend/src/platform/config/runtime-config.validation.ts) validates the list and [cors-options.ts](../../../../apps/backend/src/platform/http/cors-options.ts) turns it into CORS options. Without the setting the backend sends no CORS headers. With it, the listed sites get them.

Desired: the setting and its code are gone. The backend never sends CORS headers, whatever the environment holds.

### Example

- Starting state (illustrative): `CORS_ORIGINS=https://reader.example` is set.
- Action: a page on `https://reader.example` requests a backend route.
- Current behavior: the response carries `Access-Control-Allow-Origin: https://reader.example` ([existing test](../../../../apps/backend/test/http-security-cors.e2e-spec.ts)).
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
