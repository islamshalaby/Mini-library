# Backend scaffold setup — T001

Verified: **2026-11-30** (Africa/Cairo). Scope: one officially generated, strict TypeScript, Express/ESM Nest application in [apps/backend](../../../apps/backend/package.json), in a plain pnpm workspace. No Nest monorepo mode, Nx, Turborepo, frontend, contracts package or database.

## Prerequisites and versions

Use nvm-managed Node **26.15.1** (`nvm use` reads [.nvmrc](../../../.nvmrc)) and pnpm **12.23.0**. The pin was upgraded from 26.13.1 on 2026-12-29; see [Node runtime upgrade](#node-runtime-upgrade--t011). The [root manifest](../../../package.json) pins `engines.node` and `packageManager`; all direct application dependencies are exact in the [application manifest](../../../apps/backend/package.json). There is one [root lockfile](../../../pnpm-lock.yaml), including pnpm 12's `packageManagerDependencies` entry. Before scaffolding, with owner approval on 2026-11-30, Node 26.13.1 was installed user-level through nvm (`nvm install 26.13.1`) and pnpm 12.23.0 was installed globally inside that Node only (`npm i -g pnpm@12.23.0`). The nvm default (Node 20) was left unchanged, and the scaffold work made no further host changes.

The table records official registry `latest` metadata fetched on 2026-11-30, except the explicitly approved TypeScript exception. Node release metadata and the official support schedule were also fetched. Registry sources expose the engines and peers reviewed before installation.

| Package/tool | Latest stable | Selected | Official source / compatibility |
| --- | --- | --- | --- |
| Node.js | 26.13.1 | 26.13.1 | [Release metadata](https://nodejs.org/dist/index.json), [support schedule](https://raw.githubusercontent.com/nodejs/Release/main/schedule.json): Lithium, Active LTS, security release; 27 entries are Alpha |
| pnpm | 12.23.0 | 12.23.0 | [Registry](https://registry.npmjs.org/pnpm/latest): Node >=18 |
| @nestjs/cli | 12.0.15 | 12.0.15 | [Registry](https://registry.npmjs.org/@nestjs/cli/latest): Node >=20.11; TypeScript ~6.0.2; optional bundler/SWC peers |
| @nestjs/schematics | 12.0.17 | 12.0.17 | [Registry](https://registry.npmjs.org/@nestjs/schematics/latest): Node ^22.22.3 or ^24.15.0 or >=26; TS ^6.0.0; Prettier peer optional and not selected |
| @nestjs/common | 12.6.3 | 12.6.3 | [Registry](https://registry.npmjs.org/@nestjs/common/latest): rxjs ^7.1.0; reflect-metadata ^0.1.12 or ^0.2.0; validation peers optional |
| @nestjs/core | 12.6.3 | 12.6.3 | [Registry](https://registry.npmjs.org/@nestjs/core/latest): Node >=20; common ^12; rxjs ^7.1; reflect-metadata ^0.1.12 or ^0.2.0 |
| @nestjs/platform-express | 12.6.3 | 12.6.3 | [Registry](https://registry.npmjs.org/@nestjs/platform-express/latest): common/core ^12, rxjs ^7.1; Express adapter retained |
| @nestjs/testing | 12.6.3 | 12.6.3 | [Registry](https://registry.npmjs.org/@nestjs/testing/latest): common/core ^12; optional platform-express ^12 is satisfied |
| TypeScript | 7.0.2 | 6.0.3 | [Latest](https://registry.npmjs.org/typescript/latest), [selected](https://registry.npmjs.org/typescript/6.0.3): Node >=14.17 for selected; exception below |
| Vitest | 5.1.2 | 5.1.2 | [Registry](https://registry.npmjs.org/vitest/latest): Node ^22.12 or ^24 or >=26; required Vite ^6.4 or ^7 or ^8; optional Node types ^22 or >=24 satisfied |
| Vite | 8.4.0 | 8.4.0 | [Registry](https://registry.npmjs.org/vite/latest): Node ^20.19 or >=22.12; optional Node types ^20.19 or >=22.12 satisfied |
| Supertest | 7.3.2 | 7.3.2 | [Registry](https://registry.npmjs.org/supertest/latest): Node >=14.18 |
| reflect-metadata | 0.2.2 | 0.2.2 | [Registry](https://registry.npmjs.org/reflect-metadata/latest): satisfies Nest metadata peer |
| rxjs | 7.8.2 | 7.8.2 | [Registry](https://registry.npmjs.org/rxjs/latest): satisfies Nest ^7.1 |
| @types/node | 26.6.11 | 26.6.11 | [Registry](https://registry.npmjs.org/@types/node/latest): satisfies Vitest/Vite peers |
| @types/express | 5.0.6 | 5.0.6 | [Registry](https://registry.npmjs.org/@types/express/latest): Express 5 typing |
| @types/supertest | 7.2.1 | 7.2.1 | [Registry](https://registry.npmjs.org/@types/supertest/latest): Supertest 7 typing |
| @swc/core | 1.16.22 | 1.16.22 | [Registry](https://registry.npmjs.org/@swc/core/latest): Node >=10; satisfies CLI's optional ^1.15.18 peer and unplugin-swc's ^1.2.108 peer; optional helpers not needed |
| unplugin-swc | 2.0.0 | 2.0.0 | [Registry](https://registry.npmjs.org/unplugin-swc/latest): Node ^20.19.0 or >=22.12.0; @swc/core ^1.2.108; all satisfied |
| @nestjs/config (T002, verified 2026-12-01) | 12.1.1 | 12.1.1 | [Registry](https://registry.npmjs.org/@nestjs/config/latest): common ^11.0.0 or ^12.0.0, rxjs ^7.1.0; no engines declared; satisfied by Nest 12.6.3/rxjs 7.8.2 |
| Zod (T002, verified 2026-12-01) | 4.6.7 | 4.6.7 | [Registry](https://registry.npmjs.org/zod/latest): no engines or peers declared; actual build/type/test compatibility verified below |

No additional engine/peer incompatibility was found. Optional peers for unselected features (websockets, microservices, browser environments, coverage, styles and bundlers) were not added. No force or compatibility bypass was used.

## TDR-019 exception

| Package | Latest | Selected | Conflict | Alternative | Upgrade path |
| --- | --- | --- | --- | --- | --- |
| TypeScript | 7.0.2 | 6.0.3 | @nestjs/cli 12.0.15 depends on ~6.0.2; @nestjs/schematics 12.0.17 requires ^6.0.0 | Defer setup until Nest supports TS 7; do not force peers or change the approved framework | Move to TS 7 once Nest CLI and schematics support it; reverify engines/peers, regenerate lockfile and rerun all checks |

Owner approved this exception on 2026-11-30. See [TDR-019](../../tdrs/019-dependency-version-policy.md#approved-setup-exception). This is the only release exception.

## Official generation and review

Pinned CLI help was executed successfully before generation:

```bash
pnpm dlx @nestjs/cli@12.0.15 new --help
```

Exact generator command (executed from the repository root):

```bash
pnpm dlx @nestjs/cli@12.0.15 new backend --directory apps/backend --language TypeScript --type esm --package-manager pnpm --strict --skip-git --skip-install --no-observe --skip-skills --no-interactive
```

The target did not exist. Version-specific help confirmed each flag. `--type esm` selected Vitest; tests were retained (no `--skip-tests`). `--format` was omitted. Monitoring, automatic skills, nested Git and automatic installation were disabled explicitly. The generator exited 0 and generated the standard controller/service/module/bootstrap and unit/E2E tests. Relative imports retain `.js` suffixes for NodeNext/ESM.

Output review and pruning:

- Removed newly generated `.oxlintrc.json` and `.prettierrc`; Oxlint/oxlint-tsgolint and Prettier are not approved. No ESLint configuration was generated.
- Despite `--skip-skills`, the generator created application-local `AGENTS.md`. Removed only that newly generated file: it contained generic instructions and unsolicited Observe guidance. Root instructions and existing skills/agent metadata were not modified.
- Removed generated deployment dependency `@nestjs/mau` and deployment script, plus unused coverage dependency `@vitest/coverage-v8`, `source-map-support`, lint/format/debug/coverage/watch-test script extras. Replaced the generated README's advertising and obsolete commands with the scoped [application guide](../../../apps/backend/README.md).
- No Jest setup, nested Git or second lockfile was generated. The lead's existing root pnpm lockfile was retained and extended by workspace installation.
- Kept the Express adapter and correct generated runtime behavior. Added brief method/bootstrap JSDoc; restored full strict property initialization by removing the generator's `false` override.

## Compiler and test integration

TypeScript 6.0.3 is Nest CLI's build compiler and the independent `tsc --noEmit` strict checker. The [TypeScript configuration](../../../apps/backend/tsconfig.json) enables legacy decorators and emitted metadata with NodeNext module resolution; [build configuration](../../../apps/backend/tsconfig.build.json) limits compilation to application source. The built entrypoint is **`apps/backend/dist/main.js`**. The [root ignore file](../../../.gitignore) appends `*.tsbuildinfo` to exclude generated incremental compiler state. The reviewed unignored `apps/backend/tsconfig.build.tsbuildinfo` was deleted before revalidation; builds may recreate it, now ignored. Two consecutive builds were run and each retained the compiled entrypoint.

[Nest's SWC/Vitest guidance](https://docs.nestjs.com/recipes/swc#vitest) documents `unplugin-swc` for test transformation using `@swc/core`. [The shared test configuration](../../../apps/backend/vitest.compiler.ts) uses `import swc from 'unplugin-swc'` and `swc.vite(...)`, explicitly enabling TypeScript parsing, legacy decorators, decorator metadata, ES2023 and ES module output (`module.type: 'es6'`). This preserves the metadata Nest constructor injection needs under ESM without a hand-written transformer. Vite hosts the documented plugin and Vitest runs the assertions; TypeScript still performs typechecking separately because SWC does not.

unplugin-swc 2.0.0, @swc/core 1.16.22, Vite 8.4.0 and Vitest 5.1.2 engines/peers were reverified against registry metadata during review correction. Node 26.13.1 satisfies all four engine constraints, SWC satisfies the plugin's ^1.2.108 peer, and Vite satisfies Vitest's ^8.0.0 peer. The shared helper avoids duplicated compiler settings and keeps suite discovery separate. [Test setup](../../../apps/backend/test/setup.ts) loads `reflect-metadata` before decorated modules.

TD-048's named-reference rule governs Nest module `imports` arrays and registration definitions, not ES default imports. The earlier custom transformer and its rationale were incorrect and have been replaced with the documented integration.

pnpm 12 initially rejected SWC's unapproved postinstall with `ERR_PNPM_IGNORED_BUILDS`. The [workspace definition](../../../pnpm-workspace.yaml) now allows **only `@swc/core`** in `allowBuilds`; subsequent installation executed its postinstall successfully. This is a narrow compiler build approval, not an engine/peer override.

[Unit discovery](../../../apps/backend/vitest.config.ts) includes only `src/**/*.spec.ts`. [HTTP discovery](../../../apps/backend/vitest.config.e2e.ts) includes only `test/**/*.e2e-spec.ts`. Both fail if no tests are found; the suites do not overlap. The retained unit test compiles a controller/service testing module. The [HTTP test](../../../apps/backend/test/app.e2e-spec.ts) uses `Test.createTestingModule({ imports: [AppModule] })`, `createNestApplication()`, real injection and Supertest's named `agent` export to assert GET `/` status 200 and `Hello World!`; it closes the application afterward. No new endpoints were added.

## Commands

Run installation **from the repository root**:

```bash
pnpm install --frozen-lockfile
```

The following exact script names are present in both manifests; root scripts forward to the backend package. From `apps/backend/`, invoke the same `pnpm backend:...` names directly.

| Root / app command | Root forwarding script | Application script |
| --- | --- | --- |
| `pnpm backend:dev` | `pnpm --filter backend backend:dev` | `nest start --watch` |
| `pnpm backend:build` | `pnpm --filter backend backend:build` | `nest build` |
| `pnpm backend:start` | `pnpm --filter backend backend:start` | `node dist/main.js` |
| `pnpm backend:typecheck` | `pnpm --filter backend backend:typecheck` | `tsc --noEmit` |
| `pnpm backend:test` | `pnpm --filter backend backend:test` | `vitest run --config vitest.config.ts` |
| `pnpm backend:test:e2e` (builds first, then integration/HTTP/built startup) | `pnpm --filter backend backend:test:e2e` | `pnpm backend:build && vitest run --config vitest.config.e2e.ts` |

Build before compiled start. The E2E script builds automatically before testing (including built-process startup), so stale dist artifacts cannot satisfy the suite. Development startup compiles in watch mode. T001 originally retained the generated raw port read; T002 replaces it with the validated provider and explicit host binding described below. No `.env`, frontend, contracts or database is required.

### Sandbox execution note (not a project prerequisite)

In this delegated execution environment, every shell command used this approved prefix after the initial external dlx-cache denial:

```bash
export PATH=$HOME/.nvm/versions/node/v26.13.1/bin:$PATH; T=/tmp/minilib-pnpm; mkdir -p $T/run; export XDG_RUNTIME_DIR=$T/run XDG_CACHE_HOME=$T/cache XDG_DATA_HOME=$T/data XDG_STATE_HOME=$T/state;
```

The temporary runtime/cache directories must be recreated each call because `/tmp` does not persist between calls. This redirects pnpm's otherwise read-only external cache and runtime lock. The content-addressable store resolves inside `node_modules/.pnpm-store`, already ignored by the existing `node_modules/` rule; no store setting or host permission/runtime change was necessary. Normal developer environments do not need this sandbox prefix.

## Actual validation

All commands below ran from the repository root with the sandbox prefix above on 2026-11-30. These are executed results, not planned checks. After lead review correction, installation, frozen installation, typecheck, two consecutive builds, both test suites, compiled startup/curl and development startup/curl were rerun against the documented unplugin-swc integration; the results below include that corrected state. Generator commands were not repeated.

| Command/check | Actual result |
| --- | --- |
| `pnpm dlx @nestjs/cli@12.0.15 new --help` | Exit 0 with approved prefix; version-specific options inspected |
| Exact generator command above | Exit 0; generated standard Express/ESM/Vitest application |
| `pnpm install` | Historical initial exit 1 for SWC build approval; subsequent exit 0 after the narrow `allowBuilds` entry. Review correction install exited 0 and added unplugin-swc 2.0.0 to the single lockfile |
| `pnpm install --frozen-lockfile` | Exit 0; lockfile up to date, resolution skipped; supply-chain policy check passed |
| `pnpm backend:typecheck` | Exit 0 |
| `pnpm backend:build` (twice consecutively) | Both exit 0; `test -f apps/backend/dist/main.js` passed after each |
| `git check-ignore -v apps/backend/tsconfig.build.tsbuildinfo` | Exit 0; root `.gitignore` line 9 matches `*.tsbuildinfo`; reviewed artifact was deleted before rebuilding, regenerated output remains ignored |
| `pnpm backend:test` | Exit 0; 1 unit file / 1 test passed |
| `pnpm backend:test:e2e` | Exit 0; 1 HTTP file / 1 test passed, real AppModule boot and constructor injection |
| Background `pnpm backend:dev`, `curl -s http://127.0.0.1:3000/` | Watch compile: 0 errors; response exactly `Hello World!` |
| Background `pnpm backend:start`, `curl -s http://127.0.0.1:3000/` | Executed `node dist/main.js`; response exactly `Hello World!` |
| Shutdown | Startup harness sent SIGTERM to each spawned process group and waited; confirmed port 3000 closed after each mode; harness exit 0 |
| `git diff --check` | Exit 0 |
| `pnpm list -r --depth 0` | Exit 0; installed direct versions match the table |
| Repository/source audit | Exit 0; one root lockfile, no nested `.git`, exact direct pins, all source/test/config TypeScript files below 500 lines (maximum 29), no frontend/packages directories |

The startup harness launched each pnpm command as its own process group, checked the port was initially free, used bounded curl connection retries during startup, asserted the exact starter response, then ran the plain curl command above. It stopped only its own process groups and verified listener closure. No database readiness or deployment assertion is implied.

TD-061 bounded generation/minimum test enablement was declared before use. Correct generated starter behavior began Green; no manufactured Red or new runtime behavior was introduced. The bounded case exited with build, dev/compiled startup, real DI and HTTP evidence. T002 and all later integrations are separate. **This is not deployment readiness.** Task lifecycle status and independent-review results are recorded in [T001](../Tasks/backend/T001-backend-workspace-scaffold.md#implementation-record), not in this setup record.

## Runtime configuration — T002

Added on 2026-12-01 using the existing Node/pnpm/Nest/TypeScript pins. Registry verification commands were `pnpm view @nestjs/config@latest version peerDependencies engines dependencies --json` and `pnpm view zod@latest version peerDependencies engines --json`. They confirmed 12.1.1 and 4.6.7; the added version rows above record compatibility. Installation used `pnpm --filter backend add --save-exact @nestjs/config@12.1.1 zod@4.6.7`, updating only these direct dependencies and their transitive additions in the single root lockfile. No forcing, downgrades, host changes or unrelated upgrades.

After inspecting `pnpm --filter backend exec nest g --help`, the exact module generator command from the repository root was:

```bash
pnpm --filter backend exec nest g module platform/config --skip-import --no-interactive
```

The pinned local CLI 12.0.15 generated [config.module.ts](../../../apps/backend/src/platform/config/config.module.ts); `--skip-import` prevented premature AppModule wiring. The class was adapted to `RuntimeConfigModule`. AppModule and the integration module use named-only Nest imports. [Registration](../../../apps/backend/src/platform/config/runtime-config.registration.ts) is a named constant outside imports arrays; the separate [loader](../../../apps/backend/src/platform/config/runtime-config.loader.ts) accepts a file path for isolated integration fixtures. The [validation boundary](../../../apps/backend/src/platform/config/runtime-config.validation.ts) owns the Zod schema, normalization, defaults and fixed diagnostics. `@nestjs/config` 12.1.1 accepts Standard Schema (including Zod) directly; its supported `validate` hook was chosen instead to prevent default schema issue messages from escaping. Only validated settings are exposed through ConfigService (`skipProcessEnv: true`); [bootstrap](../../../apps/backend/src/main.ts) consumes its numeric port and host without duplicated defaults/schema/raw environment reads.

The optional environment file is `apps/backend/.env`. Its path resolves relative to the registration module, equally from source and compiled module locations, not `process.cwd()`. Root scripts, application-local commands and compiled startup from any cwd therefore use the same file. Process settings take priority over file entries; no file is required. See [the example](../../../apps/backend/.env.example) and [application instructions](../../../apps/backend/README.md).

| Setting | Default only when absent | Accepted explicit values |
| --- | --- | --- |
| `PORT` | `3000` | Fully matched canonical decimal form `^[1-9][0-9]*$`, 1–65535; no leading zeros, signs, whitespace, fractions, hex or exponent notation (clarified by owner 2026-12-01) |
| `HOST` | `127.0.0.1` | Nonempty binding value; actual binding must succeed |
| `NODE_ENV` | `development` | Exactly `development`, `test` or `production` |

Explicit empty or malformed values fail before HTTP opens, never falling back to defaults. Unrelated OS variables do not cause rejection. Diagnostics contain fixed setting names/reasons, never supplied values or file/environment contents. Bind failure exits nonzero with `Startup failed: unable to bind HTTP listener (HOST/PORT).`; Nest output is buffered only during bootstrap with automatic flushing disabled: successful listen attaches the normal ConsoleLogger and flushes startup logs, preserving normal lifetime/error logging. On failure, cleanup output and buffered logs are discarded under a disabled sink before restoring the logger and emitting only the fixed safe message. No logging integration is added. Configuration-module evaluation is inside bootstrap's safe dynamic-import error boundary.

Examples (build first for compiled start):

```bash
# Repository root
pnpm backend:build
pnpm backend:start
HOST=0.0.0.0 PORT=4000 pnpm backend:dev
node apps/backend/dist/main.js

# From apps/backend/
pnpm backend:start
HOST=127.0.0.1 PORT=4000 pnpm backend:dev
```

The root ignore file already ignores `.env`/`.env.*` and permits `.env.example`; it was not changed. No credentials or future integration placeholders were added.

### T002 verification

All shell commands used the documented sandbox prefix and repository root unless explicitly stated. `pnpm install --frozen-lockfile`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test` and `pnpm backend:test:e2e` passed. Unit tests cover schema/defaults/strict ports/safe errors; the E2E suite retains HTTP/DI and adds isolated loading/provider and real built-process tests. The existing E2E script now runs `pnpm backend:build` before Vitest; root forwarding is unchanged. Direct lower-level Vitest invocations must build first. No third suite: unit and E2E discovery remain disjoint.

Process tests run unchanged built artifacts in disposable `apps/backend/dist/` replicas linked to installed dependencies; this allows real app-relative `.env` fixtures without reading or modifying a developer's file. They spawn Node with controlled settings, cover root/app/unrelated cwd, defaults, overrides, process 4000 versus file 3001, invalid inputs/sentinel absence, occupied port and invalid host. Children are killed and awaited, listeners closed, fixtures removed, and integration tests restore `process.env`. The HTTP test boots the real AppModule, RuntimeConfigModule and ConfigService; only the registration is redirected to an isolated temp-file fixture. Config DI/export is also tested separately, including injection into a consumer. Environment restoration mutates the original process.env object in place. Process output assertions wait for the child's bounded close event, after stdout/stderr have closed. An in-process bootstrap test spies on NestFactory.create/listen and proves neither is invoked for invalid configuration, not merely that the port is closed after exit. Artifacts/dependency paths resolve from import.meta.dirname rather than cwd.

Test limits: default-port and documented precedence examples inherently require ports 3000 and 3001/4000 to be free; tests check them before starting. Other process cases select ephemeral ports. The 127.0.0.2 alternate-loopback binding checks are Linux-specific and verified on this Linux environment; they are not cross-platform evidence.

Manual `pnpm backend:start` without runtime settings followed by `curl -s http://127.0.0.1:3000/` returned exactly `Hello World!`; cleanup closed the listener. `PORT=abc pnpm backend:start` exited 1, output named `PORT` without `abc`, and no listener opened. App-local compiled start and root/app development start with explicit host/ephemeral ports also returned `Hello World!`; the harness stopped only its spawned process groups. No real app `.env` existed during these manual checks. Detailed Red/Green evidence and final check counts are in [T002's record](../Tasks/backend/T002-backend-runtime-configuration.md#implementation-record). Task lifecycle status and review results are recorded in [T002](../Tasks/backend/T002-backend-runtime-configuration.md#implementation-record), not in this setup record.

### T002 review-correction validation — 2026-12-01

Supersedes the initial T002 logger behavior and test evidence where noted. Owner clarified canonical PORT/no leading zeros on 2026-12-01; defaults, safe diagnostic wording, versions and the original generator command are unchanged. All commands used the sandbox prefix above.

| Command/check | Actual correction result |
| --- | --- |
| `pnpm install --frozen-lockfile` | Exit 0; root lockfile unchanged by corrections, 303 supply-chain entries passed |
| `pnpm backend:typecheck` | Exit 0 |
| `pnpm backend:build` | Exit 0 |
| `pnpm backend:test` | Exit 0; 2 files / 32 tests, including all four leading-zero cases and existing whitespace/newline rejection |
| `pnpm backend:test:e2e` | Exit 0; builds automatically first, then 5 files / 24 tests (HTTP 2, config integration 5, built startup 14, pre-listen bootstrap 1, child-close helper 2) |
| `./apps/backend/node_modules/.bin/vitest run --config apps/backend/vitest.config.e2e.ts test/startup.e2e-spec.ts` from repository root, after build | Exit 0; 14 tests, proving artifact paths no longer depend on Vitest's launch cwd |
| Manual `pnpm backend:start` without settings; `curl -s http://127.0.0.1:3000/` | Exact Hello World! response; after terminating/awaiting close, captured normal Nest startup log contains Nest application successfully started |
| Manual `PORT=abc pnpm backend:start` | Exit 1; output names PORT, omits abc/stacks/Nest startup logs, no listener; harness exit 0 |
| `git diff --check` | Exit 0 |

The first logging regression test failed on empty successful-start output, then passed with bootstrap-only buffering. Leading-zero tests failed for 080/0080/065535 (00 already failed the range check), then all passed with canonical full matching and no whitespace refine. HTTP provider coverage first failed because the whole module was mocked; fixture-only registration isolation made it Green. The close-helper test first settled at exit before streams closed, then passed when observing close with a timeout. Additional no-create/no-listen coverage and test-harness refactors preserve already-correct runtime behavior; no manufactured Reds. Successful-start output assertions also stop and await child close before reading captured logs.

## Lint and formatting — T003

Verified on **2026-12-03** (Africa/Cairo), using Node 26.13.1 and pnpm 12.23.0. All four tools are exact-pinned root workspace devDependencies in the [root manifest](../../../package.json), with resolution in the existing [lockfile](../../../pnpm-lock.yaml). No other direct dependency or TypeScript version changed, and no additional lint/format package was selected.

| Package | Latest stable / installed | Official registry source / compatibility evidence |
| --- | --- | --- |
| eslint | 10.16.0 | [Registry](https://registry.npmjs.org/eslint/10.16.0): Node ^20.19.0 or ^22.13.0 or >=24 |
| @eslint/js | 10.0.1 | [Registry](https://registry.npmjs.org/@eslint/js/10.0.1): same Node range; eslint ^10.0.0 peer |
| typescript-eslint | 8.74.0 | [Registry](https://registry.npmjs.org/typescript-eslint/8.74.0): Node ^18.18.0 or ^20.9.0 or >=21.1.0; eslint ^8.57.0 or ^9.0.0 or ^10.0.0; TypeScript >=4.8.4 <6.1.0 |
| prettier | 3.10.1 | [Registry](https://registry.npmjs.org/prettier/3.10.1): Node >=14 |

Executed release checks were `pnpm view eslint version`, `pnpm view @eslint/js version`, `pnpm view typescript-eslint version`, and `pnpm view prettier version`. Compatibility checks were `pnpm view eslint@10.16.0 engines --json`, `pnpm view @eslint/js@10.0.1 engines peerDependencies --json`, `pnpm view typescript-eslint@8.74.0 engines peerDependencies --json`, and `pnpm view prettier@3.10.1 engines --json`. Node 26.13.1, ESLint 10.16.0 and the existing approved TypeScript 6.0.3 satisfy these constraints; the historical TypeScript exception remains unchanged.

The worker's initial `pnpm add -Dw --save-exact eslint@10.16.0 @eslint/js@10.0.1 typescript-eslint@8.74.0 prettier@3.10.1` exited 1 because its sandbox could not lock the pnpm store (`ERR_PNPM_STORE_DIR_OPEN_OPERATION_LOCK`, read-only filesystem). The lead performed the installation successfully (exit 0) on 2026-12-03; the worker did not retry installation. pnpm expanded the existing engines object formatting and resolved the optional Prettier peers of Nest CLI/schematics without changing their versions. The worker then ran `pnpm backend:typecheck` successfully before implementation.

### Commands and coverage

Run from the repository root, with the approved Node selected:

```bash
nvm use
pnpm lint
pnpm format
pnpm format:check
```

[ESLint flat config](../../../eslint.config.mjs) composes `@eslint/js` recommended and non-type-checked typescript-eslint recommended rules. The existing compiler remains TypeScript; no alternative compiler or additional directly selected parser was introduced. `typescript-eslint` brings `@typescript-eslint/parser` transitively. Backend TypeScript sources, tests and configurations plus the root ESLint configuration are linted. ESM and Nest-style TypeScript decorators are covered by the executable harness. Output ignores are scoped to `apps/backend/dist/**` and `apps/backend/coverage/**`; dependencies (`**/node_modules/**`) and tsbuildinfo remain ignored. Directories named `dist` or `coverage` under backend `src/` and `test/` remain linted.

- `max-lines` is an error at 500, with `skipBlankLines: false` and `skipComments: false`. No generated/test/HTTP exception exists. A 500-line synthetic file passes; adding line 501 fails.
- Core `no-restricted-imports` rejects `express` and `express/*`, including type-only imports. The sole directory exception is `apps/backend/src/platform/http/**`; other platform directories and features remain restricted. Nest-first semantics within HTTP still require review.
- [Prettier configuration](../../../.prettierrc.json) uses `singleQuote: true` and `trailingComma: "all"`. `format` writes and `format:check` checks backend TS/JSON and root JS/MJS/CJS/JSON/YAML configurations. The [ignore file](../../../.prettierignore) excludes docs, skills, `.agents`, `.claude`, `.codex`, `.aws`, Markdown/MDX, the lockfile, repository-root `apps/backend/dist/` and `apps/backend/coverage/`, node_modules and tsbuildinfo. Backend `src/` and `test/` directories named `dist` or `coverage` remain format-checked. Documentation is edited deliberately, never reformatted by these commands.

Synthetic import examples (not delivered feature fixtures):

```ts
// Rejected outside apps/backend/src/platform/http/:
import express from 'express';
import type { Request } from 'express';
import { Router } from 'express/lib/router';
// The same imports pass the lint boundary inside that directory only.
```

The [Vitest harness](../../../apps/backend/test/lint-rules.e2e-spec.ts) uses ESLint's Node API against the real root config (`lintText` with virtual file paths), Prettier's API with synthetic code, ignore-coverage checks and workspace-command wiring assertions. It writes no feature fixture files. All existing source/test/config TypeScript changes exactly match Prettier normalization of their prior contents (12 files), preserving runtime logic. TD-048 audit found named-only Nest module imports; TD-018 audit found meaningful JSDoc for the starter service/controller, bootstrap and configuration operations; no audit corrections were needed.

### T003 verification

All six required commands ran from the repository root with Node 26.13.1 selected: `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test` (2 files / 32 tests), and `pnpm backend:test:e2e` (6 files / 71 tests, including 47 tooling cases after independent-review corrections). All exited 0. `pnpm format` also exited 0; its next run left existing covered files unchanged. The full original 24 E2E tests remain passing.

Meaningful Red/Green cycles and actual commands are recorded in [T003's implementation record](../Tasks/backend/T003-lint-format.md#implementation-record). Additional direct CLI probes rejected a synthetic Express import (lint exit 1) and a double-quoted synthetic input (Prettier exit 1); the delivered harness retains API-based synthetic checks. No runtime settings, environment examples, bootstrap cleanup or later foundation integrations changed. Lifecycle status and independent review remain with the lead.

## Bootstrap cleanup — T004

The backend entry file imports and awaits `bootstrap()` from `src/platform/bootstrap/bootstrap.ts`. Bootstrap loads `AppModule` inside its startup error boundary, enables Nest shutdown hooks before listening, and flushes Nest startup logs after binding. Separate helpers select the TD-060 diagnostic and discard buffered failure logs before writing the diagnostic to stderr and setting exit code 1.

The starter controller, service, and controller unit test were removed. `AppModule` imports `RuntimeConfigModule`, and `GET /` returns HTTP 404. Greeting results in earlier sections record the scaffold behavior at the time.

### T004 verification

Commands used Node 26.13.1 and pnpm 12.23.0 from the repository root.

| Command | Observed result |
| --- | --- |
| `pnpm lint` | Exit 0 |
| `pnpm format:check` | Exit 0 |
| `pnpm backend:typecheck` | Exit 0 |
| `pnpm backend:build` | Exit 0 |
| `pnpm backend:test` | Exit 0, 4 files and 39 tests passed |
| `pnpm backend:test:e2e` | Exit 0, 6 files and 71 tests passed (lead re-run in an environment permitting loopback binding). The implementer's sandbox rejected loopback listen with `EPERM` (56/71 there, identical on baseline). |
| `git diff --check` | Exit 0 |

- `pnpm --filter backend exec vitest run --config vitest.config.ts src/platform/bootstrap/bootstrap.spec.ts` passed both startup characterization cases before extraction. The focused invalid-config E2E, `pnpm --filter backend exec vitest run --config vitest.config.e2e.ts test/bootstrap.e2e-spec.ts`, passed before and after extraction.
- `pnpm --filter backend exec vitest run --config vitest.config.ts src/platform/bootstrap/bootstrap.spec.ts -t 'enables Nest shutdown hooks before listening'` exited 1 when the hook had zero calls and exited 0 after the hook was added.
- `pnpm --filter backend exec vitest run --config vitest.config.e2e.ts test/t004-root-probe.e2e-spec.ts` used a temporary in-process request through the real Nest HTTP stack because Supertest could not bind in the implementer's sandbox. It exited 1 with `expected 200 to be 404` before starter removal and exited 0 with both tests passing afterward. The probe was removed. The regular Supertest case and the built-process tests still use sockets.
- `pnpm --filter backend exec vitest run --config vitest.config.e2e.ts -t '^(?!.*(built runtime startup|returns 404 for GET /))'` exited 0 with 56 passing tests and 15 socket-dependent tests skipped in that run. A separate compiled-entry probe redirected stdout and stderr to files in a disposable app layout. Invalid configuration and a sandbox-denied bind each produced exit code 1, empty stdout, and byte-exact safe stderr. The live-listener, 404 and SIGTERM startup-log checks then passed in the lead's full `pnpm backend:test:e2e` run above.

## Bootstrap stage composition — T010

`main.ts` exports `bootstrap()` and awaits the direct-entrypoint guard. Bootstrap creates the application, registers it with the safe runner for cleanup, applies Nest shutdown hooks, waits for the validated HTTP bind, then activates the logger and flushes the buffered logs. The invalid-configuration E2E case imports `bootstrap()` from `main.ts`, and the real AppModule E2E case applies `configureApplication(app)` before `app.init()`. [Backend entrypoint](../../../apps/backend/src/main.ts)

- `application-stages.ts` owns `createApplication`, `configureApplication`, `startHttpServer`, and `activateStartupLogger`. `createApplication()` dynamically imports `AppModule` inside the safe runner, so validation failures can be handled before application creation. [Application stages](../../../apps/backend/src/platform/bootstrap/application-stages.ts)
- `run-startup-safely.ts` provides the callback with a fallback logger, `registerApp(app)`, and `bind(listen)`. Resolving the `ConfigService` provider is part of initialization. The bind wrapper records the phase and awaits the listener. On failure, the runner awaits any registered app's cleanup, then uses the existing TD-060 helpers to discard buffered output and emit the value-free diagnostic. [Safe startup runner](../../../apps/backend/src/platform/bootstrap/run-startup-safely.ts)
- `run-if-main-module.ts` compares real paths, including symlink targets. Nest CLI 12.0.15 constructs its child script path from the output directory and extensionless entry filename in `@nestjs/cli/actions/start.action.js` (`spawnChildProcess`). The guard checks the exact path first and tries its `.js` sibling if an extensionless path is missing. [Entrypoint guard](../../../apps/backend/src/platform/bootstrap/run-if-main-module.ts)

### T010 verification

Commands ran from the repository root with Node v26.13.1 and pnpm 12.23.0. Baseline lint, format check, typecheck, build and unit gates exited 0, with 39 unit tests in four files. Baseline E2E exited 1 with 56 of 71 tests passing in the implementer's sandbox. Loopback socket binding was denied with `EPERM`.

| Command | Observed result |
| --- | --- |
| `pnpm lint` | Exit 0 |
| `pnpm format:check` | Exit 0 |
| `pnpm backend:typecheck` | Exit 0 |
| `pnpm backend:build` | Exit 0 |
| `pnpm backend:test` | Exit 0, 7 files and 53 tests passed |
| `pnpm backend:test:e2e` | Exit 1 in the implementer's sandbox. 56 passed, 15 failed across 6 files, with 12 reported errors. The failing case names and counts match the baseline loopback `EPERM` run. |
| `pnpm --filter backend exec vitest run --config vitest.config.e2e.ts test/bootstrap.e2e-spec.ts` | Exit 0, 1 file and 1 test passed. The invalid `.env` case checks exact stderr, exit code 1, and zero create/listen calls. |
| `pnpm --filter backend exec vitest run --config vitest.config.e2e.ts test/app.e2e-spec.ts -t 'boots the real runtime configuration provider through AppModule'` | Exit 0, 1 test passed. The filter selected the DI case. |
| `env -u HOST -u NODE_ENV PORT=SENTINEL_9f3k pnpm backend:start` | Exit 1 with the safe PORT diagnostic and pnpm's command-failure output. |
| `timeout 8s env -u HOST -u NODE_ENV PORT=SENTINEL_9f3k pnpm backend:dev` | Compiled with zero errors. The child printed the safe PORT diagnostic and exited 1. The timeout stopped watch mode with exit 124. |
| `git diff --check` | Exit 0 |

TD-061 focused runs used `pnpm --filter backend exec vitest run --config vitest.config.ts` with one of the paths below. Each cycle first exited 1 at its behavioral or structural assertion, then exited 0 after the change.

| Spec path | Red cases and Green counts |
| --- | --- |
| `src/platform/bootstrap/run-startup-safely.spec.ts` | Buffer attachment, pre-registration diagnostic, cleanup before the init diagnostic, bind diagnostic. Green counts were 1, 2, 3, and 4. |
| `src/platform/bootstrap/application-stages.spec.ts` | On-demand AppModule creation, shutdown hooks, configured bind, logger activation. Green counts were 1, 2, 3, and 4. |
| `src/platform/bootstrap/run-if-main-module.spec.ts` | Direct match, absent argument, symlink and missing-path resolution, extensionless entry. Green counts were 1, 3, 5, and 7. Different-module and existing extensionless-file cases passed on their first run. |
| `src/main.spec.ts` | Side-effect-free import, then exported stage composition and structure. Green counts were 1 and 3. |

A disposable shell probe ran `node` on `dist/main.js`, `dist/main`, and a symlink to the entry file in a copied app with symlinked dependencies and an invalid `.env`. All three exited 1 with empty stdout and byte-exact safe stderr. `node --input-type=module -e` imported the compiled entry, found the `bootstrap` export, and exited 0 with empty stdout and stderr. The probe exited 0 and deleted its fixtures. Its initial `spawnSync`-based attempt exited 1 with sandbox `EPERM` before running a child. The successful retry used shell redirection to files.

Lead re-run in a socket-capable environment (2026-12-03, same Node/pnpm): `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build` exit 0; `pnpm backend:test` exit 0 (7 files, 53 tests); `pnpm backend:test:e2e` exit 0 (6 files, 71 tests, including Supertest 404, built-process bindings/precedence/failures and SIGTERM startup-log capture); `git diff --check` exit 0. Manual from `apps/backend`: `env -u HOST -u NODE_ENV PORT=38471 node dist/main.js` served `GET /` 404, logged `Nest application successfully started`, and after SIGTERM exited 143 (signal re-raised by Nest shutdown hooks); `env -u HOST -u NODE_ENV PORT=38472 pnpm backend:dev` (Nest CLI extensionless `dist/main` launch) served `GET /` 404 and logged the startup line; interrupting the watch process group left no listener on the port.

## Operational logging — T005

The T005 setup verified these exact runtime pins against the registry's `latest` tags on 2026-12-04.

| Package | Version |
| --- | --- |
| `nestjs-pino` | `5.3.2` |
| `pino` | `10.4.0` |
| `pino-http` | `11.0.0` |
| `pino-pretty` | `13.2.0` |

`nestjs-pino` declares peers `pino ^10`, `pino-http ^11`, and `^11.0.8 || ^12.0.2` for both `@nestjs/common` and `@nestjs/core`. The pinned `pino-pretty` transport is used in development.

From `apps/backend`, the official Nest CLI generated the module skeleton with `pnpm exec nest g module platform/logging --no-spec --skip-import`. The command reported `CREATE src/platform/logging/logging.module.ts (84 bytes)`. `AppModule` was wired by name after generation, and `LoggingModule` imports the named async registration that consumes the validated `ConfigService`. [Operational logging instructions](../../../apps/backend/README.md#operational-logging--t005)

## Versioned HTTP foundation — T006

Implemented on 2026-12-07 using the existing dependency pins; no packages were added. Before generation, `pnpm exec nest generate --help` and `nest-cli.json` were inspected from `apps/backend`. Exact official generation command from that directory:

```bash
pnpm exec nest generate module platform/http --flat --no-spec --no-interactive
```

The CLI exited 0 and reported `CREATE src/platform/http.module.ts (81 bytes)` and `UPDATE src/app.module.ts (342 bytes)`. The generated module was moved into the existing HTTP boundary as `src/platform/http/http.module.ts`, and its named import retained the ESM `.js` suffix. The initial build caught a doubled `.js` in that relocation; correcting the import restored the build. Subsequent real Nest initialization/DI and in-memory HTTP tests verified the module without adding a product route.

HttpModule registers Nest StandardSchemaValidationPipe through an `APP_PIPE` factory and the singleton ProblemDetailsFilter through `APP_FILTER`. Zod schemas remain backend-private and attach explicitly to Body/Query/object Param metadata. The pipe maps a closed issue-code allowlist to fixed messages, never raw Zod messages/keys/patterns, and enforces 25 errors, 16 path segments and 128 path characters. Overlong paths drop their issue; dropped issues add `errorsTruncated: true`. Invalid record keys lose their final client-supplied segment.

`configureApplication` now accepts NestExpressApplication and synchronously invokes `configureHttp`. HTTP setup mounts LoggingModule's single exported pino-http middleware first, then registers JSON and urlencoded parsers by name (`extended: true`), then configures global `api` prefix and URI versioning with default version `1`. Logging retains one shared Pino instance, development pretty transport and nestjs-pino ALS context with `useExisting: true`. A separate token-only file preserves lazy configuration evaluation inside the startup boundary.

`BODY_LIMIT` defaults only when absent to `100kb`. Explicit values must be canonical positive integers with lowercase `kb`/`mb`, resolving to at most 5 MiB (1024 bytes/kb). `5mb` and `5120kb` pass; `5121kb`, `6mb`, huge integers and malformed/empty values fail before listen. The fixed diagnostic is `Invalid runtime configuration: BODY_LIMIT: must be a canonical positive integer with lowercase kb or mb and at most 5 MiB`; it never prints the supplied value. Process values still override the optional app-local `.env`. Multipart limits remain separate.

API fixtures resolve only under `/api/v1`; no fixture handler is shipped in source. `/health/live` and `/health/ready` are prefix exclusions verified using test-only VERSION_NEUTRAL handlers, ready for T009. [T009](#health-probes--t009) later replaced those test-only handlers with the real probes. HttpModule's onModuleInit fallback forwards unmatched paths anywhere to NotFoundException, before Nest's error handler and after real routes.

Errors use `application/problem+json` with type/title/status/detail/instance/requestId. Generic types are `about:blank` with HTTP reason-phrase titles; validation is `urn:mini-library:problem:validation-error` / `Validation Failed`. Instance is `urn:uuid:<requestId>`, and requestId equals the response `x-request-id`. Status details are fixed; malformed JSON has its own fixed 400 detail, 413 and 415 stay safe and correlated, and every server error hides internal messages/stacks. Only ProblemDetailsException permits trusted custom 4xx text; construction rejects other statuses and never serializes causes. The filter logs sanitized server errors itself, suppressing raw JSON-parser causes. Request access logs remain single and correlated for parser failures and non-API 404s.

Tests use real Nest DI and Supertest over a real socket for the root 404 contract. The existing T005 memory-socket harness exercises Node's HTTP parser for duplicate headers and log projections. The built-process suite retains actual socket checks.

### T006 implementer verification

Verification commands run from the repository root using Node 26.13.1 and pnpm 12.23.0:

```bash
pnpm lint
pnpm format:check
pnpm backend:typecheck
pnpm backend:build
pnpm backend:test
pnpm backend:test:e2e
```

Final results observed by the orchestrator on 2026-12-07 after review round 1 fixes (Node 26.13.1, loopback TCP available): lint, format:check, typecheck and build pass; `backend:test` 203 passed (14 files); `backend:test:e2e` 135 passed (8 files).

## Security headers and CORS — T007

This section records the T007 state. [T026](../Tasks/backend/T026-remove-cors-setting.md) later removed the CORS setting and its code ([below](#cors-setting-removal--t026)); the security headers are unchanged.

Implemented on 2026-12-21 using the existing `@nestjs/core@12.6.3`, `@nestjs/platform-express@12.6.3`, and transitive `cors@2.8.6` pins; no packages were added (`helmet` is not installed).

- `configureHttp(app)` in [configure-http.ts](../../../apps/backend/src/platform/http/configure-http.ts) now runs in order: `HTTP_LOGGING_MIDDLEWARE` (`pino-http`) → `app.useSecurityHeaders()` (full Helmet-8-compatible defaults, including Express `x-powered-by` disable) → `app.enableCors(createCorsOptions(...))` → `useBodyParser('json' | 'urlencoded')` → `setGlobalPrefix` and `enableVersioning`.
- `cors-options.ts` returned `{ origin: false }` when `CORS_ORIGINS` is empty (preventing `cors@2.8.6` from answering `OPTIONS` with `204`) and an exact-match `Set`-backed callback when non-empty, with `credentials: false`, `methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE']`, `allowedHeaders: ['Content-Type', 'Accept', 'X-Request-Id']`, and `exposedHeaders: ['x-request-id']`.
- [runtime-config.validation.ts](../../../apps/backend/src/platform/config/runtime-config.validation.ts) validates `CORS_ORIGINS`: absent defaults to `[]`; explicit empty `""`, whitespace-only values, empty comma segments, control characters/newlines, wildcards (`*`), `null`, non-`http(s)` schemes, userinfo, paths/trailing slashes, query strings, fragments, and embedded whitespace fail startup before listening with `Invalid runtime configuration: CORS_ORIGINS: must be a comma-separated list of exact http or https origins` (never echoing the supplied value). Valid comma-separated origins trim optional ASCII spaces around commas, normalize to canonical `new URL(entry).origin`, and deduplicate preserving order.
- Session credentials, CSRF, throttler policy, proxy trust, and frontend HTML security headers remain separate future work. See [apps/backend/README.md](../../../apps/backend/README.md#security-headers--t007) and [apps/backend/.env.example](../../../apps/backend/.env.example).

## Database connectivity — T008

Implemented and verified on 2026-12-26 with Node 26.13.1, pnpm 12.23.0, Docker 29.5.2 and Compose v5.1.4.

### Versions

Each selected release was the registry `latest` on 2026-12-26 and is pinned exactly.

| Package | Selected | Purpose / compatibility |
| --- | --- | --- |
| `@prisma/orm-postgres`, `@prisma/orm-framework`, `@prisma/orm-family-sql`, `@prisma/orm-target-postgres`, `@prisma/orm-toolchain` | 8.0.1 | Client, contract and emit; peers `typescript >=5.9`, `pg ^8.22.0`, `@types/pg ^8.20.0`, `temporal-polyfill ^1.0.8` |
| `prisma` (dev) | 8.0.1 | CLI and `prisma/config`; engines `^22.18.0 \|\| ^24.11.0 \|\| >=26.0.0` |
| `pg`, `@types/pg` | 8.23.1 | Driver and types |
| `temporal-polyfill` | 1.0.9 | Required peer |
| `postgres` image | `18.7-alpine3.25`, pinned by digest in [compose.yaml](../../../compose.yaml) | Server 18.7, Alpine 3.25.1. Replaced the locally present 18.6 build in review round 1 under TD-058 |

`@prisma/cli-engine` 0.12.5, a peer of `@prisma/orm-toolchain`, is installed automatically and also comes with `prisma`; it is not a direct dependency. `pnpm peers check` reports no issues. The `prisma` dependency tree is large, includes 28 subdependencies that pnpm reports as deprecated (`yuku-*`, `dts-resolver`) and prereleases such as `alchemy@2.0.0-beta.88` and `clipanion@4.0.0-rc.4`.

### Installation and pnpm settings

From `apps/backend`:

```bash
pnpm add --save-exact @prisma/orm-postgres@8.0.1 @prisma/orm-framework@8.0.1 @prisma/orm-family-sql@8.0.1 @prisma/orm-target-postgres@8.0.1 @prisma/orm-toolchain@8.0.1 pg@8.23.1 @types/pg@8.23.1 temporal-polyfill@1.0.9
pnpm add -D --save-exact prisma@8.0.1
```

`prisma` brings in `esbuild`, whose install script pnpm blocks. [pnpm-workspace.yaml](../../../pnpm-workspace.yaml) records `esbuild: false` under `allowBuilds`, so the script stays blocked and installation succeeds; the build, the tests and `contract emit` run without it. pnpm also lists agent skills shipped by `prisma` and `@prisma/orm-postgres` as awaiting approval. They are deliberately neither approved nor installed ([TDR-020](../../tdrs/020-backend-foundation-setup.md)), and `prisma skills sync` is not run, although `contract emit` suggests it. `prisma orm init` was not used.

### Generation

From `apps/backend`, after `pnpm exec nest generate --help` and a `--dry-run` of both schematics:

```bash
pnpm exec nest generate module platform/database --no-spec --skip-import --no-interactive
pnpm exec nest generate service platform/database --no-spec --no-interactive
pnpm contract:emit
```

The CLI reported `CREATE src/platform/database/database.module.ts`, `CREATE src/platform/database/database.service.ts` and `UPDATE src/platform/database/database.module.ts`. `AppModule` was then wired by name. `database-connection.error.ts` is a plain class written by hand.

`contract emit` writes `contract.json` and `contract.d.ts` for a contract without models, and a second run leaves both unchanged. `tsc` copies the imported JSON into `dist/` but not the declaration file, so [nest-cli.json](../../../apps/backend/nest-cli.json) lists `contract.d.ts` as an asset.

### Known limitations

- Only opening or waiting for a connection and the startup query have a limit, 5 seconds each. Business queries have none; choosing one is a later decision.
- A password file (`~/.pgpass` or `PGPASSFILE`) is never read. The password comes from `DATABASE_URL` or `PGPASSWORD`.
- When the first feature migration turns `verifyContractSignature` back on, the check runs on the first Prisma query, not on `ping()`, which uses the pool.
- Run Prettier from the repository root (`pnpm format`). Started inside `apps/backend` it does not read the root `.prettierignore` and reformats the generated Prisma files.

### T008 implementer verification

From the repository root:

```bash
docker compose config --quiet
docker compose up -d --wait postgres-test
pnpm lint
pnpm format:check
pnpm backend:typecheck
pnpm backend:build
pnpm backend:test
pnpm backend:test:e2e
```

All passed after review round 3: `backend:test` 357 tests (16 files), `backend:test:e2e` 197 tests (11 files). `postgres-dev` was checked under a separate Compose project with a throwaway password: it became healthy, `pnpm backend:dev` started against it, it refused to start without a password, and the check project was then removed. See [database instructions](../../../apps/backend/README.md#database--t008).

## Health probes — T009

Implemented on 2026-12-28 with Node 26.13.1 and pnpm 12.23.0.

### Version

| Package | Selected | Purpose / compatibility |
| --- | --- | --- |
| `@nestjs/terminus` | 12.2.1 | Registry `latest` on 2026-12-28 (published 2026-12-07), pinned exactly. Engines `^20.19.0 \|\| ^22.12.0 \|\| >=24.0.0`; peers `@nestjs/common` and `@nestjs/core` `^11 \|\| ^12`, `reflect-metadata ^0.1.12 \|\| ^0.2.0`, `rxjs ^7.1.0`. The ORM, gRPC, Axios, microservice and Swagger peers are optional and were not added |

`pnpm peers check` exited 0. The lockfile gained only this package.

### Installation and generation

From the repository root. `--store-dir` keeps pnpm on the store the existing `node_modules` is linked from:

```bash
pnpm --filter backend add --save-exact @nestjs/terminus@12.2.1 --store-dir node_modules/.pnpm-store
```

From `apps/backend`, after `pnpm exec nest generate --help` and a `--dry-run` of each schematic:

```bash
pnpm exec nest generate module platform/health --skip-import --no-spec --no-interactive
pnpm exec nest generate controller platform/health --no-spec --no-interactive
pnpm exec nest generate provider platform/health/database-health.indicator --flat --no-spec --no-interactive
```

The CLI created `health.module.ts`, `health.controller.ts` and `database-health.indicator.ts` under `src/platform/health/` and registered the last two in the module. `terminus.registration.ts` is a constant written by hand, and `AppModule` imports `HealthModule` by name.

### Behavior confirmed in the installed 12.2.1 source

`.withTimeout(ms)` fails a slow check with `timeout of <ms>ms exceeded`; a failed check copies the error message into the result; `forRoot({ logger: false })` installs a no-op logger; `@HealthCheck()` adds the `Cache-Control` header through Nest's `@Header`; and `check()` throws `ServiceUnavailableException`. See the [probe instructions](../../../apps/backend/README.md#health-probes--t009) for behavior and the deployment note.

## Node runtime upgrade — T011

Implemented on 2026-12-29. [T011](../Tasks/backend/T011-node-runtime-upgrade.md) changed only the runtime pin in [.nvmrc](../../../.nvmrc) and `engines.node`. No package, lockfile or application code changed.

### Version

| Item | Record |
| --- | --- |
| Package/tool | Node.js, [release list](https://nodejs.org/dist/index.json), [support schedule](https://raw.githubusercontent.com/nodejs/Release/main/schedule.json), [26.x changelog](https://github.com/nodejs/node/blob/main/doc/changelogs/CHANGELOG_V26.md) |
| Latest stable at verification | 26.15.1 on 2026-12-29 (released 2026-12-17), Lithium, Active LTS; 27 entries are Alpha |
| Selected release | 26.15.1; it includes the 26.15.0 security fixes |
| Compatibility | All 616 installed packages were checked: none of the 368 `engines.node` ranges excludes 26.15.1. `pnpm peers check` found no issue. `@types/node` stays 26.6.11 and typechecks. No incompatibility was found with the backend's plain HTTP server, its `pg` TLS path or its shutdown signals; see [T011](../Tasks/backend/T011-node-runtime-upgrade.md#implementation-record) |
| Exception | None |
| Verification | Below |

### Installation

pnpm is installed per Node version, so it was installed again under 26.15.1. Run the commands one at a time: `nvm install` inside a pipe does not switch the shell, and the next global install then changes another Node's packages.

```bash
nvm install 26.15.1
nvm use 26.15.1
npm i -g pnpm@12.23.0
pnpm install --frozen-lockfile --store-dir node_modules/.pnpm-store
```

`--store-dir` is only needed for a `node_modules` already linked from that store, as in the checkout used here.

The nvm default (Node 20) was left unchanged. npm 11.21.3 warned about pnpm's install scripts; the installed `pnpm` is the native binary and reports 12.23.0.

### Verification

Commands ran from the repository root with pnpm 12.23.0, on 26.13.1 before the change and on 26.15.1 after it: `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:build`, `pnpm backend:test` and `pnpm backend:test:e2e`. All exited 0 both times, with 359 unit tests (17 files) and 217 end-to-end tests (13 files). The frozen install also succeeded from an empty `node_modules` in a temporary copy of the manifests, and the lockfile stayed identical. The built backend started on 26.15.1 against `postgres-test`, answered `/health/live` and `/health/ready` with 200, and stopped on `SIGTERM`; the same start on 26.13.1 behaved the same way.

## CORS setting removal — T026

Implemented on 2027-01-02 with Node 26.15.1 and pnpm 12.23.0. No package or lockfile changed.

- [configure-http.ts](../../../apps/backend/src/platform/http/configure-http.ts) no longer calls `enableCors`: request logging, security headers, body parsers, then prefix and versioning. `cors-options.ts` is deleted.
- [runtime-config.validation.ts](../../../apps/backend/src/platform/config/runtime-config.validation.ts) no longer declares `CORS_ORIGINS`. A leftover value, a malformed one included, is ignored.
- The HTTP suite is now [http-security.e2e-spec.ts](../../../apps/backend/test/http-security.e2e-spec.ts).

Commands ran from the repository root, with `postgres-test` started as under [Database connectivity](#database-connectivity--t008): `pnpm lint`, `pnpm format:check`, `pnpm backend:typecheck`, `pnpm backend:test` (323 tests, 17 files) and `pnpm backend:test:e2e` (235 tests, 13 files, builds first). All passed.
