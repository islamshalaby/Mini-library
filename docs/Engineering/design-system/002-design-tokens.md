# Design Tokens

Date: 2026-11-27. Initial values for visual review. Monochrome direction is approved; documenting values is not final approval of every measurement. [T014](../Tasks/frontend/T014-design-tokens-components.md) implemented them, and the owner decides on them in [T015](../Tasks/frontend/T015-storybook-design-review.md).

Implemented 2026-12-31 in [`app/platform/theme/app.css`](../../../apps/frontend/app/platform/theme/app.css), which is now the source the components read. The values are still initial. Two points differ from the mapping below:

- The shadow flips on `:root[dir='rtl']`. The build rewrites `:root:dir(rtl)` into a list of languages, which would follow the language instead of the page direction.
- The file also names the other measurements on this page (separator, focus, control, container, motion and line-height values) and removes Tailwind's default corners and shadows.

## Semantic Colors

| Token | Initial value | Use |
| --- | --- | --- |
| `background` | `#FFFFFF` | Page background |
| `foreground` | `#171717` | Primary text |
| `card` / `popover` | `#FFFFFF` | Surfaces/portal content |
| `card-foreground` / `popover-foreground` | `#171717` | Surface text |
| `primary` | `#000000` | Primary action/inverted surface |
| `primary-foreground` | `#FFFFFF` | Text on black |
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

#D4D4D4 and #A3A3A3 suit appropriate decoration, not sole active-control identification on white. Gray does not automatically mean readable text.

## Calculated Contrast

Calculated using relative luminance for opaque pairs, not UI verification/certification. Opacity/overlays change actual pairs and require fresh review.

| Foreground | Background | Approximate ratio |
| --- | --- | --- |
| `#171717` | `#FFFFFF` | `17.93:1` |
| `#525252` | `#FFFFFF` | `7.81:1` |
| `#525252` | `#F5F5F5` | `7.17:1` |
| `#525252` | `#E5E5E5` | `6.20:1` |
| `#000000` | `#FFFFFF` | `21.00:1` |

Exclude #737373 ordinary text on #F5F5F5: approximately 4.35:1. Weight alone does not repair that contrast shortfall.

## Geometry and Measurements

| Group | Initial values | Rule |
| --- | --- | --- |
| Spacing | `4, 8, 12, 16, 24, 32, 48, 64px` | Shared scale, not scattered arbitrary values |
| Borders | `2px` controls; `3px` prominent frames; `1px` table separators | Errors/focus must not change layout size |
| Corners | `0px` surfaces/buttons/fields | Functional exceptions: radio indicators/spinner arcs |
| Hard shadow | `4px 4px 0 0 #000000` LTR | Negative horizontal offset in RTL |
| Pressed shadow | `0 0 0 0 #000000` | Reduce shadow without translating/reflowing controls |
| Focus | White `2px` gap and black `3px` frame | Independent layer; verify on black surfaces too |
| Controls | Minimum `44px`; large button `52px`; textarea minimum `120px` | Grow with text; do not clip Arabic |
| Container | Maximum `1200px`; gutters `16px` mobile / `24px` larger | Fluid reflow |
| Review widths | `320, 640, 1024, 1440px` | Test points, not four required component implementations |
| Motion | `0-120ms` non-positional changes | Remove unnecessary motion under reduced-motion preference |

## Typography

| Role | Initial size | Weight | Line height |
| --- | --- | --- | --- |
| Body | `16px` | `400-500` | `1.6` English; `1.75` Arabic |
| Secondary/field description | `14px` | `400-500` | `1.6-1.75` |
| Section heading | `24-32px` | `700` | `1.35-1.5` |
| Prominent page heading | Responsive `32-56px` | `700-800` if genuinely available | `1.2-1.45` |
| Buttons/labels | `16px` | `700` | Flexible with padding/minimum height |

Start with system fonts such as Arial, Tahoma, sans-serif without remote font calls. A future distinctive pair needs source/license/redistribution/script coverage/weights/self-hosting decisions. Do not presume unavailable font weights.

## Initial Tailwind/shadcn Mapping

Illustrative modern Tailwind CSS syntax, reviewed against the latest stable selected at setup. This is not an application file. The table above is the color reference.

```css
@import "tailwindcss";

@theme {
  --color-*: initial;
}

:root {
  color-scheme: light;
  --background: #ffffff;
  --foreground: #171717;
  --card: #ffffff;
  --card-foreground: #171717;
  --popover: #ffffff;
  --popover-foreground: #171717;
  --primary: #000000;
  --primary-foreground: #ffffff;
  --secondary: #f5f5f5;
  --secondary-foreground: #171717;
  --muted: #f5f5f5;
  --muted-foreground: #525252;
  --accent: #e5e5e5;
  --accent-foreground: #171717;
  --destructive: #000000;
  --destructive-foreground: #ffffff;
  --border: #000000;
  --input: #000000;
  --ring: #000000;
  --focus-gap: #ffffff;
  --disabled-background: #e5e5e5;
  --disabled-foreground: #525252;
  --radius: 0px;
  --stroke-control: 2px;
  --stroke-display: 3px;
  --control-min-height: 44px;
  --font-ui: Arial, Tahoma, sans-serif;
  --shadow-x: 4px;
  --shadow-brutal-value: var(--shadow-x) 4px 0 0 #000000;
}

:root:dir(rtl) {
  --shadow-x: -4px;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-focus-gap: var(--focus-gap);
  --color-disabled-background: var(--disabled-background);
  --color-disabled-foreground: var(--disabled-foreground);
  --radius-sm: var(--radius);
  --radius-md: var(--radius);
  --radius-lg: var(--radius);
  --radius-xl: var(--radius);
  --font-sans: var(--font-ui);
  --shadow-brutal: var(--shadow-brutal-value);
}
```

- Use semantic utilities such as bg-background/text-foreground/shadow-brutal. Change identity through tokens rather than many pages.
- Removing default palette reduces accidental colors but does not prevent arbitrary values or component defaults; audit those too.
- The example does not define every future component token. Review sidebar/chart/alert tokens rather than keeping colored defaults.
- Apply actual fonts/sizing/states/pressed-shadow/focus in component variants. Declaring a token does not implement behavior.
- Do not dim all text through parent opacity or merge focus into decorative box-shadow. Respect forced colors/user preferences.

## References

- [Tailwind theme variables](https://tailwindcss.com/docs/theme).
- [shadcn semantic theming](https://ui.shadcn.com/docs/theming).
- [W3C text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
