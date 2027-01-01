# Overdue Fine Requirements

Document: PRD-004.

Last updated: 2026-11-26.

Status: All decisions raised in this document are approved; fines have no business cap.

Related decisions: D-007, D-017, D-018, D-021, D-022, D-023, D-024, D-025, D-026, D-030, and D-031.

## Objective

Assess a clear fine for returns after the 14-day borrowing period.

## Approved Requirements

"Administrator" in this document means a library administrator. The super administrator does no library work (D-039).

- No overdue fine applies to a copy returned within the allowed period.
- After the due date, charge EGP 5 per overdue day for each book separately.
- The fine recurs daily; it is not a single flat charge for the entire delay.
- A book's fine is its assessed overdue-day count multiplied by EGP 5.
- Neither an individual book's fine nor a member's total fines have a business cap. Daily accrual continues while the overdue copy remains unreturned.
- Total fines include late-returned loans. Subtract payments and waivers to determine the outstanding balance.
- Accrual ends when the administrator confirms physical receipt. Unsettled debt remains after return.
- Collect cash through the administrator, recording the amount received and its date. Electronic payment is outside version one.
- Each loan is paid separately, once for its entire remaining amount after confirmed return and finalization of its fine. No installments or combined multi-loan payment in version one.
- Every payment must be traceable to its specific loan fine, physical copy, and book. An unallocated member-level credit is insufficient.
- Administrators can grant full or partial waivers, recording the reason, actor, and timestamp.
- Retain gross fine, payment, and waiver history; calculate the remaining debt after approved reductions.
- Any remaining debt blocks new borrowing but never return processing.
- Waiving a fine does not remove the blocker caused by an unreturned overdue copy.
- Soft deletion does not erase fines or financial history and does not block return, payment, or waiver processing under D-034.

## Calendar-Day Calculation

- Use Cairo-local dates, consistent with the [due-date rule](003-borrowing-and-returns.md).
- The fine is zero through the end of the due date.
- The following local day is overdue day one, charged EGP 5 without waiting a full 24 hours.
- Overdue days equal confirmed-return date minus due date, floored at zero. Before return, use today's local date.
- Example: a December 15 due date means any return on December 16 is one overdue day; December 17 is two days.

## Acceptance Examples

Amounts below are gross fines before payment or waiver, using the approved calendar-day rule.

| Case | Expected overdue fine |
| --- | --- |
| Returned within the allowed period | Zero |
| One book, one day overdue | EGP 5 |
| One book, three days overdue | EGP 15 |
| Two books, each two days overdue | EGP 20 |
| One book two days overdue, another four days | EGP 30 |
| One book, 21 days overdue | EGP 105; do not apply an EGP 100 cap |
| One book, 30 days overdue | EGP 150 |
| Further days pass after confirmed late return | No further accrual on that loan |

## Payment and Waiver Acceptance

- Each payment identifies the amount applied to its loan fine, copy, and book.
- Reborrowing the same copy never mixes payment of the previous loan's fine with the new loan.
- Reject a completed payment record whose target loan fine cannot be identified.
- An EGP 20 fine paid in full has a dated payment record and zero remaining debt.
- An EGP 20 fine with an EGP 5 waiver records reason, administrator, and time; EGP 15 remains due until settlement.
- A full waiver clears the waived amount while retaining fine and waiver history.
- Return without payment stops accrual but does not settle the debt.

## Earlier Questions

Day boundaries, timezone, cap, waivers, collection, and blockers were resolved. The owner accepted the recommendations except the EGP 100 cap in question 16, explicitly approving no cap.

## Payment Traceability

D-030 approved traceability; D-031 approved separate, full-remaining payments after return. TD-053 approved the direct financial table. Fields and consistency rules are in the [approved design](../Engineering/database/database.md), under TD-055. Review executable implementation when building the feature. Waiver timing and payment-correction workflows remain unresolved.
