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
| `pnpm frontend:storybook` | Start Storybook on `http://127.0.0.1:6006` to look at the components, in Arabic or English |
| `pnpm frontend:storybook:build` | Build the stories into `apps/frontend/storybook-static/` |
| `pnpm frontend:test:e2e` | Build the application, the second build with the test-only pages and the stories, then run the HTTP E2E tests against the real built and dev servers, then the Playwright browser tests against the built servers and stories (ports `4319`, `4320` and `4321` must be free) |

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
| Any other page address, such as `/fr`, `/AR` or `//en/books` | `404` page in Arabic |
| An address with an encoded line break, such as `/en/a%0Ab` | `302` to the address without it, which is then found or missing |
| `OPTIONS`, `PROPFIND` and other unknown methods | Plain `405` with `Allow: GET, HEAD` |

- Interface text lives in `app/platform/i18n/locales/`. `en.ts` defines the keys; a missing key fails type checking, and missing or empty text fails `frontend:test`.
- Each render creates its own i18next instance from the address. Do not add `initReactI18next`: it registers one default instance for the whole process.
- The language switch is a normal link that keeps the path and the exact query. The query comes from the root loader, because React Router re-encodes it on the server.

## Page frame and error pages

- Every page sits in one frame (`app/routes/frame.tsx`): the skip link, the header and the one `<main>`. A new page is a route under `routes/page-boundary.tsx`; it renders its content only, starting with one `<h1>`, and exports `meta` with a title and a description in its language.
- A page without a form exports `refuseSubmission` as its `action`, so that a `POST` or similar gets a plain `405`. Without it, React Router writes a message repeating the address into the page's data.
- A missing page or a failed one is explained inside the frame by `page-boundary.tsx`. Nothing of what was thrown is shown.
- If the frame or the translations fail, `app/root.tsx` draws a small page without them, from fixed text.
- A part that fails after the page started to arrive keeps status `200`; the browser then replaces it with the error content. Robots get the whole page at once, so for them the same failure is a `500` error page.
- The pages that fail on purpose are in `test/routes/`, with the dialog page of the policy checks. They are built only by `node test/build-test-routes.ts`, into `build-test/`, and `test/test-routes-server.ts` serves them.

## Response security

- `server/security-headers.ts` sets every header of TD-075; [TDR-022](../../docs/tdrs/022-frontend-foundation-setup.md#response-security--td-075) holds the values. Loosening the policy needs the owner first.
- The built server sends the Content-Security-Policy; the development server does not, so **check a new component in the built application** (`pnpm frontend:build`, then `pnpm frontend:start`) with the browser console open.
- Style with classes. A `style` attribute in server-rendered HTML is blocked, and so is anything loaded from another site.
- Images and fonts must be files from this server. `data:` is blocked, and Vite turns an imported file under 4 KB into `data:`; put such a file in `public/`, or import it with `?no-inline`.
- An inline `<script>` or `<style>` needs the nonce. React Router's `Scripts`, `Links` and `ScrollRestoration` and Base UI's components already get it.

## Design system

- Tokens and global styles: `app/platform/theme/app.css`. Components take every color and size from there. The application loads it through `application.css`, which keeps the class names of stories, examples and tests out of the production stylesheet.
- Stories sit beside each component; example compositions with synthetic data are in `design-review/`, which the application never imports.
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
