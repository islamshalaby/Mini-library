# T022 — Slow down password guessing

Created: 2027-01-01
Status: Blocked
Delivery: —
Depends on: T021
Blocked by: Dependencies

## What

### Problem

After T021 anyone can try passwords without a limit. Rate limiting is required (TD-024, TD-030), and nothing implements it yet.

### Current and desired behavior

Current: no request is limited.

Desired: repeated sign-in attempts are refused for a while, without letting a stranger block one account from elsewhere and without treating every visitor as one.

### Example

- Starting state: a member account (illustrative).
- Action: many wrong passwords for it from one address.
- Current behavior: no limit exists; sign-in itself arrives with T021.
- Approved desired outcome: attempts past the limit are refused for a while (TD-024). Someone at another address is not affected. The limits are 5 attempts for one email from one address and 30 for one address, every 15 minutes (TD-084).

### Scope

- Included: limits on sign-in, the visitor's address behind the frontend server, and the 429 answer.
- Excluded: registration and recovery limits, limits on other routes, shared counters for several instances, and protection against floods.

## Why

Sign-in must not be reachable from the internet without this. It follows T021 because it needs the endpoint.

## How

### Architecture consultation

`platform/rate-limiting/` holds `RateLimitingModule` with a named registration (TD-048). `@nestjs/throttler` 6.8.0 supports Nest 12.

Approved in TD-084:

- Count every attempt, successful or not, by normalized email and address together, and by address alone. People behind one shared address, such as an office, share the second limit. Counting by email alone would let a stranger block someone else's sign-in.
- Keep counters in memory. That is correct for one backend process and is lost at a restart. Redis is not approved.
- Every browser reaches the backend through the frontend server. The backend therefore trusts `X-Forwarded-For` only from our frontend server. For now that means loopback only, as a fixed rule without a setting, because both servers run on one machine. Loopback means any program on that machine, not only the frontend server, which is acceptable for development only. Deployment planning must revisit it before the two servers run apart. T024 sends that header with one address.

### Database impact

Classification: None.

Counters stay in memory, so nothing is read from or written to PostgreSQL.

### Technical steps

Under TD-062 the owner approved the order of the group's tasks on 2027-01-01. The owner approved the order of the steps below the same day: a counter is only as good as the address it counts, so the address comes first. Each authored behavior change follows TD-061's test-first cycle.

1. Recognize the visitor's address; ignore a forwarded address from an untrusted sender.
2. Add both limits to sign-in, before the password check, so a refused attempt costs no hashing.
3. Answer 429 in the Problem Details format with `Retry-After`.
4. Show that visitors at other addresses keep working.

### Documentation synchronization

| Document or register | Decision/reference | Result and evidence |
| --- | --- | --- |
| [Sessions and sign-in](../../../tdrs/023-sessions-and-sign-in.md) | TD-076 through TD-081 | Updated on 2027-01-01 with the approved decisions |
| [Security and rate limiting](../../../tdrs/008-security-and-rate-limiting.md) | TD-030 | Updated on 2027-01-01 with TD-084 |

### Verification

HTTP end-to-end tests with controlled time: the last allowed and the first refused attempt, recovery after the window, two visitors behind the frontend server, and a forged forwarded address. Then `pnpm lint`, `pnpm format:check` and both type checks. These are planned checks; none has run.

## Acceptance Criteria

- Attempts past the limit get 429 with `Retry-After`, and no password is hashed for them.
- Two visitors at different addresses behind the frontend server have separate counters. Two at one address share the limit of 30 but not the limit of 5 for different emails.
- A forged address does not give a visitor a new counter.

## Sources and Related Tasks

- [NestJS rate limiting](https://docs.nestjs.com/security/rate-limiting).
- Previous-task review: [T007](T007-security-cors.md) left rate limiting and proxy trust open.
- Dependencies: [T021](T021-sign-in.md).

## Planning Advisor

- Selection: 2027-01-01T16:05:39Z (recorded just after the answer), `gpt-6.3-astra` with high reasoning effort, through the OpenAI Codex CLI.
- Consultation: model, effort and read-only access verified for every round on 2027-01-01. The Advisor asked for thresholds, storage and trusted addresses to be settled before this task.

## Decisions

| Topic | Decision | User approval or source |
| --- | --- | --- |
| Tool | `@nestjs/throttler` | TD-030 |
| Limits, storage and trusted sender (Q1) | As in TD-084 | owner answer, 2027-01-01 conversation; TD-084 |
| Order and split | Feature by feature; this group runs T018 → T019 → T020 → T021 → T022 → T023 → T024 → T025, after T026 | owner answer, 2027-01-01 conversation; TD-062 |
| Trusted address and order of steps (Q2) | Loopback only, as a fixed rule without a setting until deployment is planned. The steps as listed in How | owner answer, 2027-01-01 conversation; TD-084, TD-062 |

## Open Questions

None — all planning decisions resolved.
