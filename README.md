# Mini-library

Backend for a small library: members borrow physical copies of books, and late returns are fined. Built with NestJS and TypeScript, with PostgreSQL and Prisma planned for storage.

**Status:** in progress. The HTTP foundation works and is tested. There are no library features or database yet.

## The problem it solves

The library rules are simple to state but easy to break under concurrent requests:

- The same copy must never be lent to two people at once.
- A member can hold at most three copies, even if two requests arrive together.
- Late returns cost EGP 5 per day per book, counted in Cairo calendar days.
- Every payment and waiver stays traceable to one loan.

These rules are why the design uses PostgreSQL, with transactions and constraints. The [borrowing requirements](docs/prds/003-borrowing-and-returns.md) list every case.

## What works today

- **Configuration:** settings are validated with Zod before the server starts. A bad value stops startup with a clear message.
- **Errors:** every error uses the Problem Details format and carries a request ID.
- **Logging:** structured Pino logs, with passwords, tokens and other credentials redacted.
- **HTTP:** versioned routes under `/api/v1` and limits on request body size.
- **Tests:** 338 passing, 203 unit and 135 end to end.

A request to a route that does not exist yet returns:

```json
{
  "type": "about:blank",
  "title": "Not Found",
  "status": 404,
  "detail": "The requested resource was not found.",
  "instance": "urn:uuid:c721f10d-2978-4437-a693-5a6c99072870",
  "requestId": "c721f10d-2978-4437-a693-5a6c99072870"
}
```

## Run it

You need Node 26.13.1 and pnpm 12.23.0.

```bash
git clone https://github.com/islamshalaby/Mini-library.git
cd Mini-library
pnpm install --frozen-lockfile
pnpm backend:dev
```

The server listens on `http://127.0.0.1:3000`. Settings are optional; see [`.env.example`](apps/backend/.env.example).

| Command | What it does |
| --- | --- |
| `pnpm backend:test` | Unit tests |
| `pnpm backend:test:e2e` | Build, then end-to-end tests |
| `pnpm backend:typecheck` | Type check |
| `pnpm lint` | Lint |

## Roadmap

- [x] Validated configuration, logging and error handling
- [ ] Security headers and CORS
- [ ] PostgreSQL and Prisma
- [ ] Health checks
- [ ] Accounts and book catalog
- [ ] Borrowing and returns, safe under concurrent requests
- [ ] Fines, payments and waivers

## How it is built

I use AI coding agents on this project. Requirements and technical decisions are written down before the code, and each task has a plan and tests.

- [Product requirements](docs/prds/README.md)
- [Technical decisions](docs/tdrs/README.md)
- [Database design](docs/Engineering/database/database.md)
- [Tasks](docs/Engineering/Tasks/README.md)
