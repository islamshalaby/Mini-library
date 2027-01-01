# Frontend Architecture

Status: General frontend organization approved on 2026-11-26 under TD-049/TD-052. Discuss feature implementation when building it, retaining approved tools, languages, and SSR.

Updated: 2027-01-01.

Covers React/React Router Framework. The [overview](001-project-overview.md) covers repository/contracts; the [backend](002-backend-architecture.md) covers NestJS modules.

## 1. React Foundations

Compose focused components using props. Keep state close to consumers, lifting to a common parent when needed. Store minimal state and derive values from existing facts. See [Thinking in React](https://react.dev/learn/thinking-in-react) and [state structure](https://react.dev/learn/choosing-the-state-structure).

Extract hooks to reuse React-dependent logic or isolate interactions. Calling one hook from two components does not automatically share state. See [custom hooks](https://react.dev/learn/reusing-logic-with-custom-hooks).

Handle user actions in event handlers; reserve Effects for external synchronization. Do not copy loader data into state or compute derived values through Effects. See [Effects](https://react.dev/learn/you-might-not-need-an-effect).

React does not mandate features/platform/shared names or a single folder tree. This is project organization using React Router capabilities.

## 2. Approved Frontend Layout

Relative to `apps/frontend/`; these folders have not been created:

| Path | Responsibility |
| --- | --- |
| `server/` | Express server for development and the built app: settings, startup, static files, response headers, and the refusals and redirect that React Router cannot make itself (T016). The only frontend place that imports Express (TD-074) |
| `.storybook/` | Storybook configuration for design review (T015) |
| `design-review/` | Example compositions with illustrative data, for Storybook only; never in the production build (T015) |
| `app/root.tsx` | App composition and general integrations |
| `app/routes.ts` | Route definitions/module wiring |
| `app/routes/` | Routes/loaders/actions/page data/errors |
| `app/features/identity/` | Accounts/authentication interactions |
| `app/features/catalog/` | Search/book display/catalog interactions |
| `app/features/circulation/` | Loans/fines/payments/returns |
| `app/platform/http/` | Backend transport with server/browser separation |
| `app/platform/i18n/` | Language/direction/translation integration |
| `app/platform/security/` | What pages need for the content policy (TD-075), such as its nonce (T017) |
| `app/platform/theme/` | CSS tokens, Tailwind CSS, global styling, SSR |
| `app/shared/ui/` | Local customized shadcn/ui source and reusable presentation |
| `app/shared/lib/` | Independent general helpers as needed |
| `test/` | Shared test setup/fixtures, including pages only checks use, such as ones that fail on purpose; `app/routes.ts` names them only for the separate `build-test/` output (T016, T017) |

The `server/`, `.storybook/` and `design-review/` paths were approved on 2026-12-29 under TD-057/TD-074; the rest date from 2026-11-26. Code under `app/` does not import from `server/` or `design-review/`.

Compose with components/providers, not NestJS @Module/DI. Wire styling/translation/direction and primitive-specific providers in a clear root; do not add ThemeProvider without need.

Follow the [design system](../design-system/README.md) under TD-056/TD-057 and the [version policy](../../tdrs/019-dependency-version-policy.md).

## 3. Feature Internals

| Feature-local location when needed | Responsibility |
| --- | --- |
| `components/` | Rendering with clear inputs/callbacks |
| `hooks/` | React/form/framework interactions |
| `api/` | Feature transport adapters/mappings; `.server.ts` for server-only parts |
| `model/` | React-independent types/functions/mappings |
| `application/` | Independent multi-step orchestration only when justified |

These are available responsibilities, not an empty-folder template per page. Simple features may need only components and a transport adapter. Give genuinely independent domain logic a clear place, without duplicating official borrowing rules in the frontend.

Clean Architecture follows dependencies: components/hooks know React; independent logic imports neither React/component libraries nor HTTP details. Compose adapters at routes/feature roots.

Do not distribute network calls through visible components. Components display facts and express intent through callbacks/framework mechanisms; transport adapters handle requests/mappings. Shared Zod schemas belong at transport boundaries, while RHF owns form fields.

## 4. State Ownership

| Data | Initial owner |
| --- | --- |
| Route data, mutation result, revalidation | React Router loaders/actions/fetchers |
| Shareable search/filter/page | URL |
| Form values/field errors | React Hook Form |
| Local dialog/selection state | Nearby React state, lifted when necessary |
| Derived values | Compute from existing data, not another state copy |

Framework data ownership is approved. Do not duplicate a resource in other stores without explicit need/strategy. TanStack Query remains deferred; architecture approval adds no global store.

Define one form-submission path integrating RHF/framework tools without duplicate requests. Frontend validation improves interaction; backend validation/permissions/business rules remain binding.

## 5. Routes and SSR

Route modules connect rendering, loaders/actions, metadata, and route errors, remaining orchestration-focused. Extract reused logic/adapters appropriately; do not wrap every framework function merely to add a layer.

Follow app/routes.ts and route modules: [Route Modules](https://reactrouter.com/start/framework/route-module), [State Management](https://reactrouter.com/explanation/state-management).

- Public book content/metadata appears in initial HTML for SEO.
- Preserve /ar/... and /en/... with Arabic default. D-032/D-033 govern requested/full-fallback metadata; authorized history remains visible after soft deletion.
- Use `.server.ts` or the selected version's supported server-only mechanism. A route module is not itself `.server` merely because it has a loader.
- No frontend Prisma access; loaders/actions consume the backend REST API.
- The backend owns the session cookie; the frontend server passes only that cookie, unchanged (TD-079, not implemented).
- The frontend server refuses write requests that are not proven to come from our own site (TD-080, not implemented).
- Isolate identity/language/preferences per SSR request, not mutable user state in global singletons. Each request gets its own i18next instance.
- Frontend secrets/credentials never enter browser bundles/public loader data; account data never enters public cache.
- Tailwind CSS/shadcn/ui/localization use matching server/client language/direction, isolated request data, and reviewed portals. Implement integration at setup.

## 6. Shared Code and Tests

shared/ui must not import feature components. shared/lib is presentation-library independent. Feature-specific helpers stay within their feature even when several of its pages reuse them.

packages/contracts is public transport only. The frontend receives authorized backend data; hiding a button/local state cannot authorize sensitive work.

Use Vitest, React Testing Library, Playwright, and feature-appropriate integration/security/contract tests. Cover Arabic/English and important SSR paths; define details during implementation.

The 500-line limit and service/handler JSDoc remain. No app/packages were created by this document.

## References

External sources reviewed on 2026-11-25; pin versions at setup.

- [Thinking in React](https://react.dev/learn/thinking-in-react).
- [Choosing state structure](https://react.dev/learn/choosing-the-state-structure).
- [Custom hooks](https://react.dev/learn/reusing-logic-with-custom-hooks).
- [Effects](https://react.dev/learn/you-might-not-need-an-effect).
- [React Router route modules](https://reactrouter.com/start/framework/route-module).
- [React Router state management](https://reactrouter.com/explanation/state-management).
- [Server modules](https://reactrouter.com/api/framework-conventions/server-modules).
- [Approved frontend choices](../../tdrs/004-frontend.md).
- [Architecture/code standards](../../tdrs/005-clean-architecture-and-code-standards.md).
