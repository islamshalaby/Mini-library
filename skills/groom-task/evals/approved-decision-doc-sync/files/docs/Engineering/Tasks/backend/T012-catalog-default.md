# T012 — Set catalog default

Created: 2026-11-20
Status: Ready

## What

### Problem
Catalog default needs a confirmed bound.

### Current and desired behavior
Old plan targets absent pageSize default 20, retaining explicit sizes 1–100.

### Example
Illustrative absent pageSize: default 20 under the original decision. Current runtime was not verified when planning.

### Scope
One backend logic change and relevant callers/tests; no frontend or unrelated integration work.

## Why
Needed for the owner-approved review of this behavior.

## How
Change old src/books.ts default to 20; tests should expect 20.

## Acceptance Criteria
The approved result is enforced for the confirmed scope and explicit inputs retain their approved behavior.

## Sources and Related Tasks
- D-001; TD-001.

## Decisions
Original Q1 asked which default to use. Q1 was answered by the owner's 2026-11-25 replacement approval, recorded as D-002/TD-002. Preserve this answered-question history; earlier task wording has not yet been reconciled.

## Open Questions
None at the time of planning.
