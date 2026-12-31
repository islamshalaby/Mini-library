# T015 — Settle the visual design through a Storybook review

Created: 2026-12-29
Status: Completed
Depends on: T014
Blocked by: —
Delivery: Merged
Base branch: main
Branch: feat/T015-storybook-design-review
Target branch: main
PR: #10 (https://github.com/islamshalaby/Mini-library/pull/10)
Merged commit: 55acb0c904fabdc574452730bbb435bebc9e6415
Merged at: 2026-12-31T10:43:29Z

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

The owner's answer in step 6 is required during execution and does not block initial readiness. It is not an acceptance step: once it is recorded and applied, the task closes through the normal independent review (TD-063).

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [TDR-022](../../../tdrs/022-frontend-foundation-setup.md#components-and-design-review) | TD-057 | Created: Storybook as the review tool |
| [Design-system index](../../design-system/README.md) | TD-057 | Updated: Storybook settles the open tooling choice |
| [Design-system usage](../../design-system/004-usage.md) | TD-057 | Updated: `design-review/` location |
| [Frontend architecture](../../architecture/003-frontend-architecture.md) | TD-057 | Updated: both new paths |
| [TDR-010](../../../tdrs/010-testing-strategy.md) | TD-033 | Updated: role of stories in testing |
| [Design tokens](../../design-system/002-design-tokens.md) | TD-056 | Planned: initial until step 6. Delivered: approved 2026-12-31 with the changed values and black sections |
| [Technical register](../../../tdrs/decisions.md), [component catalog](../../design-system/003-components.md) | TD-056 | Updated 2026-12-31: approval of the values |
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
| Visual values (Q1) | Approved after seven changes; black sections redefine the tokens | owner answers, 2026-12-31 conversation; TD-056 |
| Primary button on black (Q2) | `#E5E5E5` under the pointer, `#A3A3A3` while pressed | owner answer, 2026-12-31 conversation |

## Open Questions

Planning left none open.

### Q1 — Approve the visual values, or list changes (asked 2026-12-31)

Raised by How step 6, after the automated checks passed. The values are those in [design tokens](../../design-system/002-design-tokens.md), seen on the stories.

Approve the colors, sizes, borders and shadows as they are, or list changes. Optional proposals, from the Gemini consultation recorded below, checked against the screenshots:

1. A primary button that keeps an edge on black, and a hard shadow that can be told apart from a black button. Recommended.
2. A clearer double frame for destructive buttons and error alerts; the current `3px` double line looks light. Recommended.
3. The system interface font with an Arabic face before Arial, and `15px` secondary text in Arabic. Recommended.
4. A tinted table header and light gray row lines.
5. More space inside cards (`20px` to `24px`).
6. A larger dialog shadow (`8px`) and dark instead of gray consequence text.
7. A bar beside a field's error message.

Answer (owner, 2026-12-31 conversation): apply all seven proposals and then look (“طبقهم كلهم ونشوف”). This is a list of changes, not yet an approval of the result.

Applied on 2026-12-31, shown to the owner with before and after screenshots, and **approved on 2026-12-31** (owner answer, 2026-12-31 conversation: “اعتمده”). Q1 is closed.

| # | Applied |
| --- | --- |
| 1 | A light `2px` gap between a primary button and its shadow. Black sections are marked `data-surface="inverted"` and redefine the tokens, so there the primary button is white with black text, and the focus frame is white. |
| 2 | Double frames are `6px` (`--stroke-double`), with less padding so that the size does not change. |
| 3 | The system interface font, with `Noto Sans Arabic`, before Tahoma and Arial; secondary text is `15px` in Arabic. |
| 4 | Gray table header; `#d4d4d4` row lines. |
| 5 | `24px` inside cards. |
| 6 | An `8px` dialog shadow; consequence text in the normal dark color. |
| 7 | A `4px` bar at the start of a field's error message. |

### Q2 — Approve the primary button's hover and press on black? (asked 2026-12-31)

The first review found that the primary button did not change under the pointer or while pressed inside a black section, where it is white. The fix added `#E5E5E5` under the pointer and `#A3A3A3` while pressed, after the owner had approved the look. Approve these two grays, or name others. Raised by review round 2.

Answer (owner, 2026-12-31 conversation): **approved**, after seeing the button at rest, under the pointer and while pressed (“اعتمدهم”).

## Implementation Record

- Updated: 2026-12-31.
- History: the current behavior in What and the `Ready` statements above this record describe the state at planning and entry.
- Entry readiness: task file and index showed `Status: Ready`, `Delivery: —` at entry, with no open question and prerequisite T014 `Completed` / `Merged` (PR #9, merge `2e1b316`). Its theme file and six components are present on `main`.
- Reviewer selection: 2026-12-31, after 09:13:23Z (the exact time of the answer was not captured), `claude-opus-5-6` with `high` reasoning effort, Anthropic (owner answer, 2026-12-31 conversation).
- Git / Delivery: `Base branch`: `main` (`2250fba`); `Branch`: `feat/T015-storybook-design-review`; `Delivery`: `—`. TD-073 guardrails passed before branching: `git status --porcelain` empty, `git fetch origin --prune` succeeded, `main` matched `origin/main`, and `git branch -a --no-merged HEAD` was empty.
- Progress: Completed — How steps 1–7 delivered, Q1 and Q2 answered, gates passed and independent review approved.
- Changed paths, under `apps/frontend/`:
  - Storybook: [main.ts](../../../../apps/frontend/.storybook/main.ts), [manager.ts](../../../../apps/frontend/.storybook/manager.ts), [preview.tsx](../../../../apps/frontend/.storybook/preview.tsx), [vite.config.ts](../../../../apps/frontend/.storybook/vite.config.ts); stories beside the components in `app/shared/ui/`.
  - Compositions: `design-review/` (`book-card`, `loan-table`, `return-confirmation`, their stories and `data.ts`).
  - Checks: `test/browser/stories/`, [design-review-build.e2e-spec.ts](../../../../apps/frontend/test/design-review-build.e2e-spec.ts), [playwright.config.ts](../../../../apps/frontend/playwright.config.ts).
  - Application: [button.tsx](../../../../apps/frontend/app/shared/ui/button.tsx) (quiet variant), [application.css](../../../../apps/frontend/app/platform/theme/application.css) (new), [root.tsx](../../../../apps/frontend/app/root.tsx).
  - Configuration: both `package.json` files, `pnpm-lock.yaml` (lines added only), `tsconfig*.json` with the new [tsconfig.browser.json](../../../../apps/frontend/tsconfig.browser.json), `.gitignore`, `eslint.config.mjs`, and `.storybook/storybook.lock`, which Storybook writes and asks to be committed.
  - Approved look (step 7): [app.css](../../../../apps/frontend/app/platform/theme/app.css), [theme.spec.ts](../../../../apps/frontend/app/platform/theme/theme.spec.ts), the `alert-dialog`, `alert`, `button`, `card`, `field` and `table` components, and [look.spec.ts](../../../../apps/frontend/test/browser/stories/look.spec.ts).
- Acceptance evidence:
  - One command shows every state and the three compositions in both languages → `pnpm frontend:storybook`, 22 stories with a language toolbar; `review-list.spec.ts` fails if a listed story is missing; `language-switch.spec.ts` checks language and direction.
  - All checks under Verification pass on the built stories → `review-list.spec.ts` (neutral colors and contrast, focus, dialog focus, 320px, page and text zoom, reduced motion, forced colors, state differences) and `book-card.spec.ts` (missing and broken covers).
  - The production build contains nothing from Storybook or `design-review/` → `design-review-build.e2e-spec.ts`, with marker classes and texts that must be present in the stories and absent from the build.
  - The decision is recorded with its date, changes applied, tokens marked approved → Q1 and Q2 above; `look.spec.ts`, `theme.spec.ts`; [token approval](../../design-system/002-design-tokens.md#approval-2026-12-31).
  - Telemetry is off → `core.disableTelemetry: true` in `.storybook/main.ts`, and `--disable-telemetry` in both package commands.
- Versions: `storybook` and `@storybook/react-vite` `11.1.2`, rechecked on 2026-12-31 as the latest stable.
- Development method (TD-061), approved TD-062 order:
  - Bootstrap: Storybook settings and one Button and one dialog story, so that the first check could run.
  - Language switch: 2 Red (`<html>` kept `lang="en"` and had no `dir`) → Green.
  - Compositions: skeletons first, then 11 Red → Green. One check was corrected: a category name also matched inside a title.
  - Review list, first run: one real defect, the quiet button's text on black at `1.17:1` in both languages → fixed in `button.tsx` → Green. The other failures were mistakes in the checks and were corrected there: the page's own overflow counted as clipping, a check could run before the story was drawn, and a fully transparent shadow counted as a shadow. A hover check on the fixed button started Green.
  - Build check: 1 Red, class names used only by the review were in the application stylesheet → `application.css` → Green. The check for story files started Green. The stylesheet then differed from `main`'s only by the three rules of the button fix.
  - Found by the Gemini consultation: Arabic-Indic digits reordered English dates, and a copy code in a sentence had no direction. 3 Red → Green; the English loan table now has one digit family.
  - Dialog focus, reduced motion, forced colors and layout checks started Green on T014's components.
- Validation of the first round (How step 5), Node `26.15.1`, pnpm `12.23.0`, 2026-12-31, all exit `0`: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check`, `pnpm frontend:typecheck`, `pnpm frontend:test` (15 files, 194 tests), `pnpm frontend:test:e2e` (54 HTTP and build tests; 49 browser tests, 36 of them on the stories), `test/lint-rules.e2e-spec.ts` (79), `git diff --check`. After that run an unused import was removed from one story check; lint, format, type check and that check were run again. Backend suites were not run: no backend file or dependency changed.
  - `pnpm frontend:storybook` served all 22 stories in Chromium with no console error and no request outside `127.0.0.1`.
- Design consultation (advisory, not the independent review): 2026-12-31T09:35:36Z to 09:39:33Z, on the owner's request in the conversation, `gemini-4-neon-high` with `high` effort through `agy` `1.6.6` (as recorded in the relay result), terminal sandbox, no permission bypass, in a scratch folder holding only screenshots, design documents and component source. Nothing was changed by it.
- T014 observations:
  - Variant looks untested: the story checks now assert the double frame and the gray disabled state.
  - Style scan misses some color forms: unchanged; the story checks read computed colors.
  - `focus-frame` takes its gap from `ring-2`: unchanged; it must move if `--focus-gap-width` changes.
  - `Alert` title is a paragraph: unchanged, carried forward.
  - A wide `Table` has no `tabIndex` or name: unchanged, carried forward. Chromium focuses scroll areas itself; other browsers were not checked.
  - Quiet button: its text on black is fixed; its look at rest was approved with Q1.
  - `components.json` names a missing `utils`, and `lucide-react` is one release behind: unchanged, carried forward.
- Limits: screen reader announcements were not checked. Zoom, text enlargement, forced colors and reduced motion were emulated in Chromium only. The example cover falls back on a load error seen after hydration; the real card will also need one that fails before it.
- Documentation: updated the [setup record](../../setup/frontend-scaffold.md#design-review--t015), [frontend README](../../../../apps/frontend/README.md) and [component catalog](../../design-system/003-components.md#implemented--t014). After the approval of 2026-12-31: updated the [token document](../../design-system/002-design-tokens.md#approval-2026-12-31), [design-system index](../../design-system/README.md), [component catalog](../../design-system/003-components.md#implemented--t014), [usage document](../../design-system/004-usage.md), [setup record](../../setup/frontend-scaffold.md#design-review--t015) and [technical register](../../../tdrs/decisions.md) (TD-056). PRDs and their register need no change: no product rule changed.
- Step 7, first round (2026-12-31): the seven changes, expectations first. 4 Red in `theme.spec.ts` and 16 in the story checks, of which the new `look.spec.ts` holds the seven changes → Green, after two check corrections: the dialog shadow that the language check reads is now `8px`, and a table locator also matched Storybook's own table. All gates then exit `0`: frozen-lockfile install, lint, format check, type check, `frontend:test` (195), `frontend:test:e2e` (54 HTTP and build, 59 browser), lint rules (79), `git diff --check`.
- After the approval: the English return sentence had lost a comma; 1 Red → Green.
- Validation after the owner's approval of the changes, 2026-12-31, all exit `0`: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check`, `pnpm frontend:typecheck`, `pnpm frontend:test` (15 files, 195 tests), `pnpm frontend:test:e2e` (54 HTTP and build tests, 59 browser tests), `test/lint-rules.e2e-spec.ts` (79), `git diff --check`.
- Non-blocking observations:
  - The seven applied changes are narrower than the consultation's full proposals; `Alert` variants other than error look alike, and the book card was not redesigned.
  - A disabled quiet button becomes a gray box, and the author on a fallback card carries no language of its own while the translated block aligns the other way; both unchanged.
  - A wide table's scroll box still has no `tabIndex` or name.
  - The `15px` Arabic secondary size follows the page language, not the language of a fallback block.
  - The primary button's resting light gap alone satisfies the white-gap part of the focus check; its black frame is still asserted.
- Independent review round 1: 2026-12-31T10:08:03Z to 10:11:10Z, `claude-opus-5-6` with `high` reasoning effort, Anthropic (`claude` CLI `2.1.322`, session `2a6213d4-5baf-47d7-8014-aed178585fdb`, tools limited to Read, Grep and Glob; model and effort verified in its session record; working tree unchanged by the run). Reviewed the uncommitted changes against `main`, with every new file listed. Outcome: `APPROVE`, no blocking findings, eight non-blocking ones.
- Fixes for those findings, expectations first:
  - Test class names reached the application stylesheet: excluded `*.spec.{ts,tsx}` in `application.css` (1 Red → Green).
  - The primary button did not change under the pointer or a press on black: new `primary-hover` and `primary-pressed` tokens; on white it looks as approved. A black section is now painted by its attribute alone (Red → Green).
  - Checks: the Tab walk now fails when a control or a scrolling table is never reached, forced colors walk open dialogs, the large destructive button has a story, the error alert's padding is asserted and the long field texts are literal. Added coverage of correct behavior started Green.
  - Wording: the black-section documents, the register date, the index paragraph and one line of the usage document.
- Validation of the delivered state (after those fixes), 2026-12-31, all exit `0`: the same commands; `frontend:test` 195, `frontend:test:e2e` 54 HTTP and build and 61 browser tests, lint rules 79.
- Independent review round 2: 2026-12-31T10:17:36Z to 10:18:32Z, the same session, `claude-opus-5-6` with `high` reasoning effort (verified in its session record; working tree unchanged by the run). Outcome: `REQUEST_CHANGES`. It found the code fixes correct. Blocking: the two new grays are recorded among the approved values without an owner answer (Q2). Non-blocking: the setup record did not name the spec exclusion, now corrected.
- Independent review round 3: 2026-12-31T10:34:58Z to 10:35:17Z, the same session, `claude-opus-5-6` with `high` reasoning effort (verified in its session record; working tree unchanged). Reviewed the recorded Q2 answer and the Markdown changes. Outcome: `APPROVE`, no blocking findings. Its two wording points in this record are applied with this closing update.
- Limits of the review: the reviewer ran no commands and saw no rendering, so gate results, Red/Green history and appearance rest on the implementer's runs and the owner's review.
- Blockers: None; Q2 was closed by the owner's approval on 2026-12-31.
- Result: Completed — acceptance criteria, required checks, documentation and independent review (`claude-opus-5-6`, `high` effort) all passed on 2026-12-31. Task and index automatically set to `Status: Completed` (`Delivery: —`) under TD-063. Nothing was committed or pushed.
- Submission: 2026-12-31, owner request. Draft [PR #10](https://github.com/islamshalaby/Mini-library/pull/10) from `feat/T015-storybook-design-review` to `main`, work commit `5bc0143`, `Delivery: PR Open`.
