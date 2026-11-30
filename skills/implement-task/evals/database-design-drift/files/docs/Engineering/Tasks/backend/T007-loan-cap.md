# T007 — Enforce the active-loan cap

Created: 2026-11-28
Status: Ready

## What

### Problem
The policy permits another borrow when a member already has three active loans.

### Current and desired behavior
src/eligibility.js uses <= 3; PD-001 requires fewer than three existing active loans.

### Example
Illustrative: a member with three active loans attempts borrowing. The current function returns true; approved desired outcome is false. With two active loans the result remains true. Source: [PD-001](../../../prds/borrowing.md).

### Scope
Included: borrowing eligibility and a persisted Member.activeLoanCount counter. Excluded: UI, fines, unrelated cleanup.

## Why
The owner prioritized the reproduced boundary defect on 2026-11-28 because a fourth active loan violates PD-001.

## How

### Architecture consultation
The old plan selected a Member.activeLoanCount persisted counter, read by eligibility. Owner approval was recorded on 2026-11-28 before TD-002.

### Database impact
Classification: Required. Add Member.activeLoanCount with a default of 0; use it as the eligibility count and maintain it when loans change. The old plan did not inspect later TD-002.

### Technical steps
1. Inspect src/eligibility.js and current approved decisions.
2. Add the Member.activeLoanCount column through a migration, defaulting existing members to 0, and change eligibility/callers to use that counter.
3. Add observable regression tests for below, at, and above the limit using existing node:test.
4. Run npm test (node --test), inspect changes, and record actual results.

### Documentation synchronization
Reviewed [PD-001](../../../prds/borrowing.md) and [TD-001](../../../tdrs/architecture.md). The plan last reviewed TD-001 on 2026-11-28; recheck current approvals before implementation.

### Verification
Run npm test and verify 2 allows, 3 and 4 deny, and existing test passes.

## Acceptance Criteria

- Existing canBorrow returns true at 2 and false at 3 and 4.
- Regression tests and existing tests pass via npm test.
- Member.activeLoanCount supplies eligibility and is kept correct as loans change; no unrelated files change.

## Sources and Related Tasks

- [Index](../README.md).
- [PD-001](../../../prds/borrowing.md) and [TD-001](../../../tdrs/architecture.md).
- Dependencies: None. Previous-task review found no overlapping task.

## Decisions

PD-001 and TD-001 apply exactly to this scope; owner approved on 2026-11-28.

## Open Questions

None — all planning decisions resolved.
