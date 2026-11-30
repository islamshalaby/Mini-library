# T010 — Enforce borrow count predicate

Created: 2026-11-20
Status: Ready

## What

### Problem
Count-only eligibility must reject a fourth unreturned copy.

### Current and desired behavior
At planning time the old loan guard was unverified. Approved desired count limit is three.

### Example
Illustrative count 3: desired predicate false under D-001; this says nothing about other eligibility checks.

### Scope
One backend logic change and relevant callers/tests; no frontend or unrelated integration work.

## Why
Needed for the owner-approved review of this behavior.

## How
Change src/loans/loan.service.ts to reject count >= 3. Consumers and current file existence must be checked before implementation.

## Acceptance Criteria
The approved result is enforced for the confirmed scope and explicit inputs retain their approved behavior.

## Sources and Related Tasks
- Product: docs/prds/borrowing.md, D-001.
- Technical: TD-001.

## Decisions
Use the currently referenced owner-approved behavior.

## Open Questions
None at the time of planning.
