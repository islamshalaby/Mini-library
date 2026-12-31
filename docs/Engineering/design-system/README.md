# Mini-library Design System

Established: 2026-11-27.

Status: Owner-approved direction/colors/tools under TD-056/TD-057. Usage/components/tokens form an initial specification; detailed values need review in real examples before broad adoption. [T014](../Tasks/frontend/T014-design-tokens-components.md) implemented the tokens and the first six components on 2026-12-31; the owner's review is T015.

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

First visual review covers a button, invalid field, book card, alert, and loan table in both languages. The owner chose Storybook for this review on 2026-12-29. [T015](../Tasks/frontend/T015-storybook-design-review.md) plans it, and the owner's decision there turns the initial token values into approved ones. Nothing is installed yet.

## Related References

- [Frontend choices](../../tdrs/004-frontend.md).
- [Dependency versions](../../tdrs/019-dependency-version-policy.md).
- [Frontend architecture](../architecture/003-frontend-architecture.md).
- [Localization requirements](../../prds/005-localization-and-seo.md).
