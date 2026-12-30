# T017 — Protect frontend responses with security headers and a content policy

Created: 2026-12-29
Status: Blocked
Delivery: —
Depends on: T016
Blocked by: Dependencies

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

## Open Questions

None — all planning decisions resolved.
