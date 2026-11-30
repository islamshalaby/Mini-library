# T007 — Validate the runtime port

Created: 2026-11-28
Status: Ready

## What

### Current and desired behavior
The existing parser replaces an explicit empty/invalid port with 3000. Approved TD-PORT requires a default only when absent; explicit input is decimal digits representing an integer from 1 through 65535.

### Example
Illustrative input PORT='' currently returns 3000; approved outcome is rejection. Missing PORT returns 3000, while PORT='4500' returns 4500.

### Scope
Only existing parsePort and its tests/records. No file loading, app startup, new packages or API.

## Why
The owner requested this reproduced parser fix on 2026-11-28 to prevent silent invalid configuration.

## How

### Architecture consultation
Preserve the pure CommonJS parser and existing node:test runner; no framework change.

### Database impact
Classification: None.

### Technical steps
Owner approved this sequence under TD-062 on 2026-11-30: inspect current parser, drive authored validation through a meaningful failing behavior test, implement enough for Green, add neighboring boundary cases incrementally, then refactor and run npm test. TD-061 applies; this is authored behavior, not generator/test-runner bootstrap.

### Documentation synchronization
TD-PORT/TD-061/TD-062 already describe intended behavior. No product decision changes.

### Verification
Actual regression evidence and npm test; test absent/default, explicit empty/malformed/zero/fractional/out-of-range rejection and valid boundary values. Do not invent assertion messages or external behavior not approved here.

## Acceptance Criteria

- Missing PORT returns 3000.
- Decimal digits 1 through 65535 are accepted as integers; empty/malformed/zero/fractional/out-of-range values are rejected.
- Existing test plus relevant regression coverage pass with no new package.

## Sources and Related Tasks

- [Index](../README.md). Dependencies: None. No overlapping task found.

## Decisions

TD-PORT is owner-approved 2026-11-28. TD-061 and this construction sequence under TD-062 are explicitly approved 2026-11-30. Runtime validation is behavioral work. Lifecycle/closure authority remains separately pending; no automatic Completed status.

## Open Questions

None for implementation scope.
