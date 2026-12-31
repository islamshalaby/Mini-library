# Component Catalog

Date: 2026-11-27. shadcn/ui component source with Tailwind CSS under TD-057. This is a need-based initial implementation scope, not an instruction to install all components/dependencies together.

## Shared Rules

- General components own presentation/interaction/accessibility, not fine calculation, eligibility, or authorization.
- Use [tokens](002-design-tokens.md) and documented variants/states rather than page-specific copies.
- Retain primitive keyboard/semantic behavior and verify it after customization; copied source is not proof of accessibility.
- One local primitive source in `app/shared/ui/`; no per-feature duplicates or purposeless wrappers.
- Native controls are appropriate when sufficient; richer components need actual justification.
- Interactive controls cover default/hover/focus/pressed/disabled, plus loading/error when applicable. Touch must not depend on hover.

## Foundation Components

| Component | Variant/use | Requirements |
| --- | --- | --- |
| Button | Primary black, secondary white, quiet, destructive | Explicit action, clear primary per group, explicit form-button type |
| Link | Navigation/book details | Real link semantics, visible distinction/underline; do not turn navigation into buttons without cause |
| Icon button | Search/close/menu in tight spaces | Accessible name/target size; no hover-tooltip-only meaning |
| Input/Textarea | Name/email/password/search/translations | Persistent label, linked help/error, content-appropriate language/direction |
| Field/Label | Field composition/validation | RHF/Zod/backend errors without business rules in the primitive |
| Native select/Select | Category/language/filter | Keyboard/direction/label support; richer control only when needed |
| Checkbox/RadioGroup | Multiple selection/exclusive alternatives | Clear labels, preserved functional indicator geometry |
| Card | Grouping/book compositions | Clear boundaries/selective shadows; not every card is interactive |
| Badge | Compact state/category | Explicit text/icon; not color-only semantics |
| Alert | Warning/error/persistent result | Heading/message/next action with non-repetitive announcement |
| Dialog/AlertDialog | Focused input/sensitive confirmation | Title/description, focus entry/return, appropriate dismissal, avoid needless nesting |
| DropdownMenu | Secondary actions | Essential actions visible; portal direction/focus correct |
| Table | Loans/copies/fines | Semantic headings/rows and suitable text/number alignment |
| Pagination | Catalog/list pages | Understandable links/current page; no fetching all data for client pagination |
| Skeleton/loading indicator | Pending data | Stable geometry, no fake facts, reduced-motion support |
| Empty/error state | No results/empty list/load failure | Distinguish absent content, request failure, and denied access; useful next action |

Add Tabs/Sheet/Tooltip only for actual flows. No toast library/chart/table engine/date-picker dependency is selected here.

## Implemented — T014

