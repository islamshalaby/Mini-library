# T019 — Create the super administrator with a protected password

Created: 2027-01-01
Status: Blocked
Delivery: —
Depends on: T018
Blocked by: Dependencies

## What

### Problem

Nobody can sign in, because no account exists. Registration will create members only and roles never change (D-038), so the first privileged account must come from outside the site (D-039). Storing any password first needs the approved Argon2id hashing (TD-019), which has no implementation.

### Current and desired behavior

Current: the backend has no password code and no seed command.

Desired: an operator runs one command on the server, types a name, an email and a hidden password, and gets a super administrator. Only an Argon2id hash is stored. Running the command again changes nothing.

### Example

- Starting state: an empty `users` table (illustrative).
- Action: run the seed and enter `Owner`, ` Owner@Example.com ` and a password.
- Current behavior: no command exists.
- Approved desired outcome: one `SUPER_ADMIN` row with the email `owner@example.com` (D-042) and an Argon2id hash. A second run reports that a super administrator exists and keeps the password (D-039, D-040). A password shorter than 15 characters is refused (D-043).

### Scope

- Included: password hashing and checking, the email normalization function, and the seed command.
- Excluded: sign-in (T021), registration, library administrator accounts, changing the super administrator's email or password, and recovery.

## Why

The sign-in task needs an account to sign in with, and every later account task reuses the same hashing and email rule.

## How

### Architecture consultation

New `apps/backend/src/modules/identity/` with only the parts this task uses (TD-050, TD-051).

- Hashing sits behind a port in `application/ports/`. It uses parallelism 1 and an adapter in `infrastructure/` that uses `crypto.argon2` from Node. It exists since Node 24.7.0 and works in the pinned 26.15.1, so no package is added. The stored text records the algorithm, its version and its cost, so the cost can rise later.
- Email normalization is one function: trim, Unicode NFC, lowercase.
- The seed is a separate command that starts Nest without listening. It refuses to run without a terminal, never accepts the password as an argument and never prints it.

### Database impact

Classification: Required.

Writes one `users` row; no schema change beyond T018. The check for an existing super administrator and the insert run in one transaction under a lock, so two simultaneous runs create one account. An email that already belongs to another account is refused and that account is unchanged (D-038).

### Technical steps

Under TD-062 the owner approved the order of the group's tasks on 2027-01-01. The owner approved the order of the steps below the same day: the seed needs both functions, so they come first, and the limit on simultaneous hashes comes before anything can call them in a burst. Each authored behavior change follows TD-061's test-first cycle.

1. Email normalization, with Arabic and composed-character cases.
2. Hash and check a password, with a new random salt of 16 bytes for each hash and parallelism 1. A wrong password, a damaged hash and an unknown algorithm fail safely.
3. Run at most two hashes at once and let the rest wait, so sign-in bursts cannot use up Node's four worker threads or the memory.
4. The seed: success, second run, used email, short password, no terminal, database down.
5. Document the command in both READMEs.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Sessions and sign-in](../../../tdrs/023-sessions-and-sign-in.md) | TD-076 through TD-081 | Updated on 2027-01-01 with the approved decisions |
| [User accounts](../../../prds/001-user-accounts.md) | D-036 through D-042 | Updated on 2027-01-01 |
| [Password hashing](../../../tdrs/006-password-hashing.md) | TD-019, TD-083 | Updated on 2027-01-01 with TD-083 |

### Verification

Unit tests for both functions and end-to-end tests of the built command on `postgres-test`, including its output. Measured on the development machine on 2027-01-01 with Node 26.15.1: 19 MiB and 2 passes take about 41 ms, 46 MiB and 1 pass 71 ms, 64 MiB and 3 passes 205 ms, each for one hash. Measure again under simultaneous sign-ins on the real server before production. Then `pnpm lint`, `pnpm format:check` and both type checks. These are planned checks; none has run.

## Acceptance Criteria

- The command creates exactly one super administrator and a repeated or simultaneous run creates no other.
- The password appears in no argument, output, log or table.
- A password is accepted only when it matches, and the stored text names its cost.

## Sources and Related Tasks

- [Password hashing](../../../tdrs/006-password-hashing.md), [OWASP authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) (15 characters at least without a second factor), [Node `crypto.argon2`](https://nodejs.org/download/release/v26.15.1/docs/api/crypto.html).
- Previous-task review: no task covers passwords or accounts.
- Dependencies: [T018](T018-identity-tables.md).

## Planning Advisor

- Selection: 2027-01-01T16:05:39Z (recorded just after the answer), `gpt-6.3-astra` with high reasoning effort, through the OpenAI Codex CLI.
- Consultation: model, effort and read-only access verified for every round on 2027-01-01. The Advisor asked for hidden input, safe repeated runs, and for the hashing cost to be settled before this task.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Seed rules | Hidden password, never in code; repeated runs change nothing | owner answer, 2027-01-01 conversation; D-039, D-040 |
| Hash (Q1) | Argon2id, 64 MiB, 3 passes, two at once | owner answer, 2027-01-01 conversation; TD-019, TD-083 |
| Shortest password (Q2) | 15 characters for the super administrator | owner answer, 2027-01-01 conversation; D-043 |
| Email | Normalized before storing | owner answer, 2027-01-01 conversation; D-042 |
| Order and split | Feature by feature; this group runs T018 → T019 → T020 → T021 → T022 → T023 → T024 → T025, after T026 | owner answer, 2027-01-01 conversation; TD-062 |
| Hashing code and order of steps (Q3) | `crypto.argon2` from Node with parallelism 1, instead of the `argon2` package; the steps as listed in How | owner answer, 2027-01-01 conversation; TD-083, TD-062 |

## Open Questions

None — all planning decisions resolved.
