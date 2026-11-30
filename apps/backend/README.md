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
| `pnpm backend:test:e2e` | HTTP tests under `test/` only |

GET `/` returns `Hello World!`. The generated bootstrap listens on `PORT` or 3000. Validated runtime configuration belongs to T002; database, frontend and later integrations are separate. This scaffold is not deployment readiness.
