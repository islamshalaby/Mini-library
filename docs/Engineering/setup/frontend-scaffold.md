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

## Language Routes — T013

Date: 2026-12-30. Task: [T013](../Tasks/frontend/T013-language-routes.md). Rules: [TDR-022](../../tdrs/022-frontend-foundation-setup.md#language-routes).

| Package | Version | Compatibility | Note |
| --- | --- | --- | --- |
| [`i18next`](https://www.npmjs.com/package/i18next) | `27.2.17` | Node `>=22`, TypeScript 5, 6 or 7 | Latest stable on 2026-12-30 |
| [`react-i18next`](https://www.npmjs.com/package/react-i18next) | `18.0.5` | Node `>=22`, React `>=18`, `i18next >=27.0.1` | Latest stable on 2026-12-30 |
| [`@playwright/test`](https://www.npmjs.com/package/@playwright/test) | `1.66.1` | Node `>=20` | Latest stable on 2026-12-30; development dependency |

- Browser: Chrome Headless Shell `161.0.8219.4` (Playwright build `1260`), installed with `pnpm --filter frontend exec playwright install --only-shell chromium`. The installer also removes browser builds in the shared Playwright cache that no installation uses any more.
- `apps/frontend/playwright.config.ts` starts the built server on `127.0.0.1:4319` and runs `test/browser/`. `frontend:test:e2e` builds, runs Vitest's HTTP tests and then these.
- A browser test fails on any console error it did not name. Tests that open a 404 page name the one message Chromium logs for it.
- Hydration is detected through React's element marker, which is an internal detail. Recheck `test/browser/fixtures.ts` on a React upgrade.
- React Router's server `useLocation` re-encodes the query (`%20` becomes `+`, `flag` becomes `flag=`), so the root loader passes the requested query to the language switch.
- Verification is the command list above, with `pnpm frontend:test:e2e` covering the browser tests.

## Design System — T014

Date: 2026-12-31. Task: [T014](../Tasks/frontend/T014-design-tokens-components.md). Rules: [TDR-022](../../tdrs/022-frontend-foundation-setup.md#components-and-design-review).

### Commands

Run from `apps/frontend` with Node `26.15.1` and pnpm `12.23.0`, after moving the stylesheet to `app/platform/theme/app.css`:

```bash
pnpm dlx shadcn@4.24.1 init -b base -p nova -t react-router --rtl --css-variables --no-monorepo -y
```

The command records `base-nova`, the neutral base color, CSS variables, right-to-left support and Lucide icons in [`components.json`](../../../apps/frontend/components.json). It needs a path alias in `tsconfig.json`, so `~/*` moved there from `tsconfig.vite.json`; `tsconfig.node.json` clears it, because Node cannot resolve aliases. Its aliases were then pointed at `~/shared`, its generated `app/components` and `app/lib` were deleted, and its stylesheet was replaced with the project tokens.

```bash
pnpm remove @fontsource-variable/geist shadcn tw-animate-css
pnpm add -E @base-ui/react@1.10.0 class-variance-authority@0.7.1 cn@0.5.2 lucide-react@1.97.0
pnpm dlx shadcn@4.24.1 add button input alert card table alert-dialog
```

`add` asks before overwriting a component that exists, even with `-y`; answer no to keep the project's version. The lockfile was then rebuilt from `main`, so that it gains these packages and their dependencies and changes nothing else.

`Field` was written here: the generated `field` brings a label and a separator component and links nothing.

### Packages added

Verified against the npm registry on 2026-12-31, under [TD-058](../../tdrs/019-dependency-version-policy.md). The generator, [`shadcn`](https://www.npmjs.com/package/shadcn) `4.24.1` (Node `>=20.18.1`), was the latest stable and is run with `dlx`, not installed.

| Package | Version | Compatibility | Purpose | Note |
| --- | --- | --- | --- | --- |
| [`@base-ui/react`](https://www.npmjs.com/package/@base-ui/react) | `1.10.0` | React 17–19; `date-fns` peers optional and not installed | Behavior of `Button`, `Input` and `AlertDialog` | Latest stable |
| [`class-variance-authority`](https://www.npmjs.com/package/class-variance-authority) | `0.7.1` | No peers | Button variants and sizes | Latest stable |
| [`cn`](https://www.npmjs.com/package/cn) | `0.5.2` | Node `>=22` | Merges class names; published by shadcn and imported by its generated components | Latest stable; no project helper is needed, so `app/shared/lib/` does not exist yet |
| [`lucide-react`](https://www.npmjs.com/package/lucide-react) | `1.97.0` | React 16.5–19 | Icons | Latest stable is `1.98.0`, published under an hour before setup and inside pnpm's `minimumReleaseAge`. Keeping that guard, as T012 did for `isbot`; upgrade in a routine update |

Removed from what `init` added: `@fontsource-variable/geist` (system fonts only), `tw-animate-css` (no animation is used) and `shadcn` (only its stylesheet of variants was imported, and these components do not use it).

### Notes

- Vitest empties CSS by default. The components project processes `app/platform/theme/` so that `theme.spec.ts` can compare the file with the values copied from the token document and scan authored sources for colors, dark mode, remote fonts, rounded corners and physical sides.
- No Base UI `DirectionProvider` was added: none of these six components moves with the arrow keys.
- Verification results are in the [task record](../Tasks/frontend/T014-design-tokens-components.md#implementation-record).

## Design Review — T015

Date: 2026-12-31. Task: [T015](../Tasks/frontend/T015-storybook-design-review.md). Rules: [TDR-022](../../tdrs/022-frontend-foundation-setup.md#components-and-design-review).

### Commands

```bash
pnpm --filter frontend add -D -E storybook@11.1.2 @storybook/react-vite@11.1.2
pnpm frontend:storybook        # http://127.0.0.1:6006
pnpm frontend:storybook:build  # apps/frontend/storybook-static/
```

`storybook init` was not used: it adds add-ons and example stories that the task excludes.

### Packages added

Verified against the npm registry on 2026-12-31, under [TD-058](../../tdrs/019-dependency-version-policy.md). Both are development dependencies.

| Package | Version | Compatibility | Purpose | Note |
| --- | --- | --- | --- | --- |
| [`storybook`](https://www.npmjs.com/package/storybook) | `11.1.2` | `@types/react` 18 or 19, Prettier 2 or 3 | Runs and builds the stories | Latest stable |
| [`@storybook/react-vite`](https://www.npmjs.com/package/@storybook/react-vite) | `11.1.2` | React 18–19, Vite 6–8, TypeScript 5–7 | React and Vite support for Storybook | Latest stable; its optional documentation generators are not installed |

`pnpm-workspace.yaml` is unchanged; `esbuild` install scripts stay disallowed.

### Settings

- [`.storybook/main.ts`](../../../apps/frontend/.storybook/main.ts) points at its own [`vite.config.ts`](../../../apps/frontend/.storybook/vite.config.ts) with Tailwind CSS and the `~/*` alias only. Telemetry, crash reports, "what's new" notices, the onboarding list and the controls, actions and interactions panels are off; both commands also pass `--disable-telemetry`.
- The language toolbar sets `lang` and `dir` on the preview's `<html>`, from the application's language list.
- Tailwind CSS scans every file of the project for class names. The application therefore loads [`application.css`](../../../apps/frontend/app/platform/theme/application.css), which imports the theme and excludes stories, component specs, `design-review/` and `test/`. Storybook loads `app.css` itself, because a later `@source` does not bring back an excluded path.
- `.storybook/storybook.lock` is written by the Storybook commands, which ask for it to be committed.
- `tsconfig.vite.json` now covers `.storybook/` and `design-review/`; the new `tsconfig.browser.json` covers the story checks, which need DOM types.

### Verification

`pnpm frontend:test:e2e` now builds the stories too. It also runs [`design-review-build.e2e-spec.ts`](../../../apps/frontend/test/design-review-build.e2e-spec.ts), which checks that the application build holds nothing from the review, and the checks in `test/browser/stories/`, served by `vite preview` on port `4320`.

- 200% page zoom is emulated by a 640×360 viewport, half of 1280×720. Text enlargement is checked separately with a 200% root font size.
- Forced colors and reduced motion are emulated by the browser; no real high-contrast system was used.
- Screen reader announcements are not checked by any of these.

## Application Shell and Error Pages — T016

Date: 2026-12-31. Task: [T016](../Tasks/frontend/T016-application-shell-error-pages.md). Rules: [TDR-022](../../tdrs/022-frontend-foundation-setup.md#provisional-copy).

No package, setting or runtime version changed.

### Where things are

| Path under `apps/frontend/` | Holds |
| --- | --- |
| `app/routes/frame.tsx` | Skip link, header and the one main region |
| `app/routes/language-layout.tsx` | Puts the frame around every page; a layout outside the `:lang` route |
| `app/routes/page-boundary.tsx` | The `:lang` route, and the `*` route for what it cannot match: answers `404` for an unknown language prefix and explains a missing or failed page inside the frame, in a `Card` |
| `app/routes/refuse-submission.ts` | The `action` of a page without a form |
| `app/root.tsx` | The document, the translations, and the page shown when the frame or the translations fail |
| `app/entry.server.tsx` | A failure before the response starts now draws the error page, for robots too |
| `server/main.ts` | Answers what React Router cannot draw: unknown methods and addresses with a line break |
| `test/routes/`, `test/build-test-routes.ts`, `test/test-routes-server.ts` | Pages that fail on purpose, in a second build |

### Failing test pages

`node test/build-test-routes.ts` sets `FRONTEND_TEST_ROUTES=1` for one build. `routes.ts` then adds `test/routes/failure.tsx`, and `react-router.config.ts` writes to `build-test/`. The variable is read while building only; the running server has no new setting. `test/shell-pages.e2e-spec.ts` checks that `build/` holds none of it. `build-test/` is ignored by Git, lint and format.

### Error behavior

| When the failure happens | Status | What the visitor gets | Server log |
| --- | --- | --- | --- |
| Before the response starts | `404` or `500` | The localized page inside the frame | Nothing for `404`; `Frontend request error.` for `500` |
| After the response started | Stays `200` | The browser draws the error content inside the frame; without JavaScript the loading state stays | `Frontend rendering error.` |
| In the frame or the translations | `500` | A small localized page without them | `Frontend request error.` |

No page takes a submission yet. A `POST`, `PUT`, `PATCH` or `DELETE` to a page or to its data address answers `405`, through the `action` that each page route exports; `/` answers `405` as JSON. Left to itself, React Router puts a message repeating the address into the page's data.

React Router also explains in its own words what it cannot match, so these are settled before it (owner answer, 2026-12-31 conversation):

- An address such as `//en/books` matches no language (`//` alone is `/`, and redirects to `/ar`). A second `*` route in `routes.ts` shows it as a missing Arabic page inside the frame.
- An address with an encoded line break matches no route at all. The server answers `302` to the same address without it, with one leading slash so that it cannot name another site. A submission is redirected the same way, and a browser then asks for the address with `GET`.
- A method other than `GET`, `HEAD`, `POST`, `PUT`, `PATCH` and `DELETE` gets a plain `405`.

React Router treats a request whose user agent is a robot, Node's own `fetch` included, by waiting for the whole page. Checks of the streamed case therefore send a browser user agent.

### Verification

`pnpm frontend:test:e2e` now builds `build-test/` too and serves it on a free port for the HTTP checks and on port `4321` for the browser checks in `test/browser/shell.spec.ts`. Screen reader announcements are not checked.

## Response Security — T017

Date: 2026-12-31. Task: [T017](../Tasks/frontend/T017-response-security.md). Rules: [TDR-022](../../tdrs/022-frontend-foundation-setup.md#response-security--td-075), which holds the header values and the policy.

No package, setting or runtime version changed.

### Where things are

| Path under `apps/frontend/` | Holds |
| --- | --- |
| `server/security-headers.ts` | Every header and the policy. The first middleware of `server/main.ts`, so refusals and errors carry them too |
| `app/platform/security/nonce.ts` | The React Router context that carries the nonce to the page renderer |
| `server/app.ts` | Puts `res.locals.cspNonce` into that context |
| `app/entry.server.tsx` | Gives the nonce to `ServerRouter`, to the React renderer for scripts and styles, and to Base UI's `CSPProvider` |
| `app/entry.client.tsx` | New. React Router's default entry with a `CSPProvider`, which reads the nonce from the page's scripts |
| `test/routes/policy.tsx` | A page with the dialog, in `build-test/` only |

### Behavior

- A response gets the headers of an HTML document when its `Content-Type` is `text/html` at the moment it is written. This covers every page, `HEAD`, error pages and the static middleware's directory redirect (`/assets` to `/assets/`), whose own policy is replaced.
- The nonce is 16 random bytes, new for each request; only HTML responses name it.
- The built server sends the policy. The development server sends the other headers, and its pages carry no nonce.
- `HEAD` of a page now names `Content-Type: text/html`, as `GET` does.

### Limits for later work

- A `style` attribute in server-rendered HTML is blocked. Base UI's `ScrollArea` renders such attributes on the server; using it in server-rendered markup needs the owner first, or a change that draws it in the browser only.
- React gives a `<style>` element only the nonce named for styles; `renderToPipeableStream` therefore receives `{ script, style }`.
- Tests that wait in the page must pass a function to Playwright's `waitForFunction`; a string needs `eval`, which the policy forbids.
- Node answers a request it cannot read (`400`, `431`), one that takes too long to arrive (`408`) or an unsupported `Expect` header (`417`) before the application sees it. Those empty responses carry none of the headers, which the owner accepted (2026-12-31 conversation).
- Zod tries `new Function` unless its `jitless` setting is on, and the policy reports that attempt as a violation. Only `server/config.ts` imports Zod today; set it before a schema reaches the browser.
- `img-src` and `font-src` allow only this server, so `data:` is blocked. Vite inlines an imported file under 4 KB as `data:` in the built application; no file is imported that way today.
- No violation reporting address is configured.

### Verification

`test/security-headers.e2e-spec.ts` checks each kind of response of the built server, `server/main.spec.ts` the modes and the unexpected server error, and `test/browser/response-security.spec.ts` the pages, the injected script and the dialog in Chromium. The development server's headers are in `test/server.e2e-spec.ts`. Its reload after an edit was checked once with a temporary browser script, not by a retained test.
