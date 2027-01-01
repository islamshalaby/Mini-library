# T020 — Store sessions in PostgreSQL and end them on time

Created: 2027-01-01
Status: Blocked
Delivery: —
Depends on: T018, T019
Blocked by: Dependencies

## What

### Problem

The approved sessions need storage that applies a different limit to each role and stays correct when two requests arrive together (TD-076, TD-077, TD-081). `@nestjs/authentication` keeps sessions in memory until the project writes that storage, and it has one pair of limits for every user.

### Current and desired behavior

Current: no session code exists and the package is not installed.

Desired: `SessionStore` of the package works on PostgreSQL. A session past its role's limits, or of a stopped account, is refused. No request can bring an ended session back.

### Example

- Starting state: a library administrator's session with its last activity 31 minutes ago (illustrative).
- Action: two requests arrive at the same moment.
- Current behavior: no sessions exist.
- Approved desired outcome: both are refused, and neither renews the session (D-036, TD-081). A member's session with the same activity still works.

### Scope

- Included: installing the package, its registration, the PostgreSQL storage, role limits, and the checks for stopped accounts and expired temporary passwords.
- Excluded: endpoints, the cookie and the global guard (T021), daily deletion (T023), and the package's other features.

## Why

Sign-in is only as safe as its storage. Testing it alone keeps the timing cases visible instead of hiding them behind endpoints.

## How

### Architecture consultation

The storage is an adapter in `modules/identity/infrastructure/` that uses `DatabaseModule`. The package's `forRoot()` result lives in a named registration file (TD-048). The global guard stays off until T021, so existing routes do not change.

[Tables — TD-081](../../../tdrs/023-sessions-and-sign-in.md#tables--td-081) lists the approved rules. In short:

- **Create:** lock the user's row, check that the password hash and the account state are still the ones sign-in verified, then insert, in one transaction. `expires_at` is the earlier of the package's value and the role's maximum. The verified hash reaches the storage within the request, never through `metadata`, which is stored.
- **Read:** return the session with its current user and a separate copy of the last activity. The provider refuses what is past a limit.
- **Record activity:** one conditional update that succeeds only within both limits, using the time the package passes.

### Database impact

Classification: Required.

Reads and writes `sessions` and reads `users`; no schema change beyond T018. Lock order is always the user's row first. Ending every session of an account and changing that account happen in one transaction.

### Technical steps

Under TD-062 the owner approved the order of the group's tasks on 2027-01-01. The owner approved the order of the steps below the same day: the package's own tests first prove plain storage, so a later failure can only come from our role rules or from timing. Each authored behavior change follows TD-061's test-first cycle.

1. Recheck the package's latest stable release and its requirements (TD-058), then install and register it.
2. Pass the package's own storage tests on `postgres-test`. An adapter creates a real user for each made-up identifier.
3. Add the role limits and account checks, one example at a time, at the exact limit as well as around it.
4. Add the simultaneous cases: two requests at expiry, sign-in against a password change, sign-in against stopping the account.
5. Register the storage so that the server refuses to run with the in-memory one.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Sessions and sign-in](../../../tdrs/023-sessions-and-sign-in.md) | TD-076 through TD-081 | Updated on 2027-01-01 with the approved decisions |
| [Backend architecture](../../architecture/002-backend-architecture.md) | TD-078 | Updated on 2027-01-01 |

### Verification

The package's storage tests with `concurrent: true`, plus our own tests against PostgreSQL with controlled time. Force the order of each simultaneous case, for example by holding a lock or pausing at a known point, instead of repeating it and hoping. Show each case failing without its protection. Then `pnpm lint`, `pnpm format:check` and both type checks. These are planned checks; none has run.

## Acceptance Criteria

- The package's storage tests pass on PostgreSQL.
- Each role's two limits hold at the exact boundary.
- No simultaneous request revives an ended session or creates one with a cancelled password or for a stopped account.
- Only the hash of the identifier is stored.

## Sources and Related Tasks

- [TDR-023](../../../tdrs/023-sessions-and-sign-in.md), [NestJS store contract](https://docs.nestjs.com/security/authentication#the-store-contract).
- Previous-task review: no task covers sessions.
- Dependencies: [T018](T018-identity-tables.md), and [T019](T019-password-hashing-and-super-admin-seed.md) for the approved order.

## Planning Advisor

- Selection: 2027-01-01T16:05:39Z (recorded just after the answer), `gpt-6.3-astra` with high reasoning effort, through the OpenAI Codex CLI.
- Consultation: model, effort and read-only access verified for every round on 2027-01-01. The Advisor found the two timing gaps and required locking the user's row and checking again before the insert.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Mechanism | Sessions in PostgreSQL with the official package | owner answer, 2027-01-01 conversation; TD-076, TD-078 |
| Limits | Member 1 day and 7 days; administrators 30 minutes and 8 hours | owner answer, 2027-01-01 conversation; D-036, D-040 |
| Order and split | Feature by feature; this group runs T018 → T019 → T020 → T021 → T022 → T023 → T024 → T025, after T026 | owner answer, 2027-01-01 conversation; TD-062 |
| Storage rules and order of steps (Q1) | As in TDR-023; another implementation is fine if it passes the same cases. The steps as listed in How | owner answer, 2027-01-01 conversation; TD-081, TD-062 |

## Open Questions

None — all planning decisions resolved.
