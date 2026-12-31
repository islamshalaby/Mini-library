# Mini-library Frontend

Server-rendered React Router 8 application with its own Express launcher (`server/main.ts`).

Requires Node `26.15.1` (`nvm use`) and `pnpm 12.23.0`. Install dependencies from the repository root with `pnpm install --frozen-lockfile`.

Browser tests also need the Chromium build that matches the pinned Playwright, once per machine and after each Playwright upgrade:

```bash
pnpm --filter frontend exec playwright install --only-shell chromium
```

## Commands (run from repository root)

| Command | What it does |
| --- | --- |
| `pnpm frontend:dev` | Start development server (`NODE_ENV=development` via `--mode development`, Vite middleware) |
| `pnpm frontend:build` | Build client and SSR bundles into `apps/frontend/build/` |
| `pnpm frontend:start` | Start the built server (`node server/main.ts --mode production`) |
| `pnpm frontend:typecheck` | Run `react-router typegen` and `tsc -b` across Node, Vite, and test files |
| `pnpm frontend:test` | Run Vitest unit/component tests (`jsdom` for `app/`, `node` for `server/`) |
| `pnpm frontend:test:e2e` | Build, then run the HTTP E2E tests against the real built and dev servers, then the Playwright browser tests against the built server (port `4319` must be free) |

## Runtime settings

| Variable | Default (absent only) | Accepted values |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Nonempty host without control characters |
| `PORT` | `5173` | Canonical decimal integer from `1` through `65535` |
| `NODE_ENV` | Set to `--mode` | Must not conflict with the command's mode (`development` or `production`) |

Invalid settings, conflicting `NODE_ENV`, or an occupied port stop startup with exit code `1` and a fixed message that never repeats input values.

## Languages

| Address | Response |
| --- | --- |
| `/` | `302` to `/ar`; the browser language is not consulted and a query is not carried over |
| `/ar`, `/en` and pages under them | That language, with `lang` and `dir` set in the first HTML |
| Unknown page under `/ar` or `/en` | `404` page in that language |
| Any other page address, such as `/fr` or `/AR` | `404` page in Arabic |

- Interface text lives in `app/platform/i18n/locales/`. `en.ts` defines the keys; a missing key fails type checking, and missing or empty text fails `frontend:test`.
- Each render creates its own i18next instance from the address. Do not add `initReactI18next`: it registers one default instance for the whole process.
- The language switch is a normal link that keeps the path and the exact query. The query comes from the root loader, because React Router re-encodes it on the server.

## Design system

- Tokens and global styles: `app/platform/theme/app.css`. Components take every color and size from there.
- Components: `app/shared/ui/`. The [component catalog](../../docs/Engineering/design-system/003-components.md#implemented--t014) lists what exists.
- A new shadcn/ui component is added from `apps/frontend` with `pnpm dlx shadcn@4.24.1 add <name>`. Review the source and any new package, and answer no if it asks to overwrite an existing component.

## Notes

- Express may only be imported under `apps/frontend/server/`.
- `server/main.ts` and `server/config.ts` run directly in Node type-stripping mode (`.ts` import extensions, `erasableSyntaxOnly`, no path aliases).
- `server/app.ts` is bundled by Vite with the React Router server build.
- Missing `/assets/*` paths return a plain `404` (`text/plain`) in the built server (`frontend:start`).
- Malformed percent-encoded paths (and `/__manifest?paths=...` values) return a plain `400` (`text/plain`) before reaching React Router so they are never logged.
- In development mode (`frontend:dev`), Vite HMR shares the launcher's HTTP server instead of opening a second listener on port `24678`.
- Logs contain fixed text only in production — no access logs, request URLs, headers, or raw error details. (Routine 404 route errors are not logged; Vite dev diagnostics remain local to development.)
- See [`docs/Engineering/setup/frontend-scaffold.md`](../../docs/Engineering/setup/frontend-scaffold.md) for the setup record.
