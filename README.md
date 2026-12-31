# Mini-library

Backend for a small library: members borrow physical copies of books, and late returns are fined. Built with NestJS and TypeScript, with PostgreSQL through Prisma for storage.

**Status:** in progress. The HTTP foundation and database connection work and are tested. There are no library features or tables yet.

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
- **HTTP:** versioned routes under `/api/v1`, limits on request body size, security headers and an origin allowlist for CORS.
- **Database:** local PostgreSQL with separate development and test databases; the server refuses to start when the database does not answer.
- **Tests:** 554 passing, 357 unit and 197 end to end.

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

You need Node 26.15.1, pnpm 12.23.0 and Docker with Compose.

```bash
git clone https://github.com/islamshalaby/Mini-library.git
cd Mini-library
pnpm install --frozen-lockfile
cp .env.example .env                              # set POSTGRES_DEV_PASSWORD
cp apps/backend/.env.example apps/backend/.env    # put that password in DATABASE_URL
docker compose up -d --wait postgres-dev
pnpm backend:dev
```

The server listens on `http://127.0.0.1:3000`. Only `DATABASE_URL` is required; see [`.env.example`](apps/backend/.env.example) and the [database instructions](apps/backend/README.md#database--t008). Before `pnpm backend:test:e2e`, start the test database with `docker compose up -d --wait postgres-test`.

| Command | What it does |
| --- | --- |
| `pnpm backend:test` | Backend unit tests |
| `pnpm backend:test:e2e` | Build backend, then end-to-end tests |
| `pnpm backend:typecheck` | Backend type check |
| `pnpm frontend:dev` | Start frontend dev server on `http://127.0.0.1:5173` |
| `pnpm frontend:build` | Build frontend client and SSR bundles |
| `pnpm frontend:start` | Start built frontend server on `http://127.0.0.1:5173` |
| `pnpm frontend:typecheck` | Frontend type check (app, server, tests, configs) |
| `pnpm frontend:test` | Frontend unit and component tests |
| `pnpm frontend:test:e2e` | Build frontend, then HTTP and browser end-to-end tests ([browser setup](apps/frontend/README.md)) |
| `pnpm lint` | Lint backend and frontend |
| `pnpm format:check` | Check formatting for backend, frontend, and root configs |

## Roadmap

- [x] Validated configuration, logging and error handling
- [x] Security headers and CORS
- [x] PostgreSQL and Prisma connectivity
- [x] Health checks
- [ ] Accounts and book catalog
- [ ] Borrowing and returns, safe under concurrent requests
- [ ] Fines, payments and waivers

## How it is built

I use AI coding agents on this project. Requirements and technical decisions are written down before the code, and each task has a plan and tests.

- [Product requirements](docs/prds/README.md)
- [Technical decisions](docs/tdrs/README.md)
- [Database design](docs/Engineering/database/database.md)
- [Tasks](docs/Engineering/Tasks/README.md)
