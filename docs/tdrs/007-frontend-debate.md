# Frontend Technology Debate Record

Update 2026-11-27: TD-057 replaces historical Material UI selection with Tailwind CSS/shadcn/ui; TD-056 selects Neobrutalism. Current decisions: [frontend](004-frontend.md) and [design system](../Engineering/design-system/README.md).

This is historical discussion. D-032 superseded original-language-only book metadata with multilingual books/categories; D-033 settled completeness/fallback and TD-055 approved the ERD. Current references: [frontend choices](004-frontend.md) and [localization requirements](../prds/005-localization-and-seo.md).

Document: TDR-007.

Debate date: 2026-11-24.

Status update 2026-11-25: pnpm/Zod were approved. Later frontend approvals selected React Router Framework/SSR/data tools, Material UI at that time, React Hook Form, i18next/react-i18next, /ar and /en routes, Arabic default, and deferred TanStack Query. Comparisons below preserve evolution, not current unresolved choices. See TDR-004/register for current status.

## Participants and Scope

At the owner's request, the primary agent and Astra 6 debated at high effort using product/technical requirements and primary tool sources. This was design discussion, not implementation/code review or owner approval.

## Discussion and Proposed Agreement

| Topic | Initial position | Objection/alternative | Proposed agreement |
| --- | --- | --- | --- |
| React execution | Vite browser app with React Router | Framework mode adds route organization/render/build options; worth comparing for public books | Browser-only conditional on SEO/share previews being nonessential; reconsider prerendering when needed |
| Framework mode without frontend runtime server | Adopt now for future migration? | Can run without runtime server, but adds build/render/data concepts and does not eliminate later migration work | Choose for demonstrated requirements, not speculative future need |
| Forms | Defer until repetition appears | Registration/recovery/books/payments/waivers already establish recurring forms | Recommend React Hook Form immediately |
| Schema validation | Add Zod with form tools? | Useful but not required by form library; intersects backend transport contracts | Separate decision, initially deferred |
| Components | Material UI | shadcn/ui also supports RTL/Arabic and owned customizable source | Initially favor Material UI to reduce maintenance; retain alternative for custom design priority |
| Server-data caching | TanStack Query | Adding loaders/global storage can duplicate ownership | One owner for backend data; clearly separate other state |
| Clean Architecture | Separate transport/presentation/rules | Classes/contracts for every simple read may add pointless complexity | Honor boundaries/dependency direction with need-based layers |

## Initial Recommendation Before Language/SEO Answers

Strict React/TypeScript, Vite browser app, declarative React Router, TanStack Query, Material UI, and React Hook Form.

This was conditional on SEO/share-preview requirements. Interface language was not yet approved and could not be inferred from location or conversation language.

If SEO mattered, compare React Router Framework SSR/prerendering first, then Next.js as needed. Prerendering requires a book-update policy while availability remains live backend data.

## Changes to the Initial Position

- Add React Hook Form because current requirements already need it.
- Recognize Framework mode as a serious alternative alongside Next.js.
- RTL is not exclusive to Material UI; implementation/maintenance/customization drives the comparison.
- Separate form-library choice from Zod and genuine architecture from ceremonial layers.

## Follow-up After Owner Clarification

The owner required bilingual interface and version-one SEO; original-language metadata was the policy at that historical point. The same Astra agent reviewed the choice again, superseding the browser-only recommendation.

- Recommend React Router Framework with public-page SSR above the independent backend; retain Next.js as an alternative.
- Astra challenged keeping TanStack Query automatically because framework loaders/actions/revalidation already own data. The primary agent accepted; start with built-ins and add Query only for demonstrated needs.
- Material UI/React Hook Form were still proposals then; integrate SSR correctly and avoid duplicate submission paths.
- New operational cost includes the rendering server, backend connectivity/timeout handling, and monitoring. Rendering only a shared shell does not make book content indexable.
- Interface localization alone did not translate metadata, so historical canonical/indexing design needed to account for identical original content across routes.
- Security/cache apply to HTML/route data too. Private data cannot enter shared cache; test both languages and initial HTML.

Current recommendation/status is in the [updated frontend document](004-frontend.md). The owner later approved tooling/default language; detailed indexing remains for design. Language/SEO/metadata questions have been answered and must not be asked again.

## References

- [React app-from-scratch tradeoffs](https://react.dev/learn/build-a-react-app-from-scratch).
- [React Router modes](https://reactrouter.com/start/modes).
- [React Router SPA/build](https://reactrouter.com/how-to/spa).
- [Material UI basic tables](https://mui.com/material-ui/react-table/).
- [Material UI RTL](https://mui.com/material-ui/customization/right-to-left/).
- [React Hook Form controlled components](https://react-hook-form.com/docs/usecontroller/controller).
- [shadcn/ui RTL](https://ui.shadcn.com/docs/rtl).
