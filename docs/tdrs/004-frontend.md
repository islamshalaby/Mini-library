# Frontend, Rendering, and Indexing Choices

Document: TDR-004.

Last updated: 2026-12-29.

## Approved

- React frontend with initial Arabic/English interface.
- Multilingual extensible book/category metadata under D-032. D-033 requires one complete translation and a default-data-language fallback, not both languages for every record.
- Public book SEO in version one.
- [Clean Architecture and code standards](005-clean-architecture-and-code-standards.md), including 500-line source limits and handler/service documentation.
- pnpm/Zod, with sharing boundaries in TDR-012.
- React Router Framework, public-content SSR, built-in data tools, React Hook Form, and i18next/react-i18next.
- Explicit `/ar/...` and `/en/...` routes, Arabic default, honoring route language and metadata-translation policy.
- Defer TanStack Query until a demonstrated need; do not automatically layer it onto framework data tools.

Related [product localization requirements](../prds/005-localization-and-seo.md).

[TDR-022](022-frontend-foundation-setup.md) records the frontend foundation approved on 2026-12-29: task order, the frontend server and its settings, compiler and lint choices, language-route behavior, Base UI, Storybook and response security. It is planned, not implemented.

## Choices After SEO Clarification

High-effort Astra 6 discussion changed the browser-only recommendation to React Router Framework with server-rendered public catalog/books; the owner then approved it. The framework uses Vite to build. This is a rendering/data/deployment choice, not merely replacing the build tool.

| Choice | Role/status |
| --- | --- |
| Strict React/TypeScript | Approved frontend development foundation |
| React Router Framework/SSR | Approved public-content/metadata server rendering |
| Framework loaders/actions/fetchers | Initial route loading, mutation, and revalidation foundation |
| Tailwind CSS | Approved styling with semantic tokens and latest compatible stable release at setup |
| shadcn/ui | Approved locally owned component source, replacing Material UI under TD-057; support both directions and SSR |
| React Hook Form | Repeated/complex forms and field-error integration |
| i18next/react-i18next | Interface/messages with matching server/client language and direction |
| TanStack Query | Deferred until shared-client/background-update needs justify it |
| Zod | Approved validation; contract-sharing scope is separate from form-library selection |

Business rules/permissions remain in the independent backend. Frontend server functions are thin presentation/orchestration adapters to its API, not duplicate domain logic or independent database access.

## Alternatives and Costs

- Next.js is a credible alternative with metadata/localization/server-component/cache concepts. React Router is selected; this comparison is rationale, not an open question.
- Prerendering can suit static-hosting constraints, but requires book-page update strategy and separation of metadata freshness from live availability. Do not add it to SSR without need.
- SSR requires a supported runtime, resources, errors/timeouts, backend connectivity, and monitoring rather than static files alone. Both apps may share a provider.
- TD-057 replaces Material UI at the owner's request. shadcn/Tailwind supports owned customization; review upstream source/updates while preserving local changes.
- Styling/components/localization must match between server and client. Test portals, direction, focus, and hydration. The previous Material UI style-cache integration is no longer required by the selected stack.

## Approved Design System

Monochrome `Neobrutalism`: bold typography, visible borders, and hard shadows using only white/black/grays. `Tailwind CSS` and `shadcn/ui` are approved in TD-056/TD-057; do not run a parallel Material UI component system.

The [design-system documents](../Engineering/design-system/README.md) define principles/tokens/components/usage. Exact values are a working visual specification. Important states use text/icons/shape with accessible focus. Covers display grayscale while original files are retained.

Follow the [version policy](019-dependency-version-policy.md). The primitive base is Base UI (owner answer, 2026-12-29); Radix was the alternative. SSR does not imply RSC, a separate dark mode, or an extra data-table package.

## Languages and Indexing

- Arabic defaults with explicit routes such as `/ar/books/:id` and `/en/books/:id`; switching language retains the book. Browser preferences do not override explicit route language. `/` redirects to `/ar`; [TDR-022](022-frontend-foundation-setup.md#language-routes) lists the redirect and 404 rules.
- i18next/react-i18next translates UI/messages/errors/labels. Set language/direction before client execution; handle mixed text.
- Language does not change Cairo dates or fine rules. Use requested metadata, else the entire `default_locale` translation under D-033. Default metadata language is separate from default UI language.
- Page metadata uses the same selected translation as content, respecting its actual language if different from the interface.
- Initial HTML contains public book content and metadata. Missing books return the proper HTTP status.
- Soft-deleted titles are absent from catalog/sitemap; authorized loan history remains available. Design exact direct-URL behavior with book pages.
- Design canonical URLs, sitemaps, and language tags from actual content. Translated navigation alone does not prove a translated book page or automatically justify separate indexing.
- Exclude private member/admin pages from indexing while retaining real authentication/authorization; robots rules do not secure data.
- SSR/metadata support discoverability, not a ranking guarantee.

## Data Ownership and Boundaries

- Start with framework route-data tools and explicit backend error/data mapping.
- Do not independently store the same resource in loaders and another client cache without synchronization ownership. Define TanStack Query's role/revalidation integration if later added.
- URLs own search/filter/page state; form tools own drafts/errors; local state owns menus/dialogs.
- Use one mutation path through framework tools; integrate forms without duplicate submissions.
- Share schemas under [contract boundaries](012-input-validation.md). Form-only fields do not automatically become API fields; backend authority is not transferred to the client.
- Borrow/return/payment revalidate availability, eligibility, and balance, respecting backend conflict decisions.
- No global server user-data cache, shared-cache private responses, or personalized data in public HTML.
- Clear protected client state on logout/identity change; also inspect resulting HTML, route data, and headers.

## Remaining Design

Frontend/language questions 10 through 15 were approved on 2026-11-25. Remaining work includes compatible versions and SSR integration; canonical/sitemap/language-tag/duplicate-content policy; and deployment/session/identity transport details. TD-076 settles server-side sessions; TD-079 lets the frontend server [pass their cookie unchanged](023-sessions-and-sign-in.md#passing-the-cookie--td-079).

No frontend application or packages were created by these approvals.

## References

Earlier choices were reviewed on 2026-11-24; styling/design-system sources on 2026-11-27:

- [React Router modes](https://reactrouter.com/start/modes).
- [Rendering](https://reactrouter.com/start/framework/rendering).
- [Data loading](https://reactrouter.com/start/framework/data-loading).
- [Route modules and metadata](https://reactrouter.com/start/framework/route-module).
- [Google multilingual sites](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites).
- [Tailwind theme variables](https://tailwindcss.com/docs/theme).
- [shadcn React Router](https://ui.shadcn.com/docs/installation/react-router).
- [shadcn semantic theming](https://ui.shadcn.com/docs/theming).
- [React Hook Form integration](https://react-hook-form.com/docs/usecontroller/controller).
- [shadcn RTL](https://ui.shadcn.com/docs/rtl).
