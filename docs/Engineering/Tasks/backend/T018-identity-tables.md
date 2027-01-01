# T018 — Create the account and session tables through a repeatable migration

Created: 2027-01-01
Status: Blocked
Delivery: —
Depends on: T026
Blocked by: Dependencies

## What

### Problem

The backend connects to PostgreSQL but owns no table, and the project has no way to apply a migration. [contract.prisma](../../../../apps/backend/prisma/contract.prisma) declares no model, and the [manifest](../../../../apps/backend/package.json) has only `contract:emit`. Accounts and sessions need tables that every developer and every test run creates in the same way.

### Current and desired behavior

Current: both Compose databases hold no project table. `postgres-test` keeps its data in memory, so it starts empty every time. `verifyContractSignature` is `false` in [DatabaseService](../../../../apps/backend/src/platform/database/database.service.ts), because no table was allowed in T008.

Desired: one reviewed migration creates `users` and `sessions` as the [approved ERD](../../database/database.md#4-accounts-verification-and-recovery) describes. One command applies pending migrations to the development database, the end-to-end tests apply them to the test database, and the signature check is on.

### Example

- Starting state: a new development database with no tables.
- Action: run the migration command twice.
- Current behavior: no such command exists ([manifest](../../../../apps/backend/package.json)).
- Approved desired outcome: the first run creates both tables and the second changes nothing. Two rows with exactly the same stored email are refused, and so is a member row with `disabled_at` set (TD-081). The server itself never applies a migration (TD-082).

### Scope

- Included: the `users` and `sessions` tables, their constraints and index, the first migration, commands that plan, check and apply migrations, applying them in the end-to-end setup, and turning the signature check on.
- Excluded: `account_tokens` and every other ERD table, seeds (T019), session code (T020), deployment, backups and rollback automation.

## Why

Every other task of the sign-in group reads or writes these tables. T008 left the first migration and the signature check to the first feature that needs a table.

## How

### Architecture consultation

Uses the approved `DatabaseModule` and Prisma 8 (TD-009, TD-070). The schema goes to `apps/backend/prisma/identity.prisma` (TD-010) and the migrations to one directory beside it. No new module.

Migrations run only through an explicit command; the server never applies them at startup (TD-082). With the signature check on, the first query reports a database that does not match the code.

### Database impact

Classification: Required.

Approved under TD-081; see the ERD and [TDR-023](../../../tdrs/023-sessions-and-sign-in.md#tables--td-081).

- Before: no project table. After: `users` and `sessions`.
- Constraints: unique `users.email`; `disabled_at` and `temporary_password_expires_at` empty unless the role is `LIBRARIAN`; `sessions.user_id` references `users` and is deleted with it.
- Index: `sessions.user_id` only.
- Existing records: none, so there is no backfill. The development volume holds no project table.
- Failure: Prisma 8 applies one run in one transaction on PostgreSQL, so a failed run leaves the database as it was. Prove this with a test migration that fails.

### Technical steps

Under TD-062 the owner approved the order of the group's tasks on 2027-01-01. The owner approved the order of the steps below the same day: the model comes before its migration, commands come before the tests that run them, and the signature check comes last because it fails until a database has been migrated. Each authored behavior change follows TD-061's test-first cycle.

1. Add `identity.prisma` with both models and emit the contract.
2. Plan the migration, review its SQL, and add the row constraint through a reviewed SQL step if the schema language cannot express it.
3. Add root and backend scripts for planning, checking and applying migrations. They read `DATABASE_URL` from the same place as the server and never print it.
4. At the start of each end-to-end run, rebuild the schema of `postgres-test` from empty by applying the migrations. The container keeps its data between runs until it is recreated, so an earlier run must not help or break a later one. This accepts only the fixed test address. Suites that write to the tables clean up after themselves and do not run beside each other.
5. Turn `verifyContractSignature` on. Keep startup and health behavior unchanged, and make a missing signature a safe, fixed message.
6. Update the setup record, both READMEs and the status notes in the ERD.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Sessions and sign-in](../../../tdrs/023-sessions-and-sign-in.md) | TD-076 through TD-081 | Updated on 2027-01-01 with the approved decisions |
| [Approved ERD](../../database/database.md) | TD-081 | Updated on 2027-01-01: thirteen tables |
| [Database](../../../tdrs/002-database-and-schema.md) | TD-082 | Updated on 2027-01-01 |

### Verification

End-to-end tests on `postgres-test`: an empty database gets both tables; a second run changes nothing; each constraint refuses a bad row; deleting a user deletes its sessions; a failed migration leaves no partial change. Existing startup, database and health suites must still pass. Then `pnpm lint`, `pnpm format:check` and both type checks. These are planned checks; none has run.

## Acceptance Criteria

- One command brings an empty development database to the current schema, and repeating it changes nothing.
- Two end-to-end runs in a row, without restarting the container, start from the same empty tables without a manual step.
- PostgreSQL refuses a repeated stored email, a stopped or temporary-password field on any role but `LIBRARIAN`, and a session without a user. Email normalization is T019's.
- A database that does not match the code is reported without connection details.

## Sources and Related Tasks

- [T008](T008-database.md): connectivity, and the instruction that the first feature migration turns the signature check on.
- Previous-task review: no task creates a table or applies a migration.
- Dependencies: [T026](T026-remove-cors-setting.md), for the approved order only; nothing here needs its result. T008 and T011 are merged.

## Planning Advisor

- Selection: 2027-01-01T16:05:39Z (recorded just after the answer), `gpt-6.3-astra` with high reasoning effort, through the OpenAI Codex CLI.
- Consultation: model, effort and read-only access verified for every round on 2027-01-01. The Advisor required the foreign key, moved the email rule out of a database check, and asked for the row constraint.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Tables and constraints | As in the ERD | owner answer, 2027-01-01 conversation; TD-081 |
| Applying migrations (Q1) | Explicit command only | owner answer, 2027-01-01 conversation; TD-082 |
| Order and split | Feature by feature; this group runs T018 → T019 → T020 → T021 → T022 → T023 → T024 → T025, after T026 | owner answer, 2027-01-01 conversation; TD-062 |
| Order of steps (Q2) | The steps as listed in How; T026 runs first | owner answer, 2027-01-01 conversation; TD-062 |

## Open Questions

None — all planning decisions resolved.
