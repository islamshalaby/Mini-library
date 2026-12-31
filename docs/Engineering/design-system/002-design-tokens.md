# Design Tokens

Date: 2026-11-27. Approved by the owner on 2026-12-31 (owner answers, 2026-12-31 conversation), after seeing the components in Storybook and the changes listed under [approval](#approval-2026-12-31). The values below are the approved ones for the components that exist; a component added later is reviewed with its own tokens. The primary button's grays under the pointer and while pressed inside a [black section](#black-sections) were added during the review and approved separately the same day ([T015](../Tasks/frontend/T015-storybook-design-review.md#open-questions), Q2).

[`app/platform/theme/app.css`](../../../apps/frontend/app/platform/theme/app.css) is the source the components read, and `theme.spec.ts` compares it with values copied from this document. The shadow flips on `:root[dir='rtl']`: the build rewrites `:root:dir(rtl)` into a list of languages, which would follow the language instead of the page direction.

## Semantic Colors

| Token | Value | Use |
| --- | --- | --- |
| `background` | `#FFFFFF` | Page background |
| `foreground` | `#171717` | Primary text |
| `card` / `popover` | `#FFFFFF` | Surfaces/portal content |
| `card-foreground` / `popover-foreground` | `#171717` | Surface text |
| `primary` | `#000000` | Primary action/inverted surface |
| `primary-foreground` | `#FFFFFF` | Text on black |
| `primary-hover` / `primary-pressed` | `#171717` | Primary button under the pointer and while pressed |
| `secondary` / `muted` | `#F5F5F5` | Secondary surfaces |
| `secondary-foreground` | `#171717` | Secondary-surface text |
| `muted-foreground` | `#525252` | Readable secondary text |
| `accent` | `#E5E5E5` | Hover/light selection |
| `accent-foreground` | `#171717` | Light-highlight text |
| `destructive` | `#000000` | Destructive semantics with text/icon/other distinction |
| `destructive-foreground` | `#FFFFFF` | Inverted destructive-action text |
| `border` / `input` | `#000000` | Control/card boundaries |
| `ring` | `#000000` | Outer focus treatment |
| `focus-gap` | `#FFFFFF` | Visible inner focus separation |
| `disabled-background` | `#E5E5E5` | Disabled surface |
| `disabled-foreground` | `#525252` | Disabled text |
| `separator` | `#D4D4D4` | Lines between table rows |

#D4D4D4 and #A3A3A3 suit appropriate decoration, not sole active-control identification on white. Gray does not automatically mean readable text.

## Black Sections

A black section of a light page is marked `data-surface="inverted"`. It is not a dark theme: the attribute redefines these tokens and paints the section with its `background` and `foreground`, and what is drawn inside it, the focus frame included, uses the redefined values. A dialog opened from it is drawn outside it and stays light. Only `Button` has been reviewed and checked there; check another component when it is first placed on black.

| Token | Value inside the section |
| --- | --- |
| `background`, `card` | `#000000` |
| `foreground`, `card-foreground` | `#FFFFFF` |
| `primary`, `destructive`, `border`, `input`, `ring` | `#FFFFFF` |
| `primary-foreground`, `destructive-foreground`, `focus-gap` | `#000000` |
| `primary-hover` | `#E5E5E5` |
| `primary-pressed` | `#A3A3A3` |
| `secondary`, `muted`, `accent`, `disabled-background` | `#262626` |
| `secondary-foreground`, `accent-foreground` | `#FFFFFF` |
| `muted-foreground`, `disabled-foreground` | `#A3A3A3` |
| `separator` | `#525252` |
| Primary button shadow | none |

## Calculated Contrast

Calculated using relative luminance for opaque pairs, not UI verification/certification. Opacity/overlays change actual pairs and require fresh review.

| Foreground | Background | Approximate ratio |
| --- | --- | --- |
| `#171717` | `#FFFFFF` | `17.93:1` |
| `#525252` | `#FFFFFF` | `7.81:1` |
| `#525252` | `#F5F5F5` | `7.17:1` |
| `#525252` | `#E5E5E5` | `6.20:1` |
| `#000000` | `#FFFFFF` | `21.00:1` |
| `#FFFFFF` | `#262626` | `15.13:1` |
| `#A3A3A3` | `#000000` | `8.33:1` |
| `#A3A3A3` | `#262626` | `6.00:1` |
| `#000000` | `#E5E5E5` | `16.67:1` |
| `#000000` | `#A3A3A3` | `8.33:1` |

Exclude #737373 ordinary text on #F5F5F5: approximately 4.35:1. Weight alone does not repair that contrast shortfall.

## Geometry and Measurements

| Group | Values | Rule |
| --- | --- | --- |
| Spacing | `4, 8, 12, 16, 24, 32, 48, 64px` | Shared scale, not scattered arbitrary values |
| Borders | `2px` controls; `3px` prominent frames; `6px` double frames (two `2px` lines and the gap); `1px` table separators | Errors/focus must not change layout size; a double frame takes its width from the padding |
| Corners | `0px` surfaces/buttons/fields | Functional exceptions: radio indicators/spinner arcs |
| Hard shadow | `4px 4px 0 0 #000000` LTR | Negative horizontal offset in RTL |
| Primary button shadow | `2px` gap in the page color, then `4px 4px 0 2px #000000` | Keeps the shadow apart from the black button |
| Dialog shadow | `8px 8px 0 0 #000000` LTR | Raised above the controls inside it |
| Card padding | `24px` | All sides |
| Field error | `4px` bar at the start of the message | Beside the icon and the dashed input frame |
| Pressed shadow | `0 0 0 0 #000000` | Reduce shadow without translating/reflowing controls |
| Focus | White `2px` gap and black `3px` frame | Independent layer; verify on black surfaces too |
| Controls | Minimum `44px`; large button `52px`; textarea minimum `120px` | Grow with text; do not clip Arabic |
| Container | Maximum `1200px`; gutters `16px` mobile / `24px` larger | Fluid reflow |
| Review widths | `320, 640, 1024, 1440px` | Test points, not four required component implementations |
| Motion | `0-120ms` non-positional changes | Remove unnecessary motion under reduced-motion preference |

## Typography

| Role | Size | Weight | Line height |
| --- | --- | --- | --- |
| Body | `16px` | `400-500` | `1.6` English; `1.75` Arabic |
| Secondary/field description | `14px` English; `15px` Arabic | `400-500` | `1.6` English; `1.75` Arabic |
| Section heading | `24-32px` | `700` | `1.35-1.5` |
| Prominent page heading | Responsive `32-56px` | `700-800` if genuinely available | `1.2-1.45` |
| Buttons/labels | `16px` | `700` | Flexible with padding/minimum height |

The interface uses system fonts, without remote font calls: `system-ui, -apple-system, 'Segoe UI', 'Noto Sans Arabic', Tahoma, Arial, sans-serif`. Arabic letter shapes therefore differ between systems. A future distinctive pair needs source/license/redistribution/script coverage/weights/self-hosting decisions. Do not presume unavailable font weights.

## Approval, 2026-12-31

The owner saw the first values on the [Storybook stories](../Tasks/frontend/T015-storybook-design-review.md), asked for seven changes and approved the result.

| Changed | From | To |
| --- | --- | --- |
| Primary button shadow | The plain hard shadow | The same shadow held off by a `2px` light gap |
| Primary button and focus on black | Black on black | Inverted tokens in black sections |
| Double frames | `3px` | `6px` |
| Font | `Arial, Tahoma, sans-serif` | System interface font first |
| Arabic secondary text | `14px` | `15px` |
| Table header and row lines | White and black | `#F5F5F5` and `#D4D4D4` |
| Card padding | `16px` | `24px` |
| Dialog | `4px` shadow, gray consequence text | `8px` shadow, normal text color |
| Field error | Icon and dashed input | Also a `4px` bar |

## Tailwind Mapping

The mapping of these tokens to Tailwind's theme is in [`app.css`](../../../apps/frontend/app/platform/theme/app.css); it is not repeated here.

- Use semantic utilities such as bg-background/text-foreground/shadow-brutal. Change identity through tokens rather than many pages.
- Removing default palette reduces accidental colors but does not prevent arbitrary values or component defaults; audit those too.
- The theme does not define every future component token. Review sidebar/chart/alert tokens rather than keeping colored defaults.
- Apply actual fonts/sizing/states/pressed-shadow/focus in component variants. Declaring a token does not implement behavior.
- Do not dim all text through parent opacity or merge focus into decorative box-shadow. Respect forced colors/user preferences.

## References

- [Tailwind theme variables](https://tailwindcss.com/docs/theme).
- [shadcn semantic theming](https://ui.shadcn.com/docs/theming).
- [W3C text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
