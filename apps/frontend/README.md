# Mini-library Frontend

Server-rendered React Router 8 application with its own Express launcher (`server/main.ts`).

Requires Node `26.15.1` (`nvm use`) and `pnpm 12.23.0`. Install dependencies from the repository root with `pnpm install --frozen-lockfile`.

## Commands (run from repository root)

| Command | What it does |
| --- | --- |
| `pnpm frontend:dev` | Start development server (`NODE_ENV=development` via `--mode development`, Vite middleware) |
| `pnpm frontend:build` | Build client and SSR bundles into `apps/frontend/build/` |
| `pnpm frontend:start` | Start the built server (`node server/main.ts --mode production`) |
| `pnpm frontend:typecheck` | Run `react-router typegen` and `tsc -b` across Node, Vite, and test files |
| `pnpm frontend:test` | Run Vitest unit/component tests (`jsdom` for `app/`, `node` for `server/`) |
| `pnpm frontend:test:e2e` | Build, then run HTTP E2E tests against the real built and dev servers |

## Runtime settings

| Variable | Default (absent only) | Accepted values |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Nonempty host without control characters |
| `PORT` | `5173` | Canonical decimal integer from `1` through `65535` |
| `NODE_ENV` | Set to `--mode` | Must not conflict with the command's mode (`development` or `production`) |

Invalid settings, conflicting `NODE_ENV`, or an occupied port stop startup with exit code `1` and a fixed message that never repeats input values.

## Notes

- Express may only be imported under `apps/frontend/server/`.
- `server/main.ts` and `server/config.ts` run directly in Node type-stripping mode (`.ts` import extensions, `erasableSyntaxOnly`, no path aliases).
- `server/app.ts` is bundled by Vite with the React Router server build.
- Missing `/assets/*` paths return a plain `404` (`text/plain`) in the built server (`frontend:start`).
- Malformed percent-encoded paths (and `/__manifest?paths=...` values) return a plain `400` (`text/plain`) before reaching React Router so they are never logged.
- In development mode (`frontend:dev`), Vite HMR shares the launcher's HTTP server instead of opening a second listener on port `24678`.
- Logs contain fixed text only in production — no access logs, request URLs, headers, or raw error details. (Routine 404 route errors are not logged; Vite dev diagnostics remain local to development.)
- See [`docs/Engineering/setup/frontend-scaffold.md`](../../docs/Engineering/setup/frontend-scaffold.md) for the setup record.
