# T023 — Delete expired sessions every day

Created: 2027-01-01
Status: Blocked
Delivery: —
Depends on: T020, T022
Blocked by: Dependencies

## What

### Problem

An expired session is refused, but its row stays in PostgreSQL. Without a cleanup the table grows with every sign-in, which the owner does not want.

### Current and desired behavior

Current: no scheduled work exists in the backend.

Desired: every day at 04:00 in Cairo, one task deletes the sessions past either limit of their role (TD-077).

### Example

- Starting state: at 04:00 a member's session idle for 25 hours, a library administrator's idle for 31 minutes, and a member's idle for 2 hours (illustrative).
- Action: the task runs.
- Current behavior: no task exists.
- Approved desired outcome: the first two rows are deleted and the third stays.

### Scope

- Included: the scheduling module, the daily task, and one log line with the number of deleted rows.
- Excluded: Redis, queues, deleting at sign-in, a lock between instances, and cleanup of other tables.

## Why

The owner asked for it while choosing sessions, and it only makes sense once sessions exist.

## How

### Architecture consultation

`platform/scheduling/` holds the named registration of `@nestjs/schedule` (TD-048). The task belongs to the identity module and calls a storage port.

- It runs at `0 4 * * *` with `timeZone: 'Africa/Cairo'`.
- It uses the same limits as T020 from one place, so the two cannot drift apart.
- A failure is logged without details, and the next run deletes whatever is left.

### Database impact

Classification: Required.

Deletes rows from `sessions` only; no schema change. One statement, safe to repeat and safe beside live requests: a session renewed first is no longer expired and stays.

### Technical steps

Under TD-062 the owner approved the order of the group's tasks on 2027-01-01. The owner approved the order of the steps below the same day: the deletion is useful and testable by itself, and the schedule only calls it. Each authored behavior change follows TD-061's test-first cycle.

1. Delete by role limits, with the boundary cases.
2. Recheck the latest stable `@nestjs/schedule` (TD-058), then register it and the daily time.
3. Log the result; survive a database failure; stop cleanly with the server.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Sessions and sign-in](../../../tdrs/023-sessions-and-sign-in.md) | TD-076 through TD-081 | Updated on 2027-01-01 with the approved decisions |

### Verification

Database tests for what is deleted and kept, and a unit test of the schedule and its time zone, including the two days when Egypt changes its clock. Do not wait for 04:00. Then `pnpm lint`, `pnpm format:check` and both type checks. These are planned checks; none has run.

## Acceptance Criteria

- Only sessions past a limit of their role are deleted.
- The next run time is 04:00 in Cairo in summer and winter.
- A failed run does not stop the server, and the next one catches up.

## Sources and Related Tasks

- [TDR-023](../../../tdrs/023-sessions-and-sign-in.md), [NestJS task scheduling](https://docs.nestjs.com/techniques/task-scheduling).
- Previous-task review: no task schedules work.
- Dependencies: [T020](T020-session-storage.md), and [T022](T022-sign-in-rate-limits.md) for the approved order.

## Planning Advisor

- Selection: 2027-01-01T16:05:39Z (recorded just after the answer), `gpt-6.3-astra` with high reasoning effort, through the OpenAI Codex CLI.
- Consultation: model, effort and read-only access verified for every round on 2027-01-01. The Advisor confirmed a daily run and asked that it cover both limits of each role.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Schedule | Daily at 04:00 Cairo time, without Redis or a queue | owner answer, 2027-01-01 conversation; TD-077 |
| Order and split | Feature by feature; this group runs T018 → T019 → T020 → T021 → T022 → T023 → T024 → T025, after T026 | owner answer, 2027-01-01 conversation; TD-062 |
| Log line and order of steps (Q1) | One log line after each run. The steps as listed in How | owner answer, 2027-01-01 conversation; TD-062 |

## Open Questions

None — all planning decisions resolved.
