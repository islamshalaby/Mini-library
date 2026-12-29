# T015 — Settle the visual design through a Storybook review

Created: 2026-12-29
Status: Blocked
Delivery: —

## What

### Problem

The colors, sizes and shadows in the design documents are initial values. Nobody has seen them on real components, and the documents ask for a review before they are used widely. There is no place where the owner can look at the components.

### Current and desired behavior

Current: [design tokens](../../design-system/002-design-tokens.md) are marked as initial. T014 will deliver components but no way to browse them.

Desired: Storybook shows every component state and a few realistic examples in both languages. The owner looks at them, decides, and the approved values replace the initial ones in the documents.

### Example

Illustrative review session with synthetic data:

- Starting state: the T014 components exist, and the token values are still initial.
- Action: the owner starts Storybook, opens the book card, and switches its toolbar from Arabic to English.
- Current behavior: Storybook is not installed.
- Approved desired outcome: the card shows the same book in the chosen language and direction, also with a missing cover and a very long title. The owner approves the values or lists changes. Changes are made here, and the token document then records the values as approved with the date.
- Sources: [first review acceptance](../../design-system/004-usage.md#first-review-acceptance); owner answer choosing Storybook, 2026-12-29 conversation.

### Scope

- Included: Storybook, stories for all T014 components, example compositions, browser checks on the built stories, the owner's review, and the resulting value changes.
- Excluded: new shared components; the real book card and loan table, which belong to their features; Storybook add-ons beyond its core; publishing Storybook; the final digit family for Arabic, although examples show both.

## Why

T016 and every feature after it will copy this look. A change now touches six components; the same change later would touch every page. The owner approved this position in the order (owner approval, 2026-12-29 conversation).

## How

### Architecture consultation

The owner chose Storybook. A development-only page inside the application was the alternative, with one tool less to maintain.

| Planned path under `apps/frontend/` | Responsibility |
| --- | --- |
| `.storybook/` | Storybook settings, with its own Vite configuration |
| `app/shared/ui/*.stories.tsx` | Stories beside each component |
| `design-review/` | Example compositions with synthetic data |
| `test/browser/` | Playwright checks that open the built stories |

- **Separate Vite configuration:** it shares Tailwind CSS and the path aliases, but leaves out React Router's plugin and the server build. Those expect a full application.
- **Compositions stay out of the product.** The book card and loan table here are examples built from shared components. They do not live in `app/features/` or `app/shared/ui/`, and the application never imports them.
- **Toolbar switch:** sets language and direction for every story, using T013's language list.
- **Telemetry:** turn Storybook's usage reporting off.

### Database impact

Classification: None.

Stories use synthetic data written in the files. Nothing is read from the backend.

### Technical steps

The owner approved this order on 2026-12-29 (TD-062). Automated checks pass before the owner looks, so the review is about taste rather than defects.

1. Recheck versions. Storybook and its React-Vite package were 11.1.2 on 2026-12-29 and accept the selected React, Vite and TypeScript. Install them and add the commands `frontend:storybook` and `frontend:storybook:build`.
2. Add the language and direction switch, starting with a browser check that fails without it.
3. Write stories for every state of the six components. If a browser check exposes a defect in a component, correct it there.
4. Write the compositions: a book card (translated, fallback language, missing cover, broken cover, long title), a loan table (mixed directions, amounts and both digit families) and a return confirmation. Write the check for each new behavior, such as the broken-cover fallback, before the behavior itself.
5. Run the complete list under Verification over all stories.
6. Ask the owner to review the colors, sizes, borders and shadows: approve them, or list changes that this task applies. This can only be decided once the components are visible. Record it as an Open Question at that point and set the task to `Blocked` until it is answered.
7. Apply requested changes to the tokens, repeat the checks, and update the token document, the design-system index and the setup record.

The owner's answer in step 6 is a design decision that this task needs. It is not an acceptance step: once it is recorded and applied, the task closes through the normal independent review (TD-063).

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [TDR-022](../../../tdrs/022-frontend-foundation-setup.md#components-and-design-review) | TD-057 | Created: Storybook as the review tool |
| [Design-system index](../../design-system/README.md) | TD-057 | Updated: Storybook settles the open tooling choice |
| [Design-system usage](../../design-system/004-usage.md) | TD-057 | Updated: `design-review/` location |
| [Frontend architecture](../../architecture/003-frontend-architecture.md) | TD-057 | Updated: both new paths |
| [TDR-010](../../../tdrs/010-testing-strategy.md) | TD-033 | Updated: role of stories in testing |
| [Design tokens](../../design-system/002-design-tokens.md) | TD-056 | Stay initial until the owner decides in step 6 |
| PRDs and their register | None | No updates required: examples follow existing rules |

### Verification

Playwright opens the built stories in Arabic and English and checks the review list in [first review acceptance](../../design-system/004-usage.md#first-review-acceptance):

- Colors that the project sets are black, white or neutral gray. Image pixels, browser defaults and colors forced by the user's system are not counted.
- Focus is visible on white and black surfaces and is not covered by other elements.
- The dialog moves focus in and returns it, in both directions.
- Content works at 320 pixels wide and at 200% zoom without cut text or hidden actions. The loan table may scroll inside its own frame.
- Reduced-motion and forced-colors settings are respected.
- Missing and broken covers show the fallback, and the title stays readable.

A build check confirms that no story, composition or Storybook file is part of the application's production build. These are planned checks, not executed results.

## Acceptance Criteria

- One documented command starts Storybook, and it shows every state of the six components and the three compositions in both languages.
- All checks under Verification pass on the built stories.
- The production build contains nothing from Storybook or `design-review/`.
- The owner's decision on the token values is recorded with its date, requested changes are applied, and the token document marks the values as approved.
- Storybook telemetry is off.

## Sources and Related Tasks

- [Design-system documents](../../design-system/README.md), TD-056, TD-057.
- [Storybook with Vite](https://storybook.js.org/docs/builders/vite).
- Previous-task review: no earlier task covers a design review.
- Dependencies: [T014](T014-design-tokens-components.md) must be delivered first.
- Next: [T016](T016-application-shell-error-pages.md).

## Planning Advisor

- Selection: 2026-12-29T08:54:03Z, `gpt-6.3-astra` with high reasoning effort, through the OpenAI Codex CLI.
- Consultation: settings verified for every round on 2026-12-29. Planner and Advisor jointly recommended a page inside the application; the owner chose Storybook. The Advisor then added the separate Vite configuration, the limits of the color check and the complete review list. It also reviewed the saved file; its corrections are applied: the order of checks and authored behavior.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Review place | Storybook | owner answer, 2026-12-29 conversation; TD-057 |
| Order | Storybook, examples, automated checks, owner review | owner approval of the plan, 2026-12-29 conversation; TD-062 |

## Open Questions

None — all planning decisions resolved. The task is Blocked only until T014 is delivered. The owner's decision on the visual values is part of the work itself, in step 6, and does not prevent the task from becoming Ready.
