# Financial Data and Fine Calculation

Document: TDR-017.

Last updated: 2026-11-26.

## Status

Question 8 approved exact decimal money, such as Decimal. Column precision, display, and transport representation remain for design; avoid imprecise floating-point monetary arithmetic.

After question 9 was explained, the owner approved date-derived active fines and freezing the gross amount at confirmed return, separately from payments/waivers, under TD-045. EGP 5 per overdue Cairo calendar day per book, without a cap, is already approved and is not reopened here.

## Alternatives

| Approach | Implementation | Consequence |
| --- | --- | --- |
| Daily accrual records | Scheduled task inserts/updates each overdue loan's daily increase | Requires deduplication and catch-up after missed runs |
| Date-derived calculation | Derive overdue days from due date and today's/return date | Correct debt does not depend on a daily job succeeding |

Approved: derive while unreturned, then freeze the gross fine in the return-confirmation transaction, with separate payment/waiver records. Scheduling may later support reminders but is not the monetary source of truth.

## Example

Confirmed handover December 1, 2026; due by the end of December 15, Cairo time:

| Date/action | Loan gross fine |
| --- | --- |
| Through December 15 | Zero |
| December 16, still unreturned | EGP 5 |
| December 17, still unreturned | EGP 10 |
| Confirmed return December 18 | EGP 15, frozen at return |
| Read on December 20 after return | Still EGP 15 before payments/waivers |

Opening a page does not create overdue days. Reads derive debt from dates even if the user never opened the page or a background job failed.

## Payments and Waivers

D-030 approves traceability to loan/copy. D-031 approves one full-remaining payment per loan after confirmed return. TD-053 approves the direct financial table, holding loan-linked payment or waiver records. Version one supports neither installments nor combined multi-loan payments. Fields/relationships/consistency rules are approved in the [ERD](../Engineering/database/database.md), TD-055. Executable syntax, waiver timing, and correction workflows retain their explicitly deferred status.

Gross fine, payment, and waiver are distinct. A frozen EGP 15 fine paid with EGP 15 has zero remaining debt while retaining both fine and payment history. Return alone neither proves payment nor erases history.

Implement appropriate transactions, authorization, and duplicate prevention. Detailed mechanisms remain for implementation; freezing a fine does not authorize borrowing while other blockers remain.

## Boundaries

- No daily record per overdue book is needed solely to calculate fines.
- Backend calculation uses product rules and Cairo dates, not a frontend-submitted fine.
- Do not divide elapsed hours by 24; respect local date boundaries and seasonal time changes.
- Models, columns, finalization, and the direct financial record are in the approved ERD. Review executable syntax with explicit `select` and query bounds.
- Storage has technical limits requiring careful choices; they are not a business fine cap.

## References

- [Approved fine requirements](../prds/004-overdue-fines.md).
- [PostgreSQL exact numeric types](https://www.postgresql.org/docs/current/datatype-numeric.html).
