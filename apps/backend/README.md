# Mini-library backend

Official Nest CLI Express/ESM starter. See the [backend setup record](../../docs/Engineering/setup/backend-scaffold.md) for verified versions, generation details, compatibility and validation evidence.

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

GET `/` returns `Hello World!`. Database, frontend and later integrations are separate. This is not deployment readiness.

## Runtime configuration — T002

The optional [`.env`](./.env.example) belongs in `apps/backend/`; copy [`.env.example`](./.env.example) if needed. It is resolved relative to the application module, not the current working directory, including compiled startup from any directory. Process variables override file entries. The real `.env` and `.env.*` files are ignored; `.env.example` is tracked.

| Setting | Default only when absent | Explicit values |
| --- | --- | --- |
| `PORT` | `3000` | Fully matched canonical decimal form `^[1-9][0-9]*$`, 1–65535; no leading zeros, signs, whitespace, fractions, hexadecimal or exponent notation |
| `HOST` | `127.0.0.1` | Nonempty binding value; actual binding must succeed |
| `NODE_ENV` | `development` | Exactly `development`, `test` or `production` |

Explicit empty/invalid values fail rather than receiving defaults; unrelated OS variables are ignored. Validation completes before opening HTTP. Errors name settings with fixed safe reasons, never supplied values or environment/file dumps. Binding failures also exit nonzero with a fixed `HOST/PORT` message; bootstrap buffers framework output only until binding succeeds. Success flushes normal Nest startup logs and retains normal runtime/error logging; failure discards buffered output and emits only the safe diagnostic (no logging integration is added).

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
