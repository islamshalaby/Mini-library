# Frontend Scaffold Setup — T012

Date: 2026-12-30

Governing decisions: [TDR-022](../../tdrs/022-frontend-foundation-setup.md) (TD-074), [TD-058](../../tdrs/019-dependency-version-policy.md#approved-frontend-exception), [TD-064/TD-065](../../tdrs/005-clean-architecture-and-code-standards.md#frontend-coverage).

## Generation Command

Run with the pinned Node runtime (`nvm use` → Node `26.15.1`, pnpm `12.23.0`):

```bash
npx --yes create-react-router@8.5.5 apps/frontend \
  --template remix-run/react-router-templates/node-custom-server \
  --no-install --no-git-init --no-agent-skills \
  --yes --react-router-version 8.5.5 --no-color --no-motion
```

Removed template leftovers outside T012 scope:

- `apps/frontend/Dockerfile` (ran npm; deployment images are deferred)
- `apps/frontend/.dockerignore`
- `apps/frontend/.gitignore` (its two output entries were anchored to `/apps/frontend/.react-router/` and `/apps/frontend/build/` in the root `.gitignore`)
- `apps/frontend/app/welcome/` and `apps/frontend/app/context.ts` (demo content)
- `apps/frontend/server.js` (replaced by `apps/frontend/server/main.ts`)
- `cross-env` (replaced by explicit `--mode` handling in `server/main.ts`)
- `morgan` and `@types/morgan` (no access log yet; TD-074 forbids request URLs in frontend logs)

## Pinned Versions

All dependencies live in the single root `pnpm-lock.yaml` with exact versions in [`apps/frontend/package.json`](../../../apps/frontend/package.json) and root [`package.json`](../../../package.json):

| Package | Version | Note |
| --- | --- | --- |
| `react-router`, `@react-router/{dev,express,node}` | `8.5.5` | Latest stable on 2026-12-30 |
| `react`, `react-dom` | `19.3.1` | Latest stable on 2026-12-30 |
| `vite` | `8.4.6` | Latest stable on 2026-12-30 |
| `tailwindcss`, `@tailwindcss/vite` | `4.3.5` | Latest stable on 2026-12-30 |
| `express` | `5.3.0` | Latest stable on 2026-12-30 |
| `compression` | `1.8.2` | Latest stable on 2026-12-30 |
| `isbot` | `5.2.10` | `5.2.11` (published 2026-12-29T19:08:00Z) tripped pnpm's `minimumReleaseAge` policy; `5.2.10` avoids mutating `pnpm-workspace.yaml`. Upgrade to `5.2.11+` in a routine update once its release age clears the policy. |
| `zod` | `4.6.7` | Matches backend |
| `typescript` | `6.0.3` | TD-058 exception: `typescript-eslint` requires `>=4.8.4 <6.1.0` (latest TS was `7.1.2`) |
| `vitest` | `5.1.2` | Matches backend |
| `@testing-library/react` | `16.3.3` | Latest stable on 2026-12-30 |
| `@testing-library/jest-dom` | `8.0.0` | Supports Vitest 5 via `./vitest` export |
| `@testing-library/user-event` | `14.6.15` | Latest stable on 2026-12-30 |
| `jsdom` | `31.3.0` | Latest stable on 2026-12-30 |
| `eslint-plugin-react-hooks` | `7.1.1` | Root devDependency, scoped to `apps/frontend/**/*.{ts,tsx}` |

## Two-Part Server & TypeScript Projects

| Project | Files | Runtime | Compiler rules |
| --- | --- | --- | --- |
| `tsconfig.node.json` | `server/main.ts`, `server/config.ts`, `react-router.config.ts`, Vite/Vitest configs, `server/**/*.spec.ts`, `test/**/*.ts` (excluding `test/setup.ts`) | Node `26.15.1` type-stripping | `allowImportingTsExtensions: true`, `erasableSyntaxOnly: true`, no path aliases |
| `tsconfig.vite.json` | `.react-router/types/**/*`, `app/**/*`, `server/app.ts`, `test/setup.ts` | Vite SSR/client build | `~/*` path alias, `react-jsx`, excludes `server/main.ts`, `server/config.ts`, `server/**/*.spec.ts` |

## Runtime Settings and Startup Rules

Validated in `apps/frontend/server/config.ts` with Zod before `process.env.NODE_ENV` is assigned and before Vite or the built bundle is imported:

| Setting | Default (when absent) | Rule |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Nonempty string without control characters; bind must succeed |
| `PORT` | `5173` | Canonical decimal `^[1-9][0-9]*$` from `1` through `65535` |
| `NODE_ENV` | Set to launcher `--mode` | Explicit value conflicting with `--mode` (including `test` or `""`) exits `1` |

- `frontend:dev` runs `node --conditions development server/main.ts --mode development`.
- `frontend:start` runs `node server/main.ts --mode production`.
- Invalid settings, invalid mode arguments, or occupied ports exit with code `1` and fixed messages naming the setting without echoing raw values.
- Both `server/main.ts` and `server/app.ts` disable `x-powered-by`.
- Missing files under `/assets` return plain `404` (`text/plain`) in the built server (`frontend:start`) and never invoke page rendering.
- Malformed percent-encoded paths and `/__manifest?paths=...` values return plain `400` (`text/plain`) before reaching React Router, preventing `decodePath` from logging request paths via `console.warn`.
- In development mode (`frontend:dev`), Vite attaches HMR WebSocket upgrades to the launcher's HTTP server (`server: { middlewareMode: true, ws: { server } }`) instead of opening a second listener on port `24678` across all interfaces. Shutdown closes Vite before closing the HTTP server.
- Request errors (`entry.server.tsx` `handleError`, skipping routine 404 route errors and aborted requests), streaming render errors (`entry.server.tsx` `onError` after shell flush), and Express errors (4-arg middleware, destroying the response if headers were already sent) log fixed text only and never expose raw errors, stacks, request URLs, or headers. In production React (`NODE_ENV=production`), streaming error boundaries emit `$RX("B:0")` without message or stack (verified via Node probe; under Vitest's `NODE_ENV=test` React development build, React itself embeds `$RX` debug text).

## Verification Commands

Run from the repository root with `nvm use`:

```bash
pnpm lint
pnpm format:check
pnpm frontend:typecheck
pnpm frontend:build
pnpm frontend:test
pnpm frontend:test:e2e
pnpm --filter backend exec vitest run --config vitest.config.e2e.ts test/lint-rules.e2e-spec.ts
```
