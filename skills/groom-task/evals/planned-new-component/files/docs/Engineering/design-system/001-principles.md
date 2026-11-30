# Visual and Accessibility Principles

Date: 2026-11-27. References: TD-056/TD-057. Direction/palette are approved; details below are an initial implementation-review specification.

## Visual Character

- Clear large headings, whitespace, explicit black borders, and solid unblurred shadows on important elements.
- Rectangular buttons/fields/cards; avoid decorative roundness, gradients, glow, and glass effects.
- Concentrate visual weight in headings/primary actions, not all prose or every table cell.
- Passive information cards must not masquerade as controls. Detail links/actions have clear meaning and placement.
- Natural Arabic without letter stretching/tracking. Do not force all English text uppercase.
- Style never replaces eligibility/permission checks; backend remains authoritative.

## Monochrome Only

- Use neutral grays without blue/brown casts from [tokens](002-design-tokens.md).
- Override imported colored defaults, including destructive/error/focus/selection/chart/sidebar states.
- Icons are monochrome; style native selection accents neutrally where supported.
- Display covers grayscale while retaining original assets. Missing covers use the same monochrome identity.
- Respect user-selected forced colors/accessibility settings; do not globally filter the page or disable system colors to force branding.

## Distinguishable States

| State | Visual/behavioral expression |
| --- | --- |
| Available/success | Explicit text and check symbol; consequential outcomes remain visible |
| Unavailable/blocked | Reason, appropriate symbol, next action when possible |
| Warning | Warning symbol and problem-specific heading; yellow is unnecessary |
| Invalid input | Distinct boundary and persistent linked explanation, not placeholder/toast alone |
| Destructive | Clear verb/icon and double boundary or confirmation; no dependence on red |
| Selected/active | Black surface/white text or clear indicator with programmatic selected state |
| Disabled | Gray surface, no press effect, nearby accessible reason; not opacity alone |
| Loading | Stable layout/status indicator; do not announce success before backend confirmation |

## Reading and Accessibility

- Ordinary text targets at least 4.5:1 contrast. Large text has a different standard threshold, but retain the same target where feasible.
- Meaningful control/state cues target at least 3:1 where the non-text criterion applies; not every decorative separator needs that contrast.
- Project touch-target goal is at least 44 by 44 CSS pixels. WCAG's minimum target criterion specifies 24 by 24 with exceptions; distinguish the project standard.
- Keyboard focus is persistent and visible through an independent black/white treatment on light/inverted surfaces. Decorative shadows do not count as focus.
- Review clipping, scroll containers, sticky regions, and dialogs. Never remove outlines without a visible replacement.
- Keyboard operation, accessible names, heading/field order, and semantic states belong to each component from the start.
- Zoom must not clip Arabic or hide actions. Reflow at 320px; genuinely two-dimensional tables may use bounded scrolling while staying readable.
- Respect prefers-reduced-motion. No flashing, decorative movement, or positional transitions required to understand interaction.

## Language and Direction

- Resolve language/direction from the explicit route on the server, matching hydration values.
- Use logical alignment/spacing and mirror appropriate navigation arrows only, not all icons/numbers/covers.
- Fallback metadata may differ from UI language; mark its actual language/direction and isolate mixed text where needed.
- Isolate copy codes/email/mixed fragments appropriately; never reorder stored characters to achieve visual direction.

## References

- [W3C text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
- [Non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).
- [Target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).
- [Focus visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html).
- [Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).
- [shadcn RTL](https://ui.shadcn.com/docs/rtl).