2026-12-31. Six components live in `apps/frontend/app/shared/ui/`, each with behavior tests beside it. The owner approved their look in [T015](../Tasks/frontend/T015-storybook-design-review.md) on 2026-12-31, after changes to the frames, shadows, spacing and table recorded with the [tokens](002-design-tokens.md#approval-2026-12-31). Inside a `data-surface="inverted"` section they take the inverted tokens; only `Button` is reviewed and checked there, and a dialog is drawn outside the section. Screen reader announcements are still not verified. Every other row above is not built.

| Component | API | States and behavior |
| --- | --- | --- |
| `Button` | `variant`: `primary` (default), `secondary`, `quiet`, `destructive`; `size`: `default` (44px), `lg` (52px) | `quiet` takes the text color of its surface, so it reads on black. `type="button"` unless `type="submit"` is given. `disabled` is gray with no shadow. `pending` needs `pendingText`: it keeps the focus and the size, shows the text inside a polite live region and ignores activation. Whether a screen reader announces it is not yet verified. `destructive` adds a warning icon and a double frame; the caller writes the verb |
| `Field` with `Input` | `label`, `description`, `error`, and a child function that receives `id`, `aria-describedby` and `aria-invalid` | Links are in the server HTML. Help stays visible beside an error. An invalid input turns its frame dashed without moving the layout. The caller sets `dir` and `lang` on content such as email |
| `Alert` | `variant`: `info` (default), `success`, `warning`, `error`; `title` is required | The title carries the meaning in words; each variant has its own decorative icon. `error` uses `role="alert"`, the others `role="status"` |
| `Card` | `Card`, `CardHeader`, `CardTitle` (`level` 2–4), `CardDescription`, `CardContent`, `CardFooter` | A frame without a shadow. It is not a control |
| `Table` | `Table`, `TableCaption`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell` | `TableHead` heads a column unless `scope="row"`. A wide table scrolls inside its own box |
| `AlertDialog` | `AlertDialog`, `AlertDialogTrigger`, `AlertDialogContent`, `AlertDialogHeader`, `AlertDialogTitle`, `AlertDialogDescription`, `AlertDialogFooter`, `AlertDialogCancel`, `AlertDialogAction` | Opened by keyboard or mouse, focus starts on cancel when it is written first; a touch open focuses the dialog box. Focus stays inside and returns to the opener. Escape, cancel and the action close it; pressing outside does not. To wait for a result, control `open` and use a pending `Button` instead of `AlertDialogAction` |

The components hold no text of their own: callers pass translated strings.

## Button Variants

| Variant | Initial treatment | Use |
| --- | --- | --- |
| Primary | Black/white text/black border/hard shadow | Main confirmation |
| Secondary | White/black text/black border; contextual shadow | Important alternative |
| Quiet | No heavy surface/shadow, but clear interaction | Lower priority |
| Destructive | Monochrome, explicit verb/icon/distinct border | Consequential action, not red-dependent |
| Disabled | Gray/readable text/no hover/press | Accessible nearby reason; backend still validates |
| Pending | Stable size/progress text/status | Prevent duplicate submission; await real result |

Choose actual variant API names with the selected primitive base. These describe behavior/appearance, not an API for nonexistent components.

## Library Feature Compositions

| Composition | Owner | Behavior |
| --- | --- | --- |
| Book card | Catalog | Optional grayscale cover, title/authors/category, explicit availability, detail link without nested controls |
| Search/filters | Catalog | One search path; distinct count/no-results/loading/error; no duplicate books |
| Translation editor | Catalog management | Locale labels/default language/incomplete-translation indication without color dependence |
| Loan row | Circulation | Book/copy/due date/return/overdue facts from backend |
| Fine/payment summary | Circulation | Specific book/copy/loan, gross fine/waiver/remainder; full remaining payment after return |
| Delete-book confirmation | Catalog | Explain hiding/new-work block and preserved history/return; do not promise undecided restoration or history erasure |
| Cover fallback | General presentation used by catalog | Monochrome/stable size with title still shown outside image |

## Forms and Feedback

- aria-invalid and linked persistent field errors, with a navigable summary where useful; not color/toast-only.
- Preserve drafts on failure where feasible; distinguish validation, connectivity, and authorization failures.
- Financial/loan operations follow backend contracts. Disabled buttons do not secure modified client requests.
- Confirmed return/payment/deletion remains understandable in persistent page content, not only a disappearing toast.
- Use appropriate `aria-live` or status semantics without announcing every render.

## Tables and Mobile

- Clear headings/flat rows/light separators; no per-cell shadows or heavy nested borders.
- Bounded scrolling or labeled compact rows; do not silently remove essential information on mobile.
- Sorting/filtering/paging have explicit API/route ownership. A table component does not justify fetching the whole database.
- Table does not select TanStack Table, paid features, or TanStack Query.

## References

- [shadcn components](https://ui.shadcn.com/docs/components).
- [React Hook Form integration](https://ui.shadcn.com/docs/forms/react-hook-form).
- [Catalog requirements](../../prds/002-book-catalog.md).
- [Borrowing requirements](../../prds/003-borrowing-and-returns.md).
- [Payment requirements](../../prds/004-overdue-fines.md).
