# T020 — Set catalog default to 30

Created: 2026-11-20
Status: Ready

## What

### Problem
Resolver must supply approved default.

### Current and desired behavior
Plan absent default 30 and unchanged explicit 1–100.

### Example
Illustrative missing input resolves to 30 under D-002; runtime status was unknown when this task was written.

### Scope
One backend logic change and relevant callers/tests; no frontend or unrelated integration work.

## Why
Needed for the owner-approved review of this behavior.

## How
Implement pure resolver in src/catalog/defaults.ts and verify handler delegates.

## Acceptance Criteria
The approved result is enforced for the confirmed scope and explicit inputs retain their approved behavior.

## Sources and Related Tasks
- D-002; TD-002.

## Decisions
Use the currently referenced owner-approved behavior.

## Open Questions
None at the time of planning.
