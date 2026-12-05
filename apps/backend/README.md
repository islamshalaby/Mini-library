# Mini-library backend

NestJS backend scaffold generated with the official Nest CLI Express/ESM starter. See the [backend setup record](../../docs/Engineering/setup/backend-scaffold.md) for verified versions, generation details, compatibility and validation evidence.

Install from the repository root with `pnpm install --frozen-lockfile` using Node 26.13.1 and pnpm 12.23.0.

These command names work from both the repository root (forwarding to this package) and this application directory:

| Command | Purpose |
| --- | --- |
| `pnpm backend:dev` | Compile and start in watch mode |
| `pnpm backend:build` | Compile the application |
| `pnpm backend:start` | Run `dist/main.js` after building |
| `pnpm backend:typecheck` | Strictly type-check source, tests and test configuration |
| `pnpm backend:test` | Unit tests under `src/` only |
| `pnpm backend:test:e2e` | Builds first, then runs integration, HTTP and built-process tests under `test/` only |

Under T010 (TD-072), `main.ts` exports `bootstrap()` and runs it only when Node executes it as the entrypoint. Inside `runStartupSafely`, bootstrap creates the Nest application, configures shutdown hooks, listens on the validated address, then activates the logger and flushes buffered logs. [Backend entrypoint](src/main.ts)

The application stages, safe runner, and entrypoint guard live in `src/platform/bootstrap/`. [Application stages](src/platform/bootstrap/application-stages.ts) · [Safe runner](src/platform/bootstrap/run-startup-safely.ts) · [Entrypoint guard](src/platform/bootstrap/run-if-main-module.ts)

The E2E suite imports `bootstrap()` explicitly and reuses `configureApplication()` when creating the test app. `GET /` returns HTTP 404 following T004's starter removal.

## Lint and formatting — T003

Run these commands **from the repository root**:

| Command | Purpose |
| --- | --- |
| `pnpm lint` | ESLint recommended TypeScript rules, 500-line limit and Express import boundary |
| `pnpm format` | Apply Nest-style Prettier formatting to backend TypeScript/JSON and root configuration |
| `pnpm format:check` | Check the same formatting coverage without writing files |

All lines count toward 500, including comments and blank lines; tests and generated source have no exemption. `express` and every `express/*` import (including `import type`) are rejected except under `apps/backend/src/platform/http/`. That exception still requires semantic Nest-first review: use platform APIs only when Nest has no equivalent. JSDoc quality and named-only Nest module imports remain review requirements.

Formatting excludes documentation, Markdown, skills, agent/cloud metadata, the lockfile, dependencies and the actual output directories `apps/backend/dist/` and `apps/backend/coverage/` at the repository root. ESLint ignores those same output directories, dependencies and tsbuildinfo. Directories named `dist` or `coverage` under backend `src/` or `test/` remain linted and format-checked. The [rule harness](test/lint-rules.e2e-spec.ts) runs with `pnpm backend:test:e2e` and uses synthetic in-memory code, not delivered feature fixtures. See the [setup record](../../docs/Engineering/setup/backend-scaffold.md#lint-and-formatting--t003) for pins, compatibility, rule examples and validation evidence.

## Runtime configuration — T002

The optional [`.env`](./.env.example) belongs in `apps/backend/`; copy [`.env.example`](./.env.example) if needed. It is resolved relative to the application module, not the current working directory, including compiled startup from any directory. Process variables override file entries. The real `.env` and `.env.*` files are ignored; `.env.example` is tracked.

| Setting | Default only when absent | Explicit values |
| --- | --- | --- |
| `PORT` | `3000` | Fully matched canonical decimal form `^[1-9][0-9]*$`, 1–65535; no leading zeros, signs, whitespace, fractions, hexadecimal or exponent notation |
| `HOST` | `127.0.0.1` | Nonempty binding value; actual binding must succeed |
| `NODE_ENV` | `development` | Exactly `development`, `test` or `production` |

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

## Operational logging — T005

| Setting | Default only when absent | Explicit values |
| --- | --- | --- |
| `LOG_LEVEL` | `info` | Exactly `fatal`, `error`, `warn`, `info`, `debug` or `trace`. The `silent` level is intentionally rejected. |

Logs go to stdout. With `NODE_ENV=development`, `pino-pretty` formats them for local reading. With `NODE_ENV=test` or `production`, each record is a plain JSON line. Process environment settings take precedence over `.env`.

`X-Request-Id` accepts one UUID in canonical `8-4-4-4-12` hexadecimal form with version 1–8 and an RFC 9562 variant nibble of `8`, `9`, `a`, or `b`. The supplied letter case is preserved. Missing, empty, malformed, duplicate, nil, max, and out-of-range version or variant values produce a new UUID v4. The response echoes the resolved value in `X-Request-Id`, and the request log uses the same value as `req.id`. T006 can read that middleware-populated `req.id` in the HTTP context for Problem Details.

Request logs allowlist `Host`, `User-Agent`, `Content-Type`, `Content-Length`, and `Accept`. When `Authorization`, `Cookie`, or `Proxy-Authorization` is present, only its `[Redacted]` marker is logged. The request path excludes query strings and fragments. Logs omit query and route parameter objects and request bodies. Response logs contain the status code and allowlist `Content-Type`, `Content-Length`, and `X-Request-Id`, plus a `[Redacted]` marker when `Set-Cookie` is present. Pino's configured HTTP redaction paths also cover credential headers.

Structured log payloads and bindings use the same case-insensitive sanitizer. A key matches if it equals or ends with `password`, `password-hash`, `passwd`, `passphrase`, `token`, `secret`, `api-key`, `private-key`, `authorization`, `cookie`, `cookies`, `set-cookie`, `credential`, `credentials`, or `session-id`. The separator in `password-hash`, `api-key`, `private-key`, and `session-id` can also be an underscore or omitted. Matches include `userPasswordHash`, `clientSecret`, `x-api-key`, and `proxy-authorization`. Matching values become `[Redacted]`. HTTP request and response fields go through their allowlist serializers, and the `err` and `error` serializers preserve the error type, message, and stack.

Each sanitization call limits traversal to depth 8 and 256 visited nodes. Deeper values use `[MaxDepth]` and truncated data uses `[Truncated]`. Buffers, array buffers, and typed arrays use `[Binary]`, and cycles use `[Circular]`. The sanitizer skips accessor properties. Keep sensitive values out of free-form log messages and error text.
