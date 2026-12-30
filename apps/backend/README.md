# Mini-library backend

NestJS backend scaffold generated with the official Nest CLI Express/ESM starter. See the [backend setup record](../../docs/Engineering/setup/backend-scaffold.md) for verified versions, generation details, compatibility and validation evidence.

Install from the repository root with `pnpm install --frozen-lockfile` using Node 26.15.1 and pnpm 12.23.0.

These command names work from both the repository root (forwarding to this package) and this application directory:

| Command | Purpose |
| --- | --- |
| `pnpm backend:dev` | Compile and start in watch mode |
| `pnpm backend:build` | Compile the application |
| `pnpm backend:start` | Run `dist/main.js` after building |
| `pnpm backend:typecheck` | Strictly type-check source, tests and test configuration |
| `pnpm backend:test` | Unit tests under `src/` only |
| `pnpm backend:test:e2e` | Builds first, then runs integration, HTTP and built-process tests under `test/` only; needs `postgres-test` |

`pnpm contract:emit` is defined only in this directory; from the root use `pnpm --filter backend contract:emit`. See [Database](#database--t008).

Under T010 (TD-072), `main.ts` exports `bootstrap()` and runs it only when Node executes it as the entrypoint. Inside `runStartupSafely`, bootstrap creates the Nest application, configures shutdown hooks and HTTP, initializes the application (which checks the database), listens on the validated address, then activates the logger and flushes buffered logs. [Backend entrypoint](src/main.ts)

The application stages, safe runner, and entrypoint guard live in `src/platform/bootstrap/`. [Application stages](src/platform/bootstrap/application-stages.ts) · [Safe runner](src/platform/bootstrap/run-startup-safely.ts) · [Entrypoint guard](src/platform/bootstrap/run-if-main-module.ts)

The E2E suite imports `bootstrap()` explicitly and reuses `configureApplication()` when creating the test app. `GET /` returns correlated HTTP 404 Problem Details. There are no shipped product/demo handlers.

## Lint and formatting — T003

Run these commands **from the repository root**:

| Command | Purpose |
| --- | --- |
| `pnpm lint` | ESLint recommended TypeScript rules, 500-line limit and Express import boundary |
| `pnpm format` | Apply Nest-style Prettier formatting to backend TypeScript/JSON and root configuration |
| `pnpm format:check` | Check the same formatting coverage without writing files |

All lines count toward 500, including comments and blank lines; tests have no exemption. The only exempted generated source is the Prisma output in `apps/backend/src/platform/database/generated/`, which ESLint and Prettier skip. `express` and every `express/*` import (including `import type`) are rejected except under `apps/backend/src/platform/http/`. That exception still requires semantic Nest-first review: use platform APIs only when Nest has no equivalent. JSDoc quality and named-only Nest module imports remain review requirements.

Formatting excludes documentation, Markdown, skills, agent/cloud metadata, the lockfile, dependencies and the actual output directories `apps/backend/dist/` and `apps/backend/coverage/` at the repository root. ESLint ignores those same output directories, dependencies and tsbuildinfo. Directories named `dist` or `coverage` under backend `src/` or `test/` remain linted and format-checked. The [rule harness](test/lint-rules.e2e-spec.ts) runs with `pnpm backend:test:e2e` and uses synthetic in-memory code, not delivered feature fixtures. See the [setup record](../../docs/Engineering/setup/backend-scaffold.md#lint-and-formatting--t003) for pins, compatibility, rule examples and validation evidence.

## Runtime configuration — T002

The optional [`.env`](./.env.example) belongs in `apps/backend/`; copy [`.env.example`](./.env.example) if needed. It is resolved relative to the application module, not the current working directory, including compiled startup from any directory. Process variables override file entries. The real `.env` and `.env.*` files are ignored; `.env.example` is tracked.

| Setting | Default only when absent | Explicit values |
| --- | --- | --- |
| `PORT` | `3000` | Fully matched canonical decimal form `^[1-9][0-9]*$`, 1–65535; no leading zeros, signs, whitespace, fractions, hexadecimal or exponent notation |
| `HOST` | `127.0.0.1` | Nonempty binding value; actual binding must succeed |
| `NODE_ENV` | `development` | Exactly `development`, `test` or `production` |
| `DATABASE_URL` | No default; required | Secret PostgreSQL URL; see [Database](#database--t008) |

Explicit empty/invalid values fail rather than receiving defaults; unrelated OS variables are ignored. Validation completes before opening HTTP. Errors name settings with fixed safe reasons, never supplied values or environment/file dumps. Binding failures also exit nonzero with a fixed `HOST/PORT` message. On successful bind, bootstrap flushes Nest startup logs through Pino. On startup failure, it discards buffered framework output and emits the safe diagnostic.

From the repository root:

```bash
pnpm backend:build
pnpm backend:start
# Explicit host override, for example when intentionally exposing the local service:
HOST=0.0.0.0 PORT=4000 pnpm backend:dev
```

From `apps/backend/`:

```bash
pnpm backend:start
HOST=127.0.0.1 PORT=4000 pnpm backend:dev
```

Compiled startup from the repository root also works with `node apps/backend/dist/main.js`. `pnpm backend:test:e2e` automatically builds first; its process tests resolve artifacts from the test module location, not cwd, and execute them unchanged in disposable app layouts with isolated `.env` files, never a developer's real file. Unit discovery (`src/**/*.spec.ts`) and E2E discovery (`test/**/*.e2e-spec.ts`) do not overlap. Fixtures restore process variables and dispose children, listeners and temporary files.

## Database — T008

The backend uses PostgreSQL 18 through Prisma ORM 8. It does not listen until one real query succeeds. There are no models, tables, migrations or seeds yet.

### Local PostgreSQL

[`compose.yaml`](../../compose.yaml) has two services on loopback only:

| Service | Address | Data | Credentials |
| --- | --- | --- | --- |
| `postgres-dev` | `127.0.0.1:5432`, database `minilib_dev`, user `minilib` | Named volume | `POSTGRES_DEV_PASSWORD` from an untracked root `.env` |
| `postgres-test` | `127.0.0.1:5433`, database `minilib_test`, user `minilib_test` | In memory, discarded when the container stops | Fixed test-only values in `compose.yaml` |

From the repository root:

```bash
cp .env.example .env                          # then set POSTGRES_DEV_PASSWORD
cp apps/backend/.env.example apps/backend/.env   # put that password in DATABASE_URL
docker compose up -d --wait postgres-dev      # --wait returns once it accepts connections
docker compose up -d --wait postgres-test     # needed by the E2E tests; needs no .env
docker compose ps                             # readiness shows as "healthy"
docker compose stop                           # stops both and keeps the development data
```

The image applies the password only when it first initializes the development volume.

### `DATABASE_URL` and startup

A missing, empty or malformed value fails with `Invalid runtime configuration: DATABASE_URL: must be a PostgreSQL connection URL`. It must be `postgres://` or `postgresql://` with a host and exactly one database name; a port, when present, is 1 to 65535 without leading zeros. The only query parameters are `sslmode`, `sslrootcert`, `sslcert`, `sslkey` and `application_name`, each at most once; every other parameter is refused. Whitespace, `#`, control characters (raw or encoded, such as `%00`) and `%` escapes that cannot be decoded are rejected; write a literal `%` as `%25`.

Before the client gets the URL, [`clientDatabaseUrl`](src/platform/database/client-database-url.ts) makes two changes that keep its meaning:

- An omitted port is written as `5432`, so `PGPORT` is never read.
- `sslmode=prefer`, `require` and `verify-ca` are written as `verify-full`, which the driver already treats them as; otherwise it prints a warning of its own.

A database that does not answer fails with `Startup failed: unable to connect to the database (DATABASE_URL).` and exit code 1, without `listen` being called. Neither line includes the URL or a driver message. Opening or waiting for a connection times out after 5 seconds, and the startup query has its own 5-second limit, so a server that accepts the login and then stays silent also ends startup. No other query has a limit yet.

Put the password in `DATABASE_URL`; `PGPASSWORD` also works. A password file (`~/.pgpass` or `PGPASSFILE`) is never read. A failed startup that something still holds open, such as the socket left when the server asks for a missing password, is ended after about a second.

[`DatabaseModule`](src/platform/database/database.module.ts) exports [`DatabaseService`](src/platform/database/database.service.ts), which owns one `pg` pool and the single Prisma client over it, offers `ping()` (a `SELECT 1` through the pool) and closes both after the HTTP server has finished in-flight requests. Import the module by name; keep Prisma types out of domain and application code.

### Contract and tests

Contract sources are `prisma/**/*.prisma`, and each file starts with `// use prisma-8`. After changing them run `pnpm --filter backend contract:emit` and commit the two files in `src/platform/database/generated/`; never edit those by hand. Emitting needs no database. The database signature check is off until the first feature migration, which must turn it on; it then runs on the first query made through the Prisma client, not on `ping()`. Do not run `prisma db` or migration commands before then.

The E2E suites give the application the fixed `postgres-test` URL from [`test/test-database.ts`](test/test-database.ts). There is no override, and an inherited `DATABASE_URL` is never used.

## Operational logging — T005

| Setting | Default only when absent | Explicit values |
| --- | --- | --- |
| `LOG_LEVEL` | `info` | Exactly `fatal`, `error`, `warn`, `info`, `debug` or `trace`. The `silent` level is intentionally rejected. |

Logs go to stdout. With `NODE_ENV=development`, `pino-pretty` formats them for local reading. With `NODE_ENV=test` or `production`, each record is a plain JSON line. Process environment settings take precedence over `.env`.

`X-Request-Id` accepts one UUID in canonical `8-4-4-4-12` hexadecimal form with version 1–8 and an RFC 9562 variant nibble of `8`, `9`, `a`, or `b`. The supplied letter case is preserved. Missing, empty, malformed, duplicate, nil, max, and out-of-range version or variant values produce a new UUID v4. The response echoes the resolved value in `X-Request-Id`, and the request log uses the same value as `req.id`. Problem Details uses that middleware-populated `req.id` for `requestId` and `instance`.

Request logs allowlist `Host`, `User-Agent`, `Content-Type`, `Content-Length`, and `Accept`. When `Authorization`, `Cookie`, or `Proxy-Authorization` is present, only its `[Redacted]` marker is logged. The request path excludes query strings and fragments. Logs omit query and route parameter objects and request bodies. Response logs contain the status code and allowlist `Content-Type`, `Content-Length`, and `X-Request-Id`, plus a `[Redacted]` marker when `Set-Cookie` is present. Pino's configured HTTP redaction paths also cover credential headers.

Structured log payloads and bindings use the same case-insensitive sanitizer. A key matches if it equals or ends with `password`, `password-hash`, `passwd`, `passphrase`, `token`, `secret`, `api-key`, `private-key`, `authorization`, `cookie`, `cookies`, `set-cookie`, `credential`, `credentials`, or `session-id`. The separator in `password-hash`, `api-key`, `private-key`, and `session-id` can also be an underscore or omitted. Matches include `userPasswordHash`, `clientSecret`, `x-api-key`, and `proxy-authorization`. Matching values become `[Redacted]`. HTTP request and response fields go through their allowlist serializers, and the `err` and `error` serializers preserve the error type, message, and stack.

Each sanitization call limits traversal to depth 8 and 256 visited nodes. Deeper values use `[MaxDepth]` and truncated data uses `[Truncated]`. Buffers, array buffers, and typed arrays use `[Binary]`, and cycles use `[Circular]`. The sanitizer skips accessor properties. Keep sensitive values out of free-form log messages and error text.

## HTTP foundation — T006

`configureApplication(app)` synchronously calls `configureHttp(app)` before initialization/listening. LoggingModule's single mounted pino-http middleware runs before the JSON and urlencoded parsers. It reuses the shared Pino logger (`useExisting: true`), so parser failures and unmatched paths receive a request ID and exactly one access log.

| Setting | Default only when absent | Explicit values |
| --- | --- | --- |
| `BODY_LIMIT` | `100kb` | Canonical positive integer followed by lowercase `kb` or `mb`, up to 5 MiB inclusive (1 kb = 1024 bytes). `5mb` and `5120kb` are accepted; `5121kb`, `6mb`, empty, zero, leading zeros, signs, fractions, spaces, uppercase units and trailing junk fail startup with a value-free diagnostic. |

Both parsers use the validated limit; urlencoded uses `extended: true`. Registering parsers by name prevents Nest's defaults from preempting the setting, including settings above 100kb. Multipart uploads are outside this setting.

API handlers use `/api/v1/...` with default URI version `1`. `/health/live` and `/health/ready` are prefix exclusions with `VERSION_NEUTRAL` handlers; see [Health probes](#health-probes--t009).

HttpModule owns a DI-registered StandardSchemaValidationPipe (`APP_PIPE`) and singleton Problem Details filter (`APP_FILTER`). Handlers attach backend-private Zod object schemas using `@Body({ schema })`, `@Query({ schema })`, or `@Param({ schema: z.object(...) })`. The global pipe validates only parameters with an explicit schema.

All errors, including unmatched paths outside `/api`, parser 400/413/415 and unexpected failures, use `application/problem+json` with `type`, `title`, `status`, `detail`, `instance: "urn:uuid:<requestId>"`, and `requestId` equal to `X-Request-Id`. Generic errors use `about:blank` and the HTTP reason phrase. Validation uses `urn:mini-library:problem:validation-error`, `Validation Failed`, and `Request validation failed.` with fixed-message `{ path, code, message }` errors. At most 25 issues, 16 dot-path segments and 128 path characters are exposed; issues exceeding path bounds are dropped, and any omitted issues add `errorsTruncated: true`. Invalid record-key issues omit the final supplied key segment.

Generic details are fixed per status; malformed JSON uses `The request body is not valid JSON.`, every 503 uses `The service is temporarily unavailable. Please try again later.` and every other 5xx uses `An unexpected internal error occurred.` Raw exception messages, URLs, schema messages, regex patterns, unrecognized keys, parser fragments and stacks never enter responses. Trusted code may explicitly supply a safe 4xx detail through `ProblemDetailsException({ status, detail, title?, type?, cause? })`; its constructor rejects non-integer/non-4xx statuses. Causes remain internal. The filter logs sanitized server failures through Nest/Pino and suppresses raw JSON-parser causes.

## Security headers and CORS — T007

`configureHttp(app)` registers Nest's built-in `app.useSecurityHeaders()` with full Helmet-8-compatible defaults (no `helmet` dependency) and `app.enableCors(...)` after `HTTP_LOGGING_MIDDLEWARE` and before `useBodyParser(...)`, so preflights and parser failures (`400`/`413`/`415`) stay correlated, access-logged, protected with security headers, and readable by allowed cross-origin browsers.

| Setting | Default only when absent | Explicit values |
| --- | --- | --- |
| `CORS_ORIGINS` | `[]` (CORS disabled) | Comma-separated exact `http` or `https` origins (`scheme://host[:port]`). Optional ASCII spaces around commas are trimmed, origins are normalized to canonical `new URL(entry).origin`, and exact duplicates are deduplicated preserving order. Explicit empty `CORS_ORIGINS=`, whitespace-only values, empty comma segments, control characters/newlines, wildcards (`*`), `null`, non-`http(s)` schemes, userinfo, paths/trailing slashes, query strings, fragments, and embedded whitespace fail startup before listening with a fixed value-free diagnostic. |

- **Security headers:** Default Nest headers (`Content-Security-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, `Origin-Agent-Cluster: ?1`, `Referrer-Policy: no-referrer`, `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `X-Content-Type-Options: nosniff`, `X-DNS-Prefetch-Control: off`, `X-Download-Options: noopen`, `X-Frame-Options: SAMEORIGIN`, `X-Permitted-Cross-Domain-Policies: none`, `X-XSS-Protection: 0`) and `X-Powered-By` removal / Express `x-powered-by` disabled.
- **Empty allowlist (`CORS_ORIGINS` absent):** Uses `app.enableCors({ origin: false })`, emitting no CORS headers and letting unmatched `OPTIONS` fall through to correlated `404` Problem Details instead of `204`.
- **Non-empty allowlist:** Exact-match `Set` callback with `credentials: false`, `methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE']`, `allowedHeaders: ['Content-Type', 'Accept', 'X-Request-Id']`, and `exposedHeaders: ['x-request-id']`. Allowed origins receive `Access-Control-Allow-Origin: <origin>`, `Vary: Origin`, `Access-Control-Expose-Headers: x-request-id`, and `204` preflights without header reflection. Disallowed origins and requests without `Origin` receive no CORS headers and fall through on `OPTIONS` to correlated `404` Problem Details. `Access-Control-Allow-Credentials` and `*` are never emitted. Credentials policy remains deferred to sessions.

## Health probes — T009

[`HealthModule`](src/platform/health/health.module.ts) uses `@nestjs/terminus`. Both routes are outside the `api` prefix and URI versioning, so `/api/v1/health/...` returns 404. There is no setting.

| Route | Meaning | Healthy | Unhealthy |
| --- | --- | --- | --- |
| `GET /health/live` | The process is up. It never touches the database | 200 `{"status":"ok"}` | No answer |
| `GET /health/ready` | The database answers one `SELECT 1` on the shared pool | 200 `{"status":"ok"}` | 503 Problem Details |

The 503 has the title `Service Unavailable`, the detail `The service is temporarily unavailable. Please try again later.` and a `requestId`. It names no component, host, port, user or driver message. Both routes send `Cache-Control: no-cache, no-store, must-revalidate`, plus the usual request ID and security headers.

The readiness check gives up after 3000 ms. `ping()` keeps its own, longer limits because startup depends on them; an abandoned ping continues until it settles or reaches one of those limits, whether it holds a pool connection or still waits for one. Readiness recovers without a restart. A server that cannot reach the database at startup still refuses to start.

At the default `info` level, every probe writes one access record and a 503 also writes one `ProblemDetailsFilter` error; the Terminus logger is off. A database failure puts the fixed text `The database ping failed.` in that error, and a timeout puts `timeout of 3000ms exceeded`. A 503 that comes only from shutdown carries neither.

### Deployment note

`/health/ready` is unauthenticated and runs a query for every request, and rate limiting is not decided yet ([TDR-008](../../docs/tdrs/008-security-and-rate-limiting.md)). `HOST` defaults to loopback; when you expose the server, restrict this route at the network or proxy. Whatever calls the probe must wait longer than 3 seconds, or it gives up before the 503 arrives: Kubernetes waits 1 second by default (`timeoutSeconds`), an AWS Application Load Balancer 5 seconds and Docker 30 seconds.
