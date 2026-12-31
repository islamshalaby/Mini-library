# T014 — Build the design tokens and the first reusable components

Created: 2026-12-29
Status: Completed
Depends on: T013
Blocked by: —
Delivery: Merged
Base branch: main
Branch: feat/T014-design-tokens-components
Target branch: main
PR: #9 (https://github.com/islamshalaby/Mini-library/pull/9)
Merged commit: 2e1b3168a71c80c53d65bd26f6fcb776ea1e1b3a
Merged at: 2026-12-31T09:08:24Z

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

## Implementation Record

- Updated: 2026-12-31.
- History: the current behavior in What and the `Ready` statements above this record describe the state at planning and entry.
- Entry readiness: task file and index showed `Status: Ready`, `Delivery: —` at entry, with no open question and prerequisite T013 `Completed` / `Merged` (PR #8). Its language routes are present on `main`.
- Reviewer selection: 2026-12-31T07:03:58Z (recorded just after the answer), `claude-opus-5-6` with `high` reasoning effort, Anthropic (owner answer, 2026-12-31 conversation).
- Git / Delivery: `Base branch`: `main` (`f406ae8`); `Branch`: `feat/T014-design-tokens-components`; `Delivery`: `—`. TD-073 guardrails passed before branching: `git status --porcelain` empty, `git fetch origin --prune` succeeded, `main` matched `origin/main`, and `git branch -a --no-merged HEAD` was empty.
- Progress: Completed — TD-062 steps 1–7 delivered, gates passed and independent review approved.
- Changed paths:
  - Theme: [app.css](../../../../apps/frontend/app/platform/theme/app.css) (moved from `app/app.css`) and [theme.spec.ts](../../../../apps/frontend/app/platform/theme/theme.spec.ts); [root.tsx](../../../../apps/frontend/app/root.tsx) imports it.
  - Components and their specs in [app/shared/ui/](../../../../apps/frontend/app/shared/ui/button.tsx): `button`, `input`, `field`, `alert`, `card`, `table`, `alert-dialog`.
  - Configuration: [components.json](../../../../apps/frontend/components.json), [package.json](../../../../apps/frontend/package.json), `pnpm-lock.yaml`, [vitest.config.ts](../../../../apps/frontend/vitest.config.ts), [tsconfig.json](../../../../apps/frontend/tsconfig.json), [tsconfig.node.json](../../../../apps/frontend/tsconfig.node.json), [tsconfig.vite.json](../../../../apps/frontend/tsconfig.vite.json).
  - Documentation: [setup record](../../setup/frontend-scaffold.md#design-system--t014), [component catalog](../../design-system/003-components.md#implemented--t014), [tokens](../../design-system/002-design-tokens.md), [design-system index](../../design-system/README.md), [frontend README](../../../../apps/frontend/README.md).
- Implementation decisions within the approved scope: `Field` is written with native elements, under the [catalog rule](../../design-system/003-components.md#shared-rules) that native controls are appropriate when sufficient, so that its links are in the server HTML; Base UI's `Field` adds `aria-describedby` only after hydration, and the generated `field` links nothing. `tsconfig.json` now holds the `~/*` alias, which the shadcn command requires. The shadow flips on `:root[dir='rtl']`, because the build turned `:dir(rtl)` into a list of languages. An invalid input has a dashed frame; a destructive button and an error alert have a double frame.
- Acceptance evidence:
  - Documented token values, used by components → `theme.spec.ts` compares `:root`, the right-to-left and Arabic overrides and the color mapping with values copied from the token document into the test, and rejects physical color utilities and literal hex classes in `.tsx` sources.
  - Six components with states and behavior tests → `button.spec.tsx` (9), `field.spec.tsx` (7, covering `Input`), `alert.spec.tsx` (3), `card.spec.tsx` (3), `table.spec.tsx` (2), `alert-dialog.spec.tsx` (7). The Example of this task is in `field.spec.tsx`, including its server HTML.
  - No color but black, white and gray, no dark theme, no remote font → `theme.spec.ts` scans the theme and every non-test module; the built stylesheet holds only `#000`, `#fff`, `#171717`, `#525252`, `#e5e5e5`, `#f5f5f5` and transparent, with no `@font-face` or `url(`.
  - Logical positions and shadow direction → `theme.spec.ts` rejects physical side utilities; the built stylesheet keeps `:root[dir=rtl]`; headless Chromium computed `-4px 4px` in `rtl` and `4px 4px` in `ltr`.
  - `components.json` writes to `app/shared/ui/`, one component folder → aliases in the file; `add` wrote there; `app/components` and `app/lib` do not exist.
  - Every package listed with its purpose → [setup record](../../setup/frontend-scaffold.md#design-system--t014); the lockfile diff against `main` only adds lines.
- Development method: TD-062 approved order. TD-061:
  - Step 1, disposable probe in a scratchpad clone (question: what `init` needs, writes and adds; exit: a known command and file list). No probe file was copied into the delivery. It showed that the alias must be in `tsconfig.json`.
  - Step 2: the first theme run failed because Vitest empties CSS, which is not behavioral Red; CSS processing was enabled for the theme folder. Then 7 assertion failures against the generated stylesheet, and an 8th after adding the Arabic line height → Green, apart from the two scans of the still-generated `button.tsx`. The direction selector later had its own Red (1) → Green.
  - Step 3: 6 Red against the generated `Button`; 3 cases (name and action, `type="button"`, disabled) started Green from the generated source → 9 Green.
  - Step 4: 6 Red against an empty `Field` skeleton, 1 started Green (no description) → 7 Green.
  - Step 5: 7 Red against the generated sources, 1 started Green (table scroll box) → 8 Green.
  - Step 6: 2 Red (action closes, centering); title, description, focus, Escape, cancel and outside press started Green from Base UI → 7 Green.
  - Static change without a test: the button no longer transitions its outline color, so the focus frame appears at once.
- Validation/reviews:
  - Executed on Node `26.15.1`, pnpm `12.23.0`, 2026-12-31, all exit `0`: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check`, `pnpm frontend:typecheck`, `pnpm frontend:test` (15 files, 174 tests), `pnpm frontend:test:e2e` (52 HTTP, 13 browser), `pnpm backend:typecheck`, `pnpm backend:test` (359), `test/lint-rules.e2e-spec.ts` (79), `git diff --check`. The backend end-to-end suite was not run: no backend file or backend dependency changed.
  - Disposable browser check, not a visual approval: `Button`, `Field` with `Input`, `Alert`, `Card` and `Table` rendered to static HTML with the built stylesheet in headless Chromium, in `ar`/`rtl` and `en`/`ltr`. Unstretched buttons and the input measured 45.6px high in English and 48px in Arabic (destructive 47.6px and 50px), corners `0px`, system font, a 3px black focus outline with a 2px white gap, a dashed 2px invalid input and double frames where intended. The script and screenshots were kept outside the repository.
  - Disposable built-server check: `home.tsx` temporarily rendered a `Field` and an `AlertDialog` through `~/` imports, then was restored. The production build compiled them; on `/ar` and `/en` at 320px and 800px the input was already linked, focus started on cancel, Escape returned it to the opener, the dialog fitted the width and the console had no error or warning.
  - Not verified: screen reader announcements (including the pending text, since a live region inside a button may not be read), contrast, zoom, forced colors and the owner's visual judgment.
  - Independent review round 1: 2026-12-31T07:19:05Z to 2026-12-31T07:22:04Z, `claude-opus-5-6` with `high` reasoning effort, Anthropic (`claude` CLI `2.1.322`, session `961a6ee0-3695-47c1-abde-e6aeeb2916af`, tools limited to Read, Grep and Glob; model and effort verified in its session record; working tree unchanged by the run). Reviewed the uncommitted changes against `main`, with every new file listed. Outcome: `APPROVE`, no blocking findings.
  - After round 1, wording only was changed (documentation claims, one code comment, one test title) and the button heights were measured again. `pnpm lint`, `format:check`, `frontend:typecheck`, `frontend:test` and `frontend:build` exited `0`, as did `git diff --check`.
  - Independent review round 2: 2026-12-31T07:22:43Z to 2026-12-31T07:22:58Z, same session, `claude-opus-5-6` with `high` reasoning effort (verified in its session record; working tree unchanged). Reviewed those changes. Outcome: `APPROVE`, no blocking findings.
  - Limits of both rounds: the reviewer ran no commands and could not reproduce the browser checks, so gate results, Red/Green history and measurements rest on the implementer's runs.
- Non-blocking observations, mostly for T015:
  - Tests check which variant a `Button` is, not its look: removing the double frame or the gray disabled style would fail no test.
  - The style scan misses 4- and 8-digit hex values, named colors in brackets and a bare `rounded` or `border-l`; none exists today.
  - `focus-frame` takes its white gap from `ring-2`, not `--focus-gap-width`; changing that token would split them.
  - The `Alert` title is a paragraph, while the catalog speaks of a heading.
  - A wide `Table` scroll box has no `tabIndex` or name; browsers that do not focus scroll areas give it no keyboard access when it holds no controls.
  - The quiet button reads as plain text at rest, and touch has no hover. On a black surface only the white gap of the focus frame shows.
  - `components.json` names `~/shared/lib/utils`, which does not exist; check the imports of the next component added.
  - `lucide-react` is one release behind (`1.97.0`), for the reason in the setup record; TDR-019 asks that the exception be reviewed with the pull request.
- Documentation: updated the [setup record](../../setup/frontend-scaffold.md#design-system--t014), [component catalog](../../design-system/003-components.md#implemented--t014), [tokens](../../design-system/002-design-tokens.md), [design-system index](../../design-system/README.md) and [frontend README](../../../../apps/frontend/README.md). PRDs, TDRs and registers need no change: the components follow TD-056 and TD-057, and no product rule changed.
- Submission: 2026-12-31, owner request. Draft [PR #9](https://github.com/islamshalaby/Mini-library/pull/9) from `feat/T014-design-tokens-components` to `main`, `Delivery: PR Open`. Work commits `a19f2f7` (the stylesheet move only; its message describes the whole task, and it does not build on its own) and `a36dd14` (everything else). The first staging command failed on an old path, and the pushed commit was not rewritten.
- Blockers: None.
- Result: Completed — acceptance criteria, required checks, documentation and independent review (`claude-opus-5-6`, `high` effort) all passed on 2026-12-31. Task and index automatically set to `Status: Completed` (`Delivery: —`) under TD-063. Nothing was committed or pushed.
