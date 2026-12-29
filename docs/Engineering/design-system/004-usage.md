# Design-System Usage and Organization

Date: 2026-11-27. Implementation guide for future frontend setup, not a log of executed commands.

## Responsibility Locations

Relative to `apps/frontend/` under the approved architecture:

| Path | Responsibility |
| --- | --- |
| `app/platform/theme/` | CSS tokens/Tailwind/global styles, no business rules |
| `app/platform/i18n/` | UI language/direction/component messages |
| `app/shared/ui/` | Local customized shadcn source/general presentation patterns |
| `app/shared/lib/` | Independent shared helpers when needed, such as class merging |
| `app/features/*/components/` | Domain-aware compositions such as book cards/loan summaries |
| `design-review/` | Storybook-only example compositions with illustrative data, until their feature builds the real ones |
| `app/routes/` and `app/root.tsx` | Route data/orchestration/provider/style composition |

No CSS/React components in packages/contracts; it contains transport contracts. One frontend does not justify another component package or a duplicate components/ui source tree.

## Setup

1. Verify latest stable versions/compatibility under the [version policy](../../tdrs/019-dependency-version-policy.md); record findings before installation.
2. Integrate Tailwind CSS through official compatible React Router/build-tool instructions. Initial token examples use modern CSS-first syntax.
3. Configure aliases, shadcn/ui output to app/shared/ui, and actual CSS path; do not generate a parallel architecture.
4. Use Base UI as the primitive base (owner answer, 2026-12-29), with the `base-nova` style, neutral base color and CSS variables. These cannot be changed after initialization. Do not mix in Radix components.
5. Configure bidirectional/semantic-token support. React Router SSR does not imply RSC; do not copy another framework's setup blindly.
6. Add only needed components; review generated source/dependencies. shadcn distributes owned source requiring maintenance, not automatic preservation/upgrading of local customizations.

Record actual commands/version/options at setup. These documents do not supply a floating initialization command to rerun during deployment.

## Component Change Workflow

1. Establish the need and reuse an existing component where sufficient.
2. Review official source matching selected base/versions; add to its single approved location.
3. Apply tokens/variants; audit colored defaults, direction, fields/buttons/icons.
4. Keep domain composition in features, network/business rules outside general visible primitives.
5. Review Arabic/English/fallback/long content/error/loading/disabled states.
6. Run relevant component/integration/browser checks and document new variants with reasons.

Do not copy/tweak primitives per page or wrap every pure dependency. Source files stay under 500 lines; service/handler/transport functions follow meaningful JSDoc rules.

## SSR and Direction

- Load global styles through the framework-supported root/entry, not global mutable per-user style injection.
- Resolve lang/dir from the route on the server and match hydration; do not wait for a client Effect to flip layout.
- Review primitive direction providers/portal content per selected version; inheritance from a card may not cover every dialog.
- Automatic RTL transforms do not replace review, particularly pagination/navigation/menus/directional animation.
- Prefer CSS responsiveness over client viewport-driven first-markup changes.
- Do not generate unstable random IDs/client times for initial markup; use SSR-compatible React/version mechanisms.
- Shadows/navigation icons follow UI direction; fallback book text receives its own language/isolation without flipping the whole page.

## First Review Acceptance

- Primary/secondary/destructive/disabled/pending buttons with visible focus on white and black surfaces.
- Arabic/English long-text fields with associated errors/help, no clipped marks/names.
- Grayscale/missing/broken-cover cards with translated and fallback metadata.
- Distinguishable success/warning/error without colors; consequential results persist.
- Confirmation dialog keyboard/focus return in both directions.
- Readable mobile/zoomed loan table with amounts/identifiers/mixed direction.
- Audit inherited component colors/borders; authored UI remains monochrome.
- Verify keyboard/reduced-motion/forced-colors/unobscured focus using approved component/browser tools.

## Maintenance

A shared token change requires reviewing affected components/states, not one page. Upstream shadcn updates require diffs preserving local customization while checking behavior/dependencies/accessibility.

Distinctive fonts, dashboards, separate dark theme, or component-documentation tooling follow actual needs. This directory does not alter API contracts, product requirements, or approved module boundaries.

## References

- [shadcn React Router](https://ui.shadcn.com/docs/installation/react-router).
- [RTL](https://ui.shadcn.com/docs/rtl).
- [Default primitive base](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default).
- [Frontend architecture](../architecture/003-frontend-architecture.md).
- [Testing strategy](../../tdrs/010-testing-strategy.md).
