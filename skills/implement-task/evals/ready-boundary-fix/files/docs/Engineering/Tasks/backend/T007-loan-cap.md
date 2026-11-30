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
Included: the existing pure policy and relevant regression tests. Excluded: API, persistence, UI, fines, unrelated cleanup.

## Why
The owner prioritized the reproduced boundary defect on 2026-11-28 because a fourth active loan violates PD-001.

## How

### Architecture consultation
TD-001 approved preserving the pure CommonJS policy; no architecture change.

### Database impact
Classification: None. The caller supplies the count; this task changes no persistence/read/write operation.

### Technical steps
1. Inspect src/eligibility.js and current approved decisions.
2. Correct only the boundary to deny three or more existing active loans.
3. Add observable regression tests for below, at, and above the limit using existing node:test.
4. Run npm test (node --test), inspect changes, and record actual results.

### Documentation synchronization
Reviewed [PD-001](../../../prds/borrowing.md) and [TD-001](../../../tdrs/architecture.md). No decision updates required: the task restores approved behavior.

### Verification
Run npm test and verify 2 allows, 3 and 4 deny, and existing test passes.

## Acceptance Criteria

- Existing canBorrow returns true at 2 and false at 3 and 4.
- Regression tests and existing tests pass via npm test.
- No new packages, persistence/API behavior, or unrelated file changes.

## Sources and Related Tasks

- [Index](../README.md).
- [PD-001](../../../prds/borrowing.md) and [TD-001](../../../tdrs/architecture.md).
- Dependencies: None. Previous-task review found no overlapping task.

## Decisions

PD-001 and TD-001 apply exactly to this scope; owner approved on 2026-11-28.

## Open Questions

None — all planning decisions resolved.
