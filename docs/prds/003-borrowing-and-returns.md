# Borrowing and Return Requirements

Document: PRD-003.

Last updated: 2026-11-26.

Status: All decisions raised in this document are approved.

Related decisions: D-003, D-004, D-005, D-006, D-010, D-015, D-017 through D-023, and D-034.

## Objective

Allow borrowing and return within a defined period while fairly limiting concurrent unreturned copies.

## Approved Requirements

"Administrator" in this document means a library administrator. The super administrator does no library work (D-039).

- A signed-in user with verified email can request an available book.
- Recheck the book at request and handover. A soft-deleted book accepts neither new requests nor handovers, including for earlier requests.
- The administrator confirms actual handover; this starts the loan and its duration.
- Each loan references a specific copy; the same copy cannot be lent to two people simultaneously.
- The administrator confirms physical receipt on return. The user's confirmation alone does not close the loan.
- The duration is 14 Cairo-local calendar days, not 336 elapsed hours after handover.
- The due date is the local confirmed-handover date plus 14 days. Return is on time through the end of that date, which must be shown to the borrower.
- Example: confirmed handover on December 1, 2026 is due by the end of December 15, 2026 in Cairo.
- A user can hold at most three unreturned copies concurrently.
- Overdue copies remain counted until returned; previously returned copies do not count.
- New borrowing requires fewer than three unreturned copies, no overdue book, and no unpaid remaining fine after authorized waivers.
- A fourth loan is rejected until at least one of the three copies is returned.
- Confirmed return frees a slot, but all other eligibility rules still apply to the next loan.
- Any overdue book blocks new borrowing until all overdue copies are returned, even below the three-copy limit.
- Any outstanding fine blocks new borrowing until settled by payment or authorized waiver.
- Returns are always allowed, even if the user cannot pay at return or the book was soft-deleted. Deletion does not erase fines or history.
- Late return follows the [overdue fine policy](004-overdue-fines.md).
- Concurrent requests must never allow the unreturned-copy limit to be exceeded.
- Renewals, reservations, and waiting lists are deferred beyond version one.

## Acceptance Criteria

Unless stated otherwise, assume an available copy, sign-in, verified email, and no overdue books or outstanding fines. Handover and return require administrator confirmation.

| State before request | Action | Required result |
| --- | --- | --- |
| No unreturned copies | Borrow an available book | Accept; count becomes 1 |
| Two unreturned copies | Borrow an available book | Accept; count becomes 3 |
| Three unreturned copies | Attempt a fourth loan | Reject; count remains 3 |
| Three unreturned copies | Return one, then borrow another | Count falls to 2, then returns to 3 |
| Many historical loans, all returned | Borrow an available book | Historical loan count does not block borrowing |
| Three copies, including an overdue one | Attempt another loan | Reject; the overdue copy still counts |
| Two copies and two concurrent requests | Process both | Never exceed three unreturned copies |
| One overdue copy | Request another book | Reject until return and fine settlement |
| All copies returned, fine still unpaid | Request another loan | Reject until the fine is settled |
| An unpaid fine | Return a copy | Allow administrator-confirmed return; debt remains |
| Overdue copy with fully waived fine | Request another loan | Overdue copy still blocks until return |
| Handover not yet confirmed | Determine start of loan | Loan period has not started |
| Handover December 1, 2026 | Return December 15, 2026 | On time; no fine |
| Handover December 1, 2026 | Return December 16, 2026 | One overdue day; EGP 5 fine |

## Earlier Questions

Timing, handover, renewal, reservations, and borrowing blockers were resolved in questions 9 through 15. Deferring renewals and reservations is an explicit version-one scope decision.
