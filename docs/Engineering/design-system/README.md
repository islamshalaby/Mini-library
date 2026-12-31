# Mini-library Design System

Established: 2026-11-27.

Status: Owner-approved direction/colors/tools under TD-056/TD-057. [T014](../Tasks/frontend/T014-design-tokens-components.md) implemented the tokens and the first six components, and the owner approved their [values](002-design-tokens.md#approval-2026-12-31) in [T015](../Tasks/frontend/T015-storybook-design-review.md) on 2026-12-31. Usage and the components not built yet remain a specification.

## Approved Direction

- Neobrutalism: strong headings, visible borders, square surfaces, high contrast, and hard shadows.
- Only white, black, and neutral grays in authored styling, including errors/states/focus/icons.
- Tailwind CSS styling and locally owned customizable shadcn/ui component source replace Material UI.
- Initially Arabic/English interface with RTL/LTR and approved metadata translations.
- Latest stable releases at setup with compatibility, exact pins, and lockfile under TD-058.

## Documents

| Document | Purpose |
| --- | --- |
| [Visual/accessibility principles](001-principles.md) | Style identity, visual intensity, language, states |
| [Design tokens](002-design-tokens.md) | Colors, spacing, type, borders, shadows, styling integration |
| [Component catalog](003-components.md) | Primitives/states and library-feature compositions |
| [Usage](004-usage.md) | Locations, component additions, localization/SSR, verification |

## High-Effort Astra 6 Review

Prepared by the primary agent with Astra 6 review and official-source checks on 2026-11-27.

| Issue | Outcome |
| --- | --- |
| Boldness versus readability | Headings/borders/actions carry identity; long text/dense tables stay calm |
| States without color | Explicit text/icons/borders, not gray shade alone |
| Square geometry | Surfaces/buttons/inputs, without distorting radio indicators/spinner arcs |
| Directional shadows | Offset toward inline-end; focus remains independent |
| Covers | Grayscale display, retained original files, recognizable images/title/author |
| Primitive base | shadcn does not imply Radix; the owner chose Base UI on 2026-12-29 (TD-057) |
| Accessibility evidence | Specific color pairs were calculated; no implemented UI testing/certification |

## Scope

Start with light surfaces plus black/inverted sections or buttons. This does not add a separate dark theme. No automatic table engine, chart library, paid font, or remote font service.

First visual review covered a button, invalid field, book card, alert, and loan table in both languages, in Storybook (owner answer, 2026-12-29). [T015](../Tasks/frontend/T015-storybook-design-review.md) records it; the owner approved the changed values on 2026-12-31. `pnpm frontend:storybook` shows the stories.

## Related References

- [Frontend choices](../../tdrs/004-frontend.md).
- [Dependency versions](../../tdrs/019-dependency-version-policy.md).
- [Frontend architecture](../architecture/003-frontend-architecture.md).
- [Localization requirements](../../prds/005-localization-and-seo.md).
