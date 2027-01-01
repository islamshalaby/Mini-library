# Frontend Foundation Setup

Document: TDR-022.

Approved: 2026-12-29.

Related decisions: TD-074 and TD-075, with refinements of TD-040, TD-047, TD-057, TD-058, TD-064 and TD-065. TD-014, TD-020, TD-022, TD-033, TD-041, TD-046, TD-052, TD-056 and TD-061 through TD-063 remain binding.

## Approved Scope and Order

Source: owner answers, 2026-12-29 conversation. The owner chose to build the frontend foundation before accounts or the catalog, asked for the whole area to be planned now, and approved this TD-062 order:

1. [T011](../Engineering/Tasks/backend/T011-node-runtime-upgrade.md): upgrade the shared Node runtime, as a separate backend task.
2. [T012](../Engineering/Tasks/frontend/T012-frontend-scaffold.md): frontend workspace and server.
3. [T013](../Engineering/Tasks/frontend/T013-language-routes.md): Arabic and English routes and direction.
4. [T014](../Engineering/Tasks/frontend/T014-design-tokens-components.md): design tokens and first components.
5. [T015](../Engineering/Tasks/frontend/T015-storybook-design-review.md): design review in Storybook.
6. [T016](../Engineering/Tasks/frontend/T016-application-shell-error-pages.md): shell, home page and error pages.
7. [T017](../Engineering/Tasks/frontend/T017-response-security.md): security of frontend responses.

The runtime comes first so the frontend starts on a patched version. Routing comes before components because shadows, icons and spacing depend on direction. The owner sees the components before the shell uses them widely. Response security comes last so that it is tested against the real scripts and styles.

This is planning. No application, package or setting exists because of this document.

## Server and Runtime Settings — TD-074

Server-side rendering was already approved for book pages in search engines (D-028, TD-014, TD-022). It needs a second Node process beside NestJS: the frontend server turns data into HTML, and NestJS keeps owning data and rules.

- The project keeps its own small Express server, generated from React Router's official `node-custom-server` template. The ready-made `react-router-serve` was the considered alternative. It writes full request URLs to its log, which would expose future activation and recovery links (TDR-003), and it leaves static files without security headers.
- One server handles development, through Vite middleware, and the built application.
- The server lives in `apps/frontend/server/`. That directory is the only frontend place that may import Express. Application code under `apps/frontend/app/` may not.

| Setting | Missing value | Accepted explicit values |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | A nonempty host; actual binding must succeed |
| `PORT` | `5173` | Canonical decimal `^[1-9][0-9]*$` from 1 through 65535 |
| `BACKEND_URL` — approved 2027-01-01, added by [T024](../Engineering/Tasks/frontend/T024-backend-connection.md), not implemented | `http://127.0.0.1:3000` | The `http` or `https` address at which the frontend server reaches the backend |

- Port 5173 avoids the backend's 3000. It also matched the example of the backend's CORS setting, which TD-085 removes.
- Follow the TD-060 rules: a default applies only when a setting is absent, an invalid value stops startup before listening, and the message names the setting without its value. A busy port stops startup. The server never picks another port.
- The command decides the mode. `frontend:dev` is development and `frontend:start` is production. The launcher sets `NODE_ENV` to match, and an explicit conflicting `NODE_ENV` stops startup.
- There is no access log yet. The server reports startup and unexpected errors with fixed text, never a request URL, query, header or raw error message. Frontend request logging is designed with operations.

## Compiler and Lint

