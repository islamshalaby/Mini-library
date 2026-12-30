# T014 — Build the design tokens and the first reusable components

Created: 2026-12-29
Status: Blocked
Delivery: —
Depends on: T013
Blocked by: Dependencies

## What

### Problem

The black-and-white design system exists only as documents. The frontend has no shared colors, sizes or components, so the first feature page would have to invent its own buttons and form fields.

### Current and desired behavior

Current: [design tokens](../../design-system/002-design-tokens.md) and the [component catalog](../../design-system/003-components.md) are written, but nothing implements them. T012 delivered a plain page. T013 adds language routes.

Desired: one set of tokens drives the whole look, and a small set of accessible components uses it in both directions: Button, Input with Field, Alert, Card, Table and AlertDialog.

### Example

A synthetic form field with an invalid email address:

- Starting state: a field with the label "Email" and the value `not-an-email`.
- Action: the page renders the field with an error message.
- Current behavior: no such component exists.
- Approved desired outcome: the message stays visible under the field, the input carries `aria-invalid="true"` and is linked to the message, and the border changes without moving the layout. No red is used, and the meaning does not depend on color. In Arabic the label and message start on the right.
- Sources: [distinguishable states](../../design-system/001-principles.md#distinguishable-states), [foundation components](../../design-system/003-components.md#foundation-components), TD-056.

### Scope

- Included: tokens, shadcn/ui setup on Base UI, the six components above with their states, and tests of their behavior.
- Excluded: Storybook, example compositions and approval of the token values (T015); page layout (T016); React Hook Form; every other component in the catalog, such as Badge, which arrives with its first real use.

## Why

T015 needs real components for the owner to review, and T016 needs them for the first real pages. Building them once avoids a different button on every page. The owner approved this position in the order (owner approval, 2026-12-29 conversation).

## How

### Architecture consultation

TD-056 and TD-057 already approve the look, Tailwind CSS and shadcn/ui. The owner chose Base UI as the primitive base on 2026-12-29. Radix was the alternative.

shadcn/ui copies component source into the project, so the project owns and maintains it. Planned locations under `apps/frontend/`:

| Path | Responsibility |
| --- | --- |
| `app/platform/theme/` | Token values and global styles |
| `app/shared/ui/` | The components |
| `app/shared/lib/` | Class-merging helper, if the components need it |
| `components.json` | shadcn/ui settings, with aliases to the paths above |

- Initialize with the `base-nova` style, neutral base color, CSS variables and right-to-left support. The first three cannot be changed afterwards.
- Initialization can rewrite the CSS file. Set it up against the real theme path first, then put the project's tokens in and check the result.
- Replace every generated color, dark-mode rule and rounded corner that conflicts with the token document. Use system fonts only.
- Review each package the shadcn/ui command adds, and drop what the six components do not need. `lucide-react` supplies the icons.
- Components hold presentation and accessibility only. They know nothing about books, loans or permissions.

### Database impact

Classification: None.

Presentation only; no data is read or stored.

### Technical steps

The owner approved this order on 2026-12-29 (TD-062). It moves from the simplest component to the one with the most behavior, so each step reuses what is already proven.

1. Recheck versions, then initialize shadcn/ui with the settings above. Record the exact command.
2. Put the documented token values into the theme file, including the shadow that flips in Arabic. Remove conflicting generated styles.
3. Button: primary, secondary, quiet, destructive, disabled and pending. A button inside a form states its type.
4. Input and Field: label, help text, error message and their links.
5. Alert, Card and Table.
6. AlertDialog: title, description, focus moves in and returns, Escape and explicit buttons.
7. Update the component catalog with what exists, and the setup record with commands and versions.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [TDR-022](../../../tdrs/022-frontend-foundation-setup.md#components-and-design-review) | TD-057 | Created: Base UI and initialization choices |
| [Design-system usage](../../design-system/004-usage.md) | TD-057 | Updated: Base UI replaces the open candidate |
| [Design-system index](../../design-system/README.md) | TD-057 | Updated: chosen base |
| [Design tokens](../../design-system/002-design-tokens.md) | TD-056 | Updated: links to this task and to the owner's review; values unchanged and still initial |
| [Technical register](../../../tdrs/decisions.md) | TD-057 | Updated: refinement |
| PRDs and their register | None | No updates required: no product rule changes |

### Verification

Follow TD-061. React Testing Library tests come first for each component and check what a user or screen reader meets:

- Button: role, name, disabled and pending states; a pending button cannot submit twice.
- Field: label, help and error are linked to the input; the error is announced as invalid.
- Alert: the meaning is available as text, not only by shade or icon.
- Table: headers belong to their cells.
- AlertDialog: opens, closes with Escape and its buttons, and returns focus to the control that opened it.

Appearance, contrast, zoom and real focus need a browser. T015 proves them on these same components before the owner approves them. Lint, format, type checks and the build also run. These are planned checks, not executed results.

## Acceptance Criteria

- The theme file holds the documented token values, and components use tokens instead of their own color values.
- Each of the six components has its documented states and passing behavior tests.
- Authored styles contain no color other than black, white and neutral gray, no dark theme and no remote font.
- Components use logical start and end positions, and the shadow direction follows the page direction.
- `components.json` writes new components to `app/shared/ui/`, and no second component folder exists.
- Every package added by this task is listed with its purpose in the setup record.

## Sources and Related Tasks

- [Principles](../../design-system/001-principles.md), [tokens](../../design-system/002-design-tokens.md), [components](../../design-system/003-components.md), [usage](../../design-system/004-usage.md).
- [shadcn/ui configuration](https://ui.shadcn.com/docs/components-json) and [right-to-left support](https://ui.shadcn.com/docs/rtl).
- Previous-task review: no earlier task implements the design system.
- Dependencies: [T013](T013-language-routes.md) must be delivered first.
- Next: [T015](T015-storybook-design-review.md).

## Planning Advisor

- Selection: 2026-12-29T08:54:03Z, `gpt-6.3-astra` with high reasoning effort, through the OpenAI Codex CLI.
- Consultation: settings verified for every round on 2026-12-29. The Advisor proposed splitting this task from the visual review, and warned that initialization can rewrite the CSS. Joint recommendation on Base UI; the planner corrected an argument about right-to-left support that applies to both bases. It also reviewed the saved file; its corrections are applied: the component list (Badge removed), and the starting settings went back to the owner as Q1.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Primitive base | Base UI | owner answer, 2026-12-29 conversation; TD-057 |
| Starting settings (Q1) | `base-nova`, neutral base color, CSS variables, right-to-left support | owner answer, 2026-12-29 conversation; TD-057 |
| First components | Button, input fields, alert, card, table and confirmation dialog | owner approval of the plan, 2026-12-29 conversation |
| Order | Tokens, Button, fields, the rest, dialog | owner approval of the plan, 2026-12-29 conversation; TD-062 |

## Open Questions

None — all planning decisions resolved.