- TypeScript `6.0.3`, not the latest `7.1.2`, because `typescript-eslint` supports only versions below 6.1.0. See the [version policy](019-dependency-version-policy.md#approved-frontend-exception).
- The existing ESLint, Prettier and 500-line rules cover the frontend, with `eslint-plugin-react-hooks` added for it. See [code standards](005-clean-architecture-and-code-standards.md#frontend-coverage).
- `apps/frontend/build/` and `apps/frontend/.react-router/` are uncommitted build output, like `apps/backend/dist/`. They are ignored by lint and format, and the generated route types are still type-checked. No committed generated source becomes exempt.

## Language Routes

Refines TD-047:

- `/` answers 302 to `/ar`, because Arabic is the default. The browser's language is not consulted.
- Only `/ar` and `/en` are language prefixes. An unknown page under a valid prefix answers 404 in that language. Any other document path answers 404 in Arabic.
- Missing static files and framework data requests keep their own 404 and never receive an HTML page.
- The language switch keeps the current path and query.
- An address with an encoded line break answers 302 to the same address without it, with one leading slash. A method other than `GET`, `HEAD`, `POST`, `PUT`, `PATCH` and `DELETE` answers a plain 405. Both are settled by the frontend server, because React Router cannot draw a page for them (owner answer, 2026-12-31 conversation; [T016](../Engineering/Tasks/frontend/T016-application-shell-error-pages.md)).
- Use `i18next` and `react-i18next` directly (TD-046). Each request has its own instance. No language-detection package is needed, because the route alone decides.

## Components and Design Review

Refines TD-057:

- Base UI is the primitive base for shadcn/ui, with the `base-nova` style, the neutral base color, CSS variables and right-to-left support. Radix was the considered alternative. The style, base color and CSS-variable choices cannot be changed after initialization.
- Storybook is where the owner reviews components. A development-only page inside the application was the alternative. Stories and example compositions never enter the production build. Storybook telemetry stays off.

## Response Security — TD-075

This settles the frontend side that TD-029 left open.

| Response | Headers |
| --- | --- |
| Every response, including static files, redirects, data requests and errors | `X-Content-Type-Options: nosniff`; `Referrer-Policy: no-referrer`; `Cross-Origin-Resource-Policy: same-origin`; no `X-Powered-By` |
| HTML documents, including 404 and 500 pages, in addition | `Content-Security-Policy`; `X-Frame-Options: DENY`; `Cross-Origin-Opener-Policy: same-origin`; `Permissions-Policy: camera=(), microphone=(), geolocation=()` |

Policy for HTML in the built application, where `N` is a cryptographically random value that is new for every HTML response:

```text
default-src 'none'; script-src 'self' 'nonce-N'; style-src-elem 'self' 'nonce-N'; style-src-attr 'none'; img-src 'self'; font-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'
```

- The same `N` goes to React Router's `ServerRouter`, the React streaming renderer and Base UI's `CSPProvider`.
- If the real markup needs a looser policy, stop and ask the owner.
- The development server sends every other header but no Content-Security-Policy. This is a scope choice.
- `Referrer-Policy: no-referrer` was reviewed again and kept on 2027-01-01, with a known effect on forms sent before JavaScript loads ([TDR-023](023-sessions-and-sign-in.md#referrer-policy-kept)).
- `Strict-Transport-Security` belongs to deployment. A Content-Security-Policy limits injected code; it does not replace safe output or authorization.
- Implemented by [T017](../Engineering/Tasks/frontend/T017-response-security.md) on 2026-12-31 with the values above, unchanged. The [setup record](../Engineering/setup/frontend-scaffold.md#response-security--t017) says where they are set and what they limit. Approved exception to "every response" (owner answer, 2026-12-31 conversation): the empty `400`, `408`, `431` and `417` responses that Node sends before the application carry none of these headers.

## Provisional Copy

Name: `المكتبة الصغيرة` in Arabic and `Mini-library` in English. Introduction: `مكتبة صغيرة لاستعارة الكتب.` and `A small library for borrowing books.` The owner approved these as temporary text that is easy to change.

The other interface text of the frame and the error pages is temporary in the same way (owner answer, 2026-12-31 conversation). [T016](../Engineering/Tasks/frontend/T016-application-shell-error-pages.md#architecture-consultation) lists it.

## Deferred Until First Use

Backend client and API address, `packages/contracts/`, React Hook Form, sessions, canonical URLs, language tags, sitemap, deployment images, frontend request logging, load tests, the digit family for Arabic amounts and dates, a separate dark theme and remote fonts.

## References

Reviewed on 2026-12-29:

- [React Router custom-server template](https://github.com/remix-run/react-router-templates/tree/main/node-custom-server).
- [react-router-serve 8.5.5 source](https://github.com/remix-run/react-router/blob/react-router%408.5.5/packages/react-router-serve/cli.ts).
- [React Router security](https://reactrouter.com/how-to/security).
- [Base UI CSP provider](https://base-ui.com/react/utils/csp-provider).
- [shadcn/ui configuration](https://ui.shadcn.com/docs/components-json) and [Base UI as the default](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default).
- [Running TypeScript in Node](https://nodejs.org/download/release/v26.15.1/docs/api/typescript.html).
